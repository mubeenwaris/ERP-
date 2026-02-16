import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { OpeningBalanceType, PrismaClient } from "@prisma/client";
import { CustomerLedgerQueryDto } from "./dto/ledger-query.dto";

@Injectable()
export class CustomerLedgerService {
  private readonly logger = new Logger(CustomerLedgerService.name);

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for customer ledger operations",
      );
    }

    return tenantClient;
  }

  async getCustomerLedger(
    tenantClient: PrismaClient,
    customerId: string,
    queryDto: CustomerLedgerQueryDto,
  ) {
    const prisma = this.getPrisma(tenantClient);
    try {
      this.logger.log(`Getting customer ledger for customer ${customerId}`);

      // Get customer info
      const customer = await prisma.customer.findUnique({
        where: { id: customerId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          customerNumber: true,
          address: true,
          createdAt: true,
          openingBalanceAmount: true,
          openingBalanceType: true,
          openingBalanceDate: true,
          openingBalanceNote: true,
        },
      });

      if (!customer) {
        throw new NotFoundException("Customer not found");
      }

      const { startDate, endDate } = queryDto;

      // Get all sales for this customer
      const sales = await prisma.sale.findMany({
        where: {
          customerId,
          ...(startDate || endDate
            ? {
                saleDate: {
                  ...(startDate ? { gte: new Date(startDate) } : {}),
                  ...(endDate ? { lte: new Date(endDate) } : {}),
                },
              }
            : {}),
        },
        select: {
          id: true,
          saleNumber: true,
          saleDate: true,
          totalAmount: true,
          amountPaid: true,
          status: true,
          paymentStatus: true,
          customerPayments: {
            select: {
              id: true,
              amount: true,
              paymentMethod: true,
              referenceNumber: true,
              paymentDate: true,
              notes: true,
            },
            orderBy: {
              paymentDate: "asc",
            },
          },
        },
        orderBy: {
          saleDate: "asc",
        },
      });

      // Customer payments are now included in the sales query above

      // Get all refunds for this customer (direct refunds via SaleRefund)
      const refunds = await prisma.saleRefund.findMany({
        where: {
          originalSale: {
            customerId,
          },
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
          refundAmount: true,
          refundNumber: true,
          createdAt: true,
          reason: true,
          originalSale: {
            select: {
              saleNumber: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      });

      // Get FinancialEvents related to this customer (via sales)
      const financialEvents = await prisma.financialEvent.findMany({
        where: {
          referenceType: "SALE",
          referenceId: { in: sales.map((s) => s.id) },
          type: "REVENUE",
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

      // Get all sale returns for this customer's sales
      const saleReturns = await prisma.saleReturn.findMany({
        where: {
          originalSale: {
            customerId,
          },
          status: "PROCESSED", // Only include processed returns
          ...(startDate || endDate
            ? {
                OR: [
                  {
                    refundedAt: {
                      ...(startDate ? { gte: new Date(startDate) } : {}),
                      ...(endDate ? { lte: new Date(endDate) } : {}),
                    },
                  },
                  {
                    refundedAt: null,
                    createdAt: {
                      ...(startDate ? { gte: new Date(startDate) } : {}),
                      ...(endDate ? { lte: new Date(endDate) } : {}),
                    },
                  },
                ],
              }
            : {}),
        },
        select: {
          id: true,
          returnNumber: true,
          totalAmount: true,
          refundedAt: true,
          createdAt: true,
          reason: true,
          originalSale: {
            select: {
              saleNumber: true,
            },
          },
        },
        orderBy: [
          {
            refundedAt: { sort: "asc", nulls: "last" },
          },
          {
            createdAt: "asc",
          },
        ],
      });

      // Get sale return IDs to exclude their corresponding Payment records (to avoid double counting)
      const saleReturnIds = saleReturns.map((sr) => sr.id);

      // Get all Payment records with negative amounts (refunds) that are NOT from sale returns
      // Sale returns are already included above, so we only need other negative payments
      const saleIds = sales.map((s) => s.id);
      const refundPayments =
        saleIds.length > 0
          ? await prisma.payment.findMany({
              where: {
                saleId: { in: saleIds },
                amount: { lt: 0 }, // Negative amounts are refunds
                // Exclude payments that are from sale returns (they have notes containing return number)
                // We'll identify them by checking if the payment notes match a sale return number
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
                paymentDate: true,
                notes: true,
                sale: {
                  select: {
                    saleNumber: true,
                  },
                },
              },
              orderBy: {
                paymentDate: "asc",
              },
            })
          : [];

      // Filter out payments that are from sale returns (they have notes like "Sale return refund - RET-...")
      const nonReturnRefundPayments = refundPayments.filter((payment) => {
        if (!payment.notes) return true;
        // Check if this payment is for a sale return
        const isFromSaleReturn = saleReturns.some(
          (sr) =>
            payment.notes?.includes(sr.returnNumber) ||
            payment.notes?.toLowerCase().includes("sale return"),
        );
        return !isFromSaleReturn;
      });

      // Calculate summary
      const totalSales = sales.reduce(
        (sum, sale) => sum + Number(sale.totalAmount),
        0,
      );

      // Calculate total paid using hybrid approach
      // Primary: Use individual payment records (CustomerPayment)
      // Fallback: Use amountPaid for any missing historical data
      const totalPaidFromPayments = sales.reduce((sum, sale) => {
        return (
          sum +
          sale.customerPayments.reduce((paymentSum, payment) => {
            return paymentSum + Number(payment.amount);
          }, 0)
        );
      }, 0);

      // Calculate total amountPaid from all sales
      const totalAmountPaid = sales.reduce(
        (sum, sale) => sum + Number(sale.amountPaid),
        0,
      );

      // Use the higher of the two values to ensure we don't miss any payments
      // This handles cases where historical payments exist in amountPaid but not in CustomerPayment records
      const totalPaid = Math.max(totalPaidFromPayments, totalAmountPaid);

      const totalRefunds = refunds.reduce(
        (sum, refund) => sum + Number(refund.refundAmount),
        0,
      );
      const totalSaleReturns = saleReturns.reduce(
        (sum, returnRecord) => sum + Number(returnRecord.totalAmount),
        0,
      );
      const totalRefundPayments = nonReturnRefundPayments.reduce(
        (sum, payment) => sum + Math.abs(Number(payment.amount)),
        0,
      );

      // Total refunds = direct refunds (SaleRefund) + sale returns + other negative payments
      const totalAllRefunds =
        totalRefunds + totalSaleReturns + totalRefundPayments;

      const openingAmount = customer.openingBalanceAmount
        ? Number(customer.openingBalanceAmount)
        : 0;
      const openingImpact =
        customer.openingBalanceType === OpeningBalanceType.RECEIVABLE
          ? openingAmount
          : customer.openingBalanceType === OpeningBalanceType.PAYABLE
            ? -openingAmount
            : 0;
      const currentBalance =
        openingImpact + totalSales - totalPaid - totalAllRefunds;

      // Create virtual payment transactions for any missing historical payments
      // This handles cases where amountPaid exists but CustomerPayment records don't fully cover it
      const virtualPaymentTransactions = sales
        .filter((sale) => Number(sale.amountPaid) > 0)
        .map((sale) => {
          // Calculate covered amount correctly:
          // - Sum positive CustomerPayments (actual payments)
          // - Add discount adjustments (from CustomerPayments or Payment table, but not double count)
          // - Exclude return payments (they're handled as SALE_RETURN entries, not payments)
          const positivePayments = sale.customerPayments.filter(
            (p) => Number(p.amount) >= 0,
          );
          const negativePayments = sale.customerPayments.filter(
            (p) => Number(p.amount) < 0,
          );

          // Sum positive payments (actual money received)
          const positivePaymentsSum = positivePayments.reduce(
            (sum, payment) => sum + Number(payment.amount),
            0,
          );

          // Get matching refund payments from Payment table for this sale
          const saleRefundPayments = nonReturnRefundPayments.filter(
            (p) => p.sale.saleNumber === sale.saleNumber,
          );

          // Filter out return payments from negative CustomerPayments
          // Return payments have notes like "Sale return refund - SR-..." and are handled as SALE_RETURN entries
          const discountPayments = negativePayments.filter((payment) => {
            const notes = payment.notes || "";
            // Exclude return payments (they're handled separately as SALE_RETURN)
            const isReturnPayment =
              notes.toLowerCase().includes("sale return") ||
              notes.toLowerCase().includes("return refund") ||
              saleReturns.some((sr) => notes.includes(sr.returnNumber));
            return !isReturnPayment;
          });

          // Sum discount adjustments from CustomerPayments that are NOT already in Payment table
          const discountFromCustomerPayments = discountPayments
            .filter((payment) => {
              const paymentAmount = Number(payment.amount);
              const isAlreadyIncluded = saleRefundPayments.some(
                (refundPayment) =>
                  Math.abs(Number(refundPayment.amount)) ===
                    Math.abs(paymentAmount) &&
                  Math.abs(
                    new Date(refundPayment.paymentDate).getTime() -
                      new Date(payment.paymentDate).getTime(),
                  ) < 60000,
              );
              return !isAlreadyIncluded;
            })
            .reduce(
              (sum, payment) => sum + Math.abs(Number(payment.amount)),
              0,
            );

          // Sum discount adjustments from Payment table (exclude returns - they're in saleReturns)
          const discountFromPayments = saleRefundPayments
            .filter((payment) => {
              const notes = payment.notes || "";
              // Exclude return payments
              const isReturnPayment =
                notes.toLowerCase().includes("sale return") ||
                notes.toLowerCase().includes("return refund") ||
                saleReturns.some((sr) => notes.includes(sr.returnNumber));
              return !isReturnPayment;
            })
            .reduce(
              (sum, payment) => sum + Math.abs(Number(payment.amount)),
              0,
            );

          // Total covered amount = positive payments + discount adjustments (not double counted)
          const coveredAmount =
            positivePaymentsSum +
            discountFromCustomerPayments +
            discountFromPayments;

          // Calculate uncovered amount (amountPaid - covered by CustomerPayments and discounts)
          const uncoveredAmount = Number(sale.amountPaid) - coveredAmount;

          if (uncoveredAmount > 0.01) {
            // Use small tolerance for floating point
            return {
              id: `historical-${sale.id}`,
              date: sale.saleDate, // Use sale date as payment date for historical payments
              type: "PAYMENT" as const,
              reference: sale.saleNumber,
              description: `Payment - Historical (${uncoveredAmount > 0 ? "Partial" : "Full"})`,
              debit: 0,
              credit: uncoveredAmount,
              balance: 0, // Will be calculated
            };
          }
          return null;
        })
        .filter(Boolean);

      // Opening balance transaction if present
      const openingBalanceTransactions =
        customer.openingBalanceAmount && customer.openingBalanceType
          ? [
              {
                id: `opening-${customer.id}`,
                date: customer.openingBalanceDate || customer.createdAt,
                type: "OPENING_BALANCE" as const,
                reference: "OPENING",
                description: `Opening Balance${customer.openingBalanceNote ? ` - ${customer.openingBalanceNote}` : ""}`,
                debit:
                  customer.openingBalanceType === OpeningBalanceType.RECEIVABLE
                    ? Number(customer.openingBalanceAmount)
                    : 0,
                credit:
                  customer.openingBalanceType === OpeningBalanceType.PAYABLE
                    ? Number(customer.openingBalanceAmount)
                    : 0,
                balance: 0,
              },
            ]
          : [];

      // Combine and sort all transactions
      const transactions = [
        ...openingBalanceTransactions,
        ...sales.map((sale) => ({
          id: sale.id,
          date: sale.saleDate,
          type: "SALE" as const,
          reference: sale.saleNumber,
          description: `Sale - ${sale.status}`,
          debit: Number(sale.totalAmount),
          credit: 0,
          balance: 0, // Will be calculated
        })),
        ...refunds.map((refund) => ({
          id: refund.id,
          date: refund.createdAt,
          type: "REFUND" as const,
          reference: refund.refundNumber,
          description: `Refund - ${refund.reason}`,
          debit: 0,
          credit: Number(refund.refundAmount),
          balance: 0, // Will be calculated
        })),
        ...saleReturns.map((returnRecord) => ({
          id: returnRecord.id,
          date: returnRecord.refundedAt || returnRecord.createdAt,
          type: "SALE_RETURN" as const,
          reference: returnRecord.returnNumber,
          description: `Sale Return - ${returnRecord.reason || "Return processed"}`,
          debit: 0,
          credit: Number(returnRecord.totalAmount), // Reduces what customer owes
          balance: 0, // Will be calculated
        })),
        ...nonReturnRefundPayments.map((payment) => ({
          id: payment.id,
          date: payment.paymentDate,
          type: "PAYMENT" as const,
          reference: payment.sale.saleNumber,
          description: `Refund Payment${payment.notes ? ` - ${payment.notes}` : ""}`,
          debit: 0,
          credit: Math.abs(Number(payment.amount)), // Negative amount converted to positive credit
          balance: 0, // Will be calculated
        })),
        ...sales.flatMap((sale) =>
          sale.customerPayments
            .filter((payment) => {
              // Filter out negative payments that are already included in nonReturnRefundPayments
              // to avoid double counting discount adjustments
              // Match by saleId, amount, and paymentDate since Payment and CustomerPayment are separate tables
              const paymentAmount = Number(payment.amount);
              if (paymentAmount < 0) {
                const isAlreadyIncluded = nonReturnRefundPayments.some(
                  (refundPayment) =>
                    refundPayment.sale.saleNumber === sale.saleNumber &&
                    Math.abs(Number(refundPayment.amount)) ===
                      Math.abs(paymentAmount) &&
                    Math.abs(
                      new Date(refundPayment.paymentDate).getTime() -
                        new Date(payment.paymentDate).getTime(),
                    ) < 60000, // Within 1 minute
                );
                return !isAlreadyIncluded;
              }
              return true;
            })
            .map((payment) => {
              const paymentAmount = Number(payment.amount);
              // Handle negative payments (discounts/adjustments) correctly
              if (paymentAmount < 0) {
                return {
                  id: payment.id,
                  date: payment.paymentDate,
                  type: "PAYMENT" as const,
                  reference: sale.saleNumber,
                  description: `Refund Payment${payment.notes ? ` - ${payment.notes}` : ` - Discount adjustment`}`,
                  debit: 0,
                  credit: Math.abs(paymentAmount), // Convert negative to positive credit
                  balance: 0, // Will be calculated
                };
              }
              return {
                id: payment.id,
                date: payment.paymentDate,
                type: "PAYMENT" as const,
                reference: sale.saleNumber,
                description: `Payment - ${payment.paymentMethod}${payment.referenceNumber ? ` (${payment.referenceNumber})` : ""}`,
                debit: 0,
                credit: paymentAmount,
                balance: 0, // Will be calculated
              };
            }),
        ),
        ...virtualPaymentTransactions,
        // Include FinancialEvents as derived entries
        ...financialEvents.map((event) => ({
          id: `financial-${event.id}`,
          date: event.createdAt,
          type: "FINANCIAL_EVENT" as const,
          reference: event.referenceId,
          description: `Financial Event - ${event.type} (from ${event.referenceType})`,
          debit: event.type === "REVENUE" ? Number(event.amount) : 0,
          credit: event.type !== "REVENUE" ? Number(event.amount) : 0,
          balance: 0, // Will be calculated
        })),
      ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      // Calculate running balance
      let runningBalance = 0;
      const ledgerEntries = transactions.map((transaction) => {
        runningBalance += transaction.debit - transaction.credit;
        return {
          ...transaction,
          balance: runningBalance,
        };
      });

      // Calculate summary from actual ledger transactions to ensure accuracy
      // This ensures the summary matches what's shown in the ledger
      const calculatedTotalSales = ledgerEntries
        .filter((t) => t.type === "SALE")
        .reduce((sum, t) => sum + t.debit, 0);

      const calculatedTotalPaid = ledgerEntries
        .filter((t) => t.type === "PAYMENT")
        .reduce((sum, t) => sum + t.credit, 0);

      const calculatedTotalRefunds = ledgerEntries
        .filter((t) => t.type === "REFUND" || t.type === "SALE_RETURN")
        .reduce((sum, t) => sum + t.credit, 0);

      // Get the final balance from the last ledger entry (most accurate)
      const finalBalance =
        ledgerEntries.length > 0
          ? ledgerEntries[ledgerEntries.length - 1].balance
          : openingImpact;

      // Calculate total payment records count
      const totalPaymentRecords = sales.reduce(
        (sum, sale) => sum + sale.customerPayments.length,
        0,
      );

      this.logger.log(
        `Customer ledger calculated - Sales: ${calculatedTotalSales}, Paid: ${calculatedTotalPaid}, Refunds: ${calculatedTotalRefunds}, Balance: ${finalBalance}`,
      );
      this.logger.log(
        `Customer payments found: ${totalPaymentRecords} payments totaling ${totalPaidFromPayments}`,
      );
      this.logger.log(
        `Sales found: ${sales.length} sales totaling ${totalSales}`,
      );
      this.logger.log(
        `Sale returns found: ${saleReturns.length} returns totaling ${totalSaleReturns}`,
      );

      return {
        customer,
        summary: {
          totalSales: calculatedTotalSales, // Use calculated from transactions
          totalPaid: calculatedTotalPaid, // Use calculated from transactions
          totalRefunds: calculatedTotalRefunds, // Use calculated from transactions
          currentBalance: finalBalance, // Use final balance from ledger
          totalTransactions: ledgerEntries.length,
          openingBalance: openingImpact,
        },
        ledger: ledgerEntries,
      };
    } catch (error) {
      this.logger.error(
        `Error getting customer ledger for customer ${customerId}:`,
        error,
      );
      throw error;
    }
  }

  async exportToCsv(
    tenantClient: PrismaClient,
    customerId: string,
    queryDto: CustomerLedgerQueryDto,
  ): Promise<string> {
    const ledgerData = await this.getCustomerLedger(
      tenantClient,
      customerId,
      queryDto,
    );

    const headers = [
      "Date",
      "Type",
      "Reference",
      "Description",
      "Debit",
      "Credit",
      "Balance",
    ];
    const rows = ledgerData.ledger.map((entry) => [
      new Date(entry.date).toISOString().split("T")[0],
      entry.type,
      entry.reference,
      entry.description,
      entry.debit.toFixed(2),
      entry.credit.toFixed(2),
      entry.balance.toFixed(2),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((field) => `"${field}"`).join(","))
      .join("\n");

    return csvContent;
  }

  async exportToPdf(
    tenantClient: PrismaClient,
    customerId: string,
    queryDto: CustomerLedgerQueryDto,
  ): Promise<Buffer> {
    // This would require a PDF library like puppeteer or pdfkit
    // For now, return a simple text representation
    const ledgerData = await this.getCustomerLedger(
      tenantClient,
      customerId,
      queryDto,
    );

    const content = `
Customer Ledger Report
Customer: ${ledgerData.customer.name}
Generated: ${new Date().toISOString()}

Summary:
Total Sales: Rs. ${ledgerData.summary.totalSales.toFixed(2)}
Total Paid: Rs. ${ledgerData.summary.totalPaid.toFixed(2)}
Total Refunds: Rs. ${ledgerData.summary.totalRefunds.toFixed(2)}
Current Balance: Rs. ${ledgerData.summary.currentBalance.toFixed(2)}

Transactions:
${ledgerData.ledger
  .map(
    (entry) =>
      `${new Date(entry.date).toISOString().split("T")[0]} | ${entry.type} | ${entry.reference} | ${entry.description} | Rs. ${entry.debit.toFixed(2)} | Rs. ${entry.credit.toFixed(2)} | Rs. ${entry.balance.toFixed(2)}`,
  )
  .join("\n")}
    `;

    return Buffer.from(content, "utf-8");
  }
}
