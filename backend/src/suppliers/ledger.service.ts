import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { OpeningBalanceType, PrismaClient } from "@prisma/client";
import { LedgerQueryDto } from "./dto/ledger-query.dto";
import PDFDocument from "pdfkit";

@Injectable()
export class SupplierLedgerService {
  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for supplier ledger operations",
      );
    }

    return tenantClient;
  }

  async getSupplierLedger(
    tenantClient: PrismaClient,
    supplierId: string,
    queryDto: LedgerQueryDto,
  ) {
    const prisma = this.getPrisma(tenantClient);
    const { startDate, endDate } = queryDto;

    // Verify supplier exists
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
      select: {
        id: true,
        name: true,
        contactPerson: true,
        email: true,
        phone: true,
        openingBalanceAmount: true,
        openingBalanceType: true,
        openingBalanceDate: true,
        openingBalanceNote: true,
        createdAt: true,
      },
    });

    if (!supplier) {
      throw new NotFoundException("Supplier not found");
    }

    const whereClause: any = { supplierId };
    if (startDate || endDate) {
      whereClause.date = {};
      if (startDate) whereClause.date.gte = new Date(startDate);
      if (endDate) whereClause.date.lte = new Date(endDate);
    }

    // Get all purchase orders
    const purchaseOrders = await prisma.purchaseOrder.findMany({
      where: {
        supplierId,
        ...(startDate || endDate
          ? {
              orderDate: {
                ...(startDate ? { gte: new Date(startDate) } : {}),
                ...(endDate ? { lte: new Date(endDate) } : {}),
              },
            }
          : {}),
      },
      select: {
        id: true,
        orderNumber: true,
        orderDate: true,
        totalAmount: true,
        amountPaid: true,
        status: true,
        paymentStatus: true,
      },
      orderBy: {
        orderDate: "asc",
      },
    });

    // Get all purchase returns
    const purchaseReturns = await prisma.purchaseReturn.findMany({
      where: {
        supplierId,
        ...(startDate || endDate
          ? {
              returnDate: {
                ...(startDate ? { gte: new Date(startDate) } : {}),
                ...(endDate ? { lte: new Date(endDate) } : {}),
              },
            }
          : {}),
      },
      select: {
        id: true,
        returnNumber: true,
        returnDate: true,
        totalAmount: true,
        status: true,
        reason: true,
      },
      orderBy: {
        returnDate: "asc",
      },
    });

    // Get all purchase payments
    const purchasePayments = await prisma.purchasePayment.findMany({
      where: {
        purchaseOrder: {
          supplierId,
        },
        ...(startDate || endDate
          ? {
              paymentDate: {
                ...(startDate ? { gte: new Date(startDate) } : {}),
                ...(endDate ? { lte: new Date(endDate) } : {}),
              },
            }
          : {}),
      },
      select: {
        id: true,
        amount: true,
        paymentMethod: true,
        referenceNumber: true,
        paymentDate: true,
        notes: true,
        purchaseOrder: {
          select: {
            orderNumber: true,
          },
        },
      },
      orderBy: {
        paymentDate: "asc",
      },
    });

    // Get all manual transactions
    const manualTransactions = await prisma.supplierTransaction.findMany({
      where: {
        supplierId,
        ...(startDate || endDate
          ? {
              date: {
                ...(startDate ? { gte: new Date(startDate) } : {}),
                ...(endDate ? { lte: new Date(endDate) } : {}),
              },
            }
          : {}),
      },
      orderBy: {
        date: "asc",
      },
    });

    // Get FinancialEvents related to this supplier (via purchase orders)
    const financialEvents = await prisma.financialEvent.findMany({
      where: {
        referenceType: "PURCHASE",
        referenceId: { in: purchaseOrders.map((po) => po.id) },
        type: { in: ["COST_PURCHASE", "COST_ADJUSTMENT"] },
        ...(startDate || endDate
          ? {
              createdAt: {
                ...(startDate ? { gte: new Date(startDate) } : {}),
                ...(endDate ? { lte: new Date(endDate) } : {}),
              },
            }
          : {}),
      },
      select: {
        id: true,
        type: true,
        amount: true,
        createdAt: true,
        referenceType: true,
        referenceId: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    // Create virtual payment transactions for any missing historical payments
    const virtualPaymentTransactions = purchaseOrders
      .filter((order) => Number(order.amountPaid) > 0)
      .map((order) => {
        // Calculate how much of this order's amountPaid is not covered by PurchasePayment records
        const orderPayments = purchasePayments.filter(
          (payment) => payment.purchaseOrder.orderNumber === order.orderNumber,
        );
        const coveredAmount = orderPayments.reduce(
          (sum, payment) => sum + Number(payment.amount),
          0,
        );
        const uncoveredAmount = Number(order.amountPaid) - coveredAmount;

        if (uncoveredAmount > 0) {
          return {
            id: `historical-${order.id}`,
            date: order.orderDate, // Use order date as payment date for historical payments
            type: "PAYMENT" as const,
            reference: order.orderNumber,
            description: `Payment - Historical (${uncoveredAmount > 0 ? "Partial" : "Full"})`,
            debit: 0,
            credit: uncoveredAmount,
            balance: 0, // Will be calculated
          };
        }
        return null;
      })
      .filter(Boolean);

    const openingBalanceTransactions =
      supplier.openingBalanceAmount && supplier.openingBalanceType
        ? [
            {
              id: `opening-${supplier.id}`,
              date: supplier.openingBalanceDate || supplier.createdAt,
              type: "OPENING_BALANCE" as const,
              reference: "OPENING",
              description: `Opening Balance${supplier.openingBalanceNote ? ` - ${supplier.openingBalanceNote}` : ""}`,
              debit:
                supplier.openingBalanceType === OpeningBalanceType.PAYABLE
                  ? Number(supplier.openingBalanceAmount)
                  : 0,
              credit:
                supplier.openingBalanceType === OpeningBalanceType.RECEIVABLE
                  ? Number(supplier.openingBalanceAmount)
                  : 0,
              balance: 0,
            },
          ]
        : [];

    // Combine and sort all transactions
    const transactions = [
      ...openingBalanceTransactions,
      ...purchaseOrders.map((order) => ({
        id: order.id,
        date: order.orderDate,
        type: "PURCHASE" as const,
        reference: order.orderNumber,
        description: `Purchase Order - ${order.status}`,
        debit: Number(order.totalAmount),
        credit: 0,
        balance: 0, // Will be calculated
      })),
      ...purchaseReturns.map((returnItem) => ({
        id: returnItem.id,
        date: returnItem.returnDate,
        type: "RETURN" as const,
        reference: returnItem.returnNumber,
        description: `Purchase Return - ${returnItem.reason}`,
        debit: 0,
        credit: Number(returnItem.totalAmount),
        balance: 0, // Will be calculated
      })),
      ...purchasePayments.map((payment) => ({
        id: payment.id,
        date: payment.paymentDate,
        type: "PAYMENT" as const,
        reference: payment.purchaseOrder.orderNumber,
        description: `Payment - ${payment.paymentMethod}${payment.referenceNumber ? ` (${payment.referenceNumber})` : ""}`,
        debit: 0,
        credit: Number(payment.amount),
        balance: 0, // Will be calculated
      })),
      ...virtualPaymentTransactions,
      ...manualTransactions.map((transaction) => ({
        id: transaction.id,
        date: transaction.date,
        type: transaction.type as
          | "PURCHASE"
          | "PAYMENT"
          | "RETURN"
          | "ADJUSTMENT",
        reference: transaction.reference,
        description: transaction.description,
        debit: Number(transaction.debit),
        credit: Number(transaction.credit),
        balance: 0, // Will be calculated
      })),
      // Include FinancialEvents as derived entries
      ...financialEvents.map((event) => ({
        id: `financial-${event.id}`,
        date: event.createdAt,
        type: "FINANCIAL_EVENT" as const,
        reference: event.referenceId,
        description: `Financial Event - ${event.type} (from ${event.referenceType})`,
        debit: event.type === "COST_PURCHASE" ? Number(event.amount) : 0,
        credit: event.type === "COST_ADJUSTMENT" ? Number(event.amount) : 0,
        balance: 0, // Will be calculated
      })),
    ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Calculate running balance
    let runningBalance = 0;
    const ledgerEntries = transactions.map((transaction) => {
      runningBalance += transaction.debit - transaction.credit;
      return {
        ...transaction,
        date:
          transaction.date instanceof Date
            ? transaction.date.toISOString()
            : transaction.date,
        balance: runningBalance,
      };
    });

    // Calculate summary
    const totalPurchases = purchaseOrders.reduce(
      (sum, order) => sum + Number(order.totalAmount),
      0,
    );

    // Calculate total paid using hybrid approach
    // Primary: Use individual payment records (PurchasePayment)
    // Fallback: Use amountPaid for any missing historical data
    const totalPaidFromPayments = purchasePayments.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0,
    );

    // Calculate total amountPaid from all orders
    const totalAmountPaid = purchaseOrders.reduce(
      (sum, order) => sum + Number(order.amountPaid),
      0,
    );

    // Use the higher of the two values to ensure we don't miss any payments
    // This handles cases where historical payments exist in amountPaid but not in PurchasePayment records
    const totalPaid = Math.max(totalPaidFromPayments, totalAmountPaid);

    const totalReturns = purchaseReturns.reduce(
      (sum, returnItem) => sum + Number(returnItem.totalAmount),
      0,
    );
    const openingAmount = supplier.openingBalanceAmount
      ? Number(supplier.openingBalanceAmount)
      : 0;
    const openingImpact =
      supplier.openingBalanceType === OpeningBalanceType.PAYABLE
        ? openingAmount
        : supplier.openingBalanceType === OpeningBalanceType.RECEIVABLE
          ? -openingAmount
          : 0;
    const currentBalance =
      openingImpact + totalPurchases - totalPaid - totalReturns;

    return {
      supplier,
      summary: {
        totalPurchases,
        totalPaid,
        totalReturns,
        currentBalance,
        totalTransactions: ledgerEntries.length,
        openingBalance: openingImpact,
      },
      ledger: ledgerEntries,
    };
  }

  async exportToCsv(
    tenantClient: PrismaClient,
    supplierId: string,
    queryDto: LedgerQueryDto,
  ): Promise<string> {
    const ledger = await this.getSupplierLedger(
      tenantClient,
      supplierId,
      queryDto,
    );

    let csv = "Date,Type,Reference,Description,Debit,Credit,Balance\n";

    ledger.ledger.forEach((entry) => {
      const entryDate = new Date(entry.date).toISOString().split("T")[0];
      csv += `"${entryDate}","${entry.type}","${entry.reference}","${entry.description}","${entry.debit}","${entry.credit}","${entry.balance}"\n`;
    });

    return csv;
  }

  async exportToPdf(
    tenantClient: PrismaClient,
    supplierId: string,
    queryDto: LedgerQueryDto,
  ): Promise<Buffer> {
    const ledger = await this.getSupplierLedger(
      tenantClient,
      supplierId,
      queryDto,
    );

    // Create PDF document
    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
      info: {
        Title: `Supplier Ledger - ${ledger.supplier.name}`,
        Author: "Inventory Management System",
        Subject: "Supplier Ledger Report",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk) => chunks.push(chunk));

    return new Promise<Buffer>((resolve, reject) => {
      doc.on("end", () => {
        resolve(Buffer.concat(chunks));
      });

      doc.on("error", reject);

      // Header
      doc
        .fontSize(24)
        .font("Helvetica-Bold")
        .text("SUPPLIER LEDGER REPORT", { align: "center" });

      doc.moveDown(0.5);
      doc
        .fontSize(14)
        .font("Helvetica")
        .text(ledger.supplier.name, { align: "center" });

      doc.moveDown(1);

      // Supplier Information
      doc
        .fontSize(12)
        .font("Helvetica-Bold")
        .text("Supplier Information", 50, doc.y);

      doc.moveDown(0.5);
      doc.fontSize(10).font("Helvetica");

      if (ledger.supplier.contactPerson) {
        doc.text(`Contact Person: ${ledger.supplier.contactPerson}`);
      }
      if (ledger.supplier.email) {
        doc.text(`Email: ${ledger.supplier.email}`);
      }
      if (ledger.supplier.phone) {
        doc.text(`Phone: ${ledger.supplier.phone}`);
      }

      doc.moveDown(1);

      // Date Range
      if (queryDto.startDate || queryDto.endDate) {
        doc
          .fontSize(10)
          .font("Helvetica")
          .text(
            `Period: ${queryDto.startDate || "Beginning"} to ${queryDto.endDate || "End"}`,
            { align: "left" },
          );
        doc.moveDown(0.5);
      }

      // Summary Section
      doc.fontSize(12).font("Helvetica-Bold").text("Summary", 50, doc.y);

      doc.moveDown(0.5);
      doc.fontSize(10).font("Helvetica");

      doc.text(
        `Total Purchases: Rs. ${ledger.summary.totalPurchases.toFixed(2)}`,
      );
      doc.text(`Total Paid: Rs. ${ledger.summary.totalPaid.toFixed(2)}`);
      doc.text(`Total Returns: Rs. ${ledger.summary.totalReturns.toFixed(2)}`);
      if (ledger.summary.openingBalance) {
        doc.text(
          `Opening Balance: Rs. ${Math.abs(ledger.summary.openingBalance).toFixed(2)}`,
        );
      }
      doc.font("Helvetica-Bold");
      if (ledger.summary.currentBalance >= 0) {
        doc.fillColor("#dc2626");
      } else {
        doc.fillColor("#16a34a");
      }
      doc.text(
        `Current Balance: Rs. ${ledger.summary.currentBalance.toFixed(2)}`,
      );
      doc.fillColor("#000000"); // Reset to black

      doc.moveDown(1);

      // Transaction Table Header
      if (ledger.ledger.length > 0) {
        doc
          .fontSize(12)
          .font("Helvetica-Bold")
          .text("Transaction Details", 50, doc.y);

        doc.moveDown(0.5);

        // Table headers
        const tableTop = doc.y;
        const tableLeft = 50;
        const colWidths = [80, 60, 80, 150, 70, 70, 80];
        const rowHeight = 20;

        doc
          .fontSize(9)
          .font("Helvetica-Bold")
          .text("Date", tableLeft, tableTop)
          .text("Type", tableLeft + colWidths[0], tableTop)
          .text("Reference", tableLeft + colWidths[0] + colWidths[1], tableTop)
          .text(
            "Description",
            tableLeft + colWidths[0] + colWidths[1] + colWidths[2],
            tableTop,
          )
          .text(
            "Debit",
            tableLeft +
              colWidths[0] +
              colWidths[1] +
              colWidths[2] +
              colWidths[3],
            tableTop,
            { align: "right" },
          )
          .text(
            "Credit",
            tableLeft +
              colWidths[0] +
              colWidths[1] +
              colWidths[2] +
              colWidths[3] +
              colWidths[4],
            tableTop,
            { align: "right" },
          )
          .text(
            "Balance",
            tableLeft +
              colWidths[0] +
              colWidths[1] +
              colWidths[2] +
              colWidths[3] +
              colWidths[4] +
              colWidths[5],
            tableTop,
            { align: "right" },
          );

        // Draw header line
        doc
          .moveTo(tableLeft, tableTop + rowHeight)
          .lineTo(
            tableLeft + colWidths.reduce((a, b) => a + b, 0),
            tableTop + rowHeight,
          )
          .stroke();

        // Transaction rows
        let currentY = tableTop + rowHeight + 5;
        doc.fontSize(8).font("Helvetica");

        ledger.ledger.forEach((entry, index) => {
          // Check if we need a new page
          if (currentY > doc.page.height - 100) {
            doc.addPage();
            currentY = 50;
          }

          const entryDate = new Date(entry.date).toISOString().split("T")[0];

          doc
            .text(entryDate, tableLeft, currentY, { width: colWidths[0] })
            .text(entry.type, tableLeft + colWidths[0], currentY, {
              width: colWidths[1],
            })
            .text(
              entry.reference,
              tableLeft + colWidths[0] + colWidths[1],
              currentY,
              { width: colWidths[2] },
            )
            .text(
              entry.description.substring(0, 30),
              tableLeft + colWidths[0] + colWidths[1] + colWidths[2],
              currentY,
              { width: colWidths[3] },
            )
            .text(
              entry.debit > 0 ? `Rs. ${entry.debit.toFixed(2)}` : "-",
              tableLeft +
                colWidths[0] +
                colWidths[1] +
                colWidths[2] +
                colWidths[3],
              currentY,
              { width: colWidths[4], align: "right" },
            )
            .text(
              entry.credit > 0 ? `Rs. ${entry.credit.toFixed(2)}` : "-",
              tableLeft +
                colWidths[0] +
                colWidths[1] +
                colWidths[2] +
                colWidths[3] +
                colWidths[4],
              currentY,
              { width: colWidths[5], align: "right" },
            )
            .text(
              `Rs. ${entry.balance.toFixed(2)}`,
              tableLeft +
                colWidths[0] +
                colWidths[1] +
                colWidths[2] +
                colWidths[3] +
                colWidths[4] +
                colWidths[5],
              currentY,
              { width: colWidths[6], align: "right" },
            );

          currentY += rowHeight;
        });
      } else {
        doc
          .fontSize(10)
          .font("Helvetica")
          .text("No transactions found for the selected period.", {
            align: "center",
          });
      }

      // Footer
      const pageCount = doc.bufferedPageRange().count;
      for (let i = 0; i < pageCount; i++) {
        doc.switchToPage(i);
        doc
          .fontSize(8)
          .font("Helvetica")
          .text(
            `Page ${i + 1} of ${pageCount} | Generated: ${new Date().toLocaleString()}`,
            50,
            doc.page.height - 30,
            { align: "center", width: doc.page.width - 100 },
          );
      }

      doc.end();
    });
  }
}
