import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { OpeningBalanceType, Prisma, PrismaClient } from "@prisma/client";
import {
  CreateCustomerDto,
  CustomerOpeningBalanceDto,
} from "./dto/create-customer.dto";
import { UpdateCustomerDto } from "./dto/update-customer.dto";
import { CustomerFiltersDto } from "./dto/customer-filters.dto";
import { CustomerStatsDto } from "./dto/customer-stats.dto";
import { createPaginatedResponse } from "../common/utils/pagination.helper";

@Injectable()
export class CustomersService {
  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for customer operations",
      );
    }

    return tenantClient;
  }

  async create(
    tenantClient: PrismaClient,
    createCustomerDto: CreateCustomerDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    // Check for duplicate email if provided
    if (createCustomerDto.email) {
      const existingCustomer = await prisma.customer.findUnique({
        where: { email: createCustomerDto.email },
      });
      if (existingCustomer) {
        throw new ConflictException("Customer with this email already exists");
      }
    }

    // Generate unique customer number
    const customerNumber = await this.generateCustomerNumber(prisma);

    const { openingBalance, ...customerData } = createCustomerDto as Omit<
      CreateCustomerDto,
      "openingBalance"
    > & {
      openingBalance?: CustomerOpeningBalanceDto;
    };

    const data: Prisma.CustomerCreateInput = {
      ...customerData,
      customerNumber,
    };

    if (
      openingBalance &&
      openingBalance.amount !== undefined &&
      openingBalance.amount !== null
    ) {
      const amountDecimal = new Prisma.Decimal(openingBalance.amount);
      data.openingBalanceAmount = amountDecimal;
      data.openingBalanceType = openingBalance.type;
      data.openingBalanceDate = openingBalance.date
        ? new Date(openingBalance.date)
        : new Date();
      data.openingBalanceNote = openingBalance.note;
      data.openingBalanceCreatedBy = userId;

      const numericImpact =
        openingBalance.type === OpeningBalanceType.RECEIVABLE
          ? openingBalance.amount
          : -openingBalance.amount;

      data.balance = new Prisma.Decimal(numericImpact);
    }

    return prisma.customer.create({
      data,
    });
  }

  async findAll(tenantClient: PrismaClient, filters: CustomerFiltersDto) {
    const prisma = this.getPrisma(tenantClient);
    const { page = 1, limit = 10, search, isActive } = filters;
    const skip = (page - 1) * limit;

    const where: any = {
      isActive: true,
    };

    // Apply search filter
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    // Apply active status filter
    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          customerNumber: true,
          name: true,
          email: true,
          phone: true,
          city: true,
          loyaltyPoints: true,
          totalPurchases: true,
          lastPurchaseDate: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          openingBalanceAmount: true,
          openingBalanceType: true,
          openingBalanceDate: true,
          openingBalanceNote: true,
        },
      }),
      prisma.customer.count({ where }),
    ]);

    return createPaginatedResponse(customers, total, page, limit);
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        sales: {
          select: {
            id: true,
            saleNumber: true,
            saleDate: true,
            totalAmount: true,
            status: true,
            paymentStatus: true,
          },
          orderBy: { saleDate: "desc" },
          take: 10, // Last 10 sales
        },
      },
    });

    if (!customer) {
      throw new NotFoundException("Customer not found");
    }

    return customer;
  }

  async findByEmail(tenantClient: PrismaClient, email: string) {
    const prisma = this.getPrisma(tenantClient);
    return prisma.customer.findUnique({
      where: { email },
    });
  }

  async findByPhone(tenantClient: PrismaClient, phone: string) {
    const prisma = this.getPrisma(tenantClient);
    return prisma.customer.findFirst({
      where: { phone },
    });
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateCustomerDto: UpdateCustomerDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    const customer = await this.findOne(tenantClient, id);

    // Check for duplicate email if being updated
    if (updateCustomerDto.email && updateCustomerDto.email !== customer.email) {
      const existingCustomer = await prisma.customer.findUnique({
        where: { email: updateCustomerDto.email },
      });
      if (existingCustomer) {
        throw new ConflictException("Customer with this email already exists");
      }
    }

    const { openingBalance, ...updateData } = updateCustomerDto as Omit<
      UpdateCustomerDto,
      "openingBalance"
    > & {
      openingBalance?: CustomerOpeningBalanceDto;
    };

    const data: Prisma.CustomerUpdateInput = {
      ...updateData,
    };

    if (openingBalance) {
      const salesCount = await prisma.sale.count({ where: { customerId: id } });
      if (salesCount > 0) {
        throw new BadRequestException(
          "Cannot modify opening balance after transactions have been recorded.",
        );
      }

      if (
        openingBalance.amount === undefined ||
        openingBalance.amount === null
      ) {
        data.openingBalanceAmount = null;
        data.openingBalanceType = null;
        data.openingBalanceDate = null;
        data.openingBalanceNote = null;
        data.balance = new Prisma.Decimal(0);
      } else {
        const amountDecimal = new Prisma.Decimal(openingBalance.amount);
        data.openingBalanceAmount = amountDecimal;
        data.openingBalanceType = openingBalance.type;
        data.openingBalanceDate = openingBalance.date
          ? new Date(openingBalance.date)
          : new Date();
        data.openingBalanceNote = openingBalance.note;
        data.openingBalanceCreatedBy =
          customer.openingBalanceCreatedBy || undefined;

        const numericImpact =
          openingBalance.type === OpeningBalanceType.RECEIVABLE
            ? openingBalance.amount
            : -openingBalance.amount;

        data.balance = new Prisma.Decimal(numericImpact);
      }
    }

    return prisma.customer.update({
      where: { id },
      data,
    });
  }

  async updateLoyaltyPoints(
    tenantClient: PrismaClient,
    id: string,
    points: number,
    action: "ADD" | "SUBTRACT",
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    const customer = await this.findOne(tenantClient, id);

    const newPoints =
      action === "ADD"
        ? customer.loyaltyPoints + points
        : Math.max(0, customer.loyaltyPoints - points);

    return prisma.customer.update({
      where: { id },
      data: { loyaltyPoints: newPoints },
    });
  }

  async delete(tenantClient: PrismaClient, id: string, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    const customer = await this.findOne(tenantClient, id);

    if (!customer.isActive) {
      return customer;
    }

    return prisma.customer.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async findDeleted(tenantClient: PrismaClient) {
    const prisma = this.getPrisma(tenantClient);

    const customers = await prisma.customer.findMany({
      where: { isActive: false },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        customerNumber: true,
        name: true,
        email: true,
        phone: true,
        city: true,
        totalPurchases: true,
        lastPurchaseDate: true,
        loyaltyPoints: true,
        updatedAt: true,
        balance: true,
      },
    });

    return customers.map((customer) => ({
      ...customer,
      totalPurchases: Number(customer.totalPurchases),
      balance: Number(customer.balance),
      deletedAt: customer.updatedAt,
    }));
  }

  async restore(tenantClient: PrismaClient, id: string, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    await this.findOne(tenantClient, id);

    return prisma.customer.update({
      where: { id },
      data: { isActive: true },
    });
  }

  async permanentDelete(
    tenantClient: PrismaClient,
    id: string,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    const customer = await prisma.customer.findUnique({
      where: { id },
      select: {
        id: true,
        balance: true,
        name: true,
      },
    });

    if (!customer) {
      throw new NotFoundException("Customer not found");
    }

    if (Number(customer.balance) !== 0) {
      throw new ConflictException(
        "Cannot permanently delete customer with an outstanding balance",
      );
    }

    await prisma.sale.updateMany({
      where: { customerId: id },
      data: { customerId: null },
    });

    await prisma.heldInvoice.updateMany({
      where: { customerId: id },
      data: { customerId: null },
    });

    await prisma.customer.delete({
      where: { id },
    });

    return { message: "Customer permanently deleted successfully" };
  }

  async getCustomerStats(
    tenantClient: PrismaClient,
    id: string,
  ): Promise<CustomerStatsDto> {
    const prisma = this.getPrisma(tenantClient);
    const customer = await this.findOne(tenantClient, id);

    // Get sales statistics
    const salesStats = await prisma.sale.aggregate({
      where: { customerId: id, status: "COMPLETED" },
      _count: { id: true },
      _sum: { totalAmount: true },
    });

    const totalPurchases = salesStats._count.id;
    const totalSpent = Number(salesStats._sum.totalAmount || 0);
    const averageOrderValue =
      totalPurchases > 0 ? totalSpent / totalPurchases : 0;

    // Get last purchase date
    const lastSale = await prisma.sale.findFirst({
      where: { customerId: id, status: "COMPLETED" },
      orderBy: { saleDate: "desc" },
      select: { saleDate: true },
    });

    // Get this month's statistics
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const thisMonthStats = await prisma.sale.aggregate({
      where: {
        customerId: id,
        status: "COMPLETED",
        saleDate: { gte: startOfMonth },
      },
      _count: { id: true },
      _sum: { totalAmount: true },
    });

    return {
      totalPurchases,
      totalSpent,
      averageOrderValue,
      lastPurchaseDate: lastSale?.saleDate || null,
      loyaltyPoints: customer.loyaltyPoints,
      purchasesThisMonth: thisMonthStats._count.id,
      spentThisMonth: Number(thisMonthStats._sum.totalAmount || 0),
    };
  }

  async getLedgerOverview(tenantClient: PrismaClient, search?: string) {
    const prisma = this.getPrisma(tenantClient);
    const where: any = {
      isActive: true,
    };

    // Apply search filter
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
        { customerNumber: { contains: search, mode: "insensitive" } },
      ];
    }

    const customers = await prisma.customer.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        customerNumber: true,
        address: true,
        balance: true,
        totalPurchases: true,
        lastPurchaseDate: true,
        openingBalanceAmount: true,
        openingBalanceType: true,
        openingBalanceDate: true,
        openingBalanceNote: true,
        sales: {
          select: {
            id: true,
            totalAmount: true,
            amountPaid: true,
            status: true,
            saleDate: true,
            customerPayments: {
              select: {
                amount: true,
                paymentDate: true,
              },
            },
            payments: {
              select: {
                amount: true,
              },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    // Pull refunds for all these customers in one query to avoid N+1
    const customerIds = customers.map((c) => c.id);

    // Get SaleRefund records (direct refunds)
    const refunds = await prisma.saleRefund.findMany({
      where: {
        originalSale: {
          customerId: { in: customerIds },
        },
      },
      select: {
        refundAmount: true,
        originalSale: { select: { customerId: true } },
      },
    });

    // Get SaleReturn records (processed sale returns)
    const saleReturns = await prisma.saleReturn.findMany({
      where: {
        originalSale: {
          customerId: { in: customerIds },
        },
        status: "PROCESSED", // Only include processed returns
      },
      select: {
        totalAmount: true,
        returnNumber: true,
        originalSale: { select: { customerId: true } },
      },
    });

    // Get all Payment records with negative amounts (refunds) for all customers' sales
    const allSaleIdsForRefunds = customers.flatMap((c) =>
      c.sales.map((s) => s.id),
    );
    const refundPayments =
      allSaleIdsForRefunds.length > 0
        ? await prisma.payment.findMany({
            where: {
              saleId: { in: allSaleIdsForRefunds },
              amount: { lt: 0 }, // Negative amounts are refunds
            },
            select: {
              amount: true,
              notes: true,
              saleId: true,
              paymentDate: true,
              sale: {
                select: {
                  customerId: true,
                },
              },
            },
          })
        : [];

    // Filter out payments that are from sale returns (to avoid double counting)
    const saleReturnNumbers = saleReturns.map((sr) => sr.returnNumber);
    const nonReturnRefundPayments = refundPayments.filter((payment) => {
      if (!payment.notes) return true;
      // Check if this payment is for a sale return
      const isFromSaleReturn = saleReturnNumbers.some(
        (returnNumber) =>
          payment.notes?.includes(returnNumber) ||
          payment.notes?.toLowerCase().includes("sale return"),
      );
      return !isFromSaleReturn;
    });

    // Calculate total refunds per customer (SaleRefund + SaleReturn + other negative Payment records)
    const customerIdToRefundTotal = new Map<string, number>();
    for (const r of refunds) {
      const cid = r.originalSale.customerId;
      customerIdToRefundTotal.set(
        cid,
        (customerIdToRefundTotal.get(cid) || 0) + Number(r.refundAmount),
      );
    }

    for (const sr of saleReturns) {
      const cid = sr.originalSale.customerId;
      customerIdToRefundTotal.set(
        cid,
        (customerIdToRefundTotal.get(cid) || 0) + Number(sr.totalAmount),
      );
    }

    // Add other negative Payment records (refunds not from sale returns)
    // Exclude discount adjustments - they should be counted in totalPaid, not totalRefunds
    for (const payment of nonReturnRefundPayments) {
      // Skip discount adjustments - they're handled in totalPaid calculation
      const isDiscountAdjustment =
        payment.notes?.toLowerCase().includes("discount adjustment") ||
        payment.notes?.toLowerCase().includes("discount");
      if (isDiscountAdjustment) {
        continue; // Skip discount adjustments - they're counted in totalPaid, not refunds
      }

      const cid = payment.sale.customerId;
      if (cid) {
        customerIdToRefundTotal.set(
          cid,
          (customerIdToRefundTotal.get(cid) || 0) +
            Math.abs(Number(payment.amount)),
        );
      }
    }

    // Get all Payment records for all customers' sales in one query (performance optimization)
    const allSaleIds = customers.flatMap((c) => c.sales.map((s) => s.id));
    const allPayments =
      allSaleIds.length > 0
        ? await prisma.payment.findMany({
            where: {
              saleId: { in: allSaleIds },
              amount: { gte: 0 }, // Only positive payments, exclude negative refunds
            },
            select: {
              amount: true,
              saleId: true,
            },
          })
        : [];

    // Group payments by saleId for quick lookup
    const paymentsBySaleId = new Map<string, number>();
    allPayments.forEach((payment) => {
      const current = paymentsBySaleId.get(payment.saleId) || 0;
      paymentsBySaleId.set(payment.saleId, current + Number(payment.amount));
    });

    return customers.map((customer) => {
      // Calculate totals for display - using same method as detailed ledger
      const totalSales = customer.sales.reduce(
        (sum, sale) => sum + Number(sale.totalAmount),
        0,
      );

      // Calculate totalPaid exactly like the detailed ledger's calculatedTotalPaid (line 366-368)
      // Which sums all PAYMENT type transactions from ledger entries
      // The ledger entries include:
      // 1. Positive CustomerPayments (as PAYMENT credits)
      // 2. Negative CustomerPayments converted to positive (as "Refund Payment" credits) - if not already in Payment table
      // 3. Negative Payment records (nonReturnRefundPayments) converted to positive (as "Refund Payment" credits)
      // 4. Virtual payments (uncovered amountPaid)

      let totalPaid = 0;
      customer.sales.forEach((sale) => {
        // 1. Sum positive CustomerPayments (these become PAYMENT credits)
        const positivePayments = sale.customerPayments
          .filter((p) => Number(p.amount) >= 0)
          .reduce((sum, p) => sum + Number(p.amount), 0);

        // 2. Get negative CustomerPayments (discount adjustments)
        const negativeCustomerPayments = sale.customerPayments.filter(
          (p) => Number(p.amount) < 0,
        );

        // 3. Get matching Payment records (nonReturnRefundPayments) for this sale
        const matchingRefundPayments = nonReturnRefundPayments.filter(
          (p) => p.sale.customerId === customer.id && p.saleId === sale.id,
        );

        // 4. Sum negative CustomerPayments that are NOT already in Payment table
        // (to avoid double counting - Payment and CustomerPayment are separate tables)
        const discountFromCustomerPayments = negativeCustomerPayments
          .filter((cp) => {
            const cpAmount = Math.abs(Number(cp.amount));
            const cpDate = new Date(cp.paymentDate).getTime();
            // Check if this CustomerPayment matches a Payment record
            const isMatched = matchingRefundPayments.some(
              (rp) =>
                Math.abs(Number(rp.amount)) === cpAmount &&
                Math.abs(new Date(rp.paymentDate).getTime() - cpDate) < 60000, // Within 1 minute
            );
            return !isMatched;
          })
          .reduce((sum, p) => sum + Math.abs(Number(p.amount)), 0);

        // 5. Sum negative Payment records (these become "Refund Payment" credits)
        const discountFromPayments = matchingRefundPayments.reduce(
          (sum, p) => sum + Math.abs(Number(p.amount)),
          0,
        );

        // 6. Calculate virtual payment (uncovered amountPaid)
        // This matches the detailed ledger's virtualPaymentTransactions logic
        const coveredByPayments =
          positivePayments +
          discountFromCustomerPayments +
          discountFromPayments;
        const uncoveredAmount = Math.max(
          0,
          Number(sale.amountPaid || 0) - coveredByPayments,
        );

        // Total paid for this sale = all payment credits
        totalPaid +=
          positivePayments +
          discountFromCustomerPayments +
          discountFromPayments +
          uncoveredAmount;
      });

      const totalRefunds = customerIdToRefundTotal.get(customer.id) || 0;

      // Calculate balance using the same formula as detailed ledger to ensure consistency
      // This matches: openingImpact + totalSales - totalPaid - totalRefunds
      const openingAmount = customer.openingBalanceAmount
        ? Number(customer.openingBalanceAmount)
        : 0;
      const openingImpact =
        customer.openingBalanceType === OpeningBalanceType.RECEIVABLE
          ? openingAmount
          : customer.openingBalanceType === OpeningBalanceType.PAYABLE
            ? -openingAmount
            : 0;

      // Calculate balance the same way as detailed ledger
      const currentBalance =
        openingImpact + totalSales - totalPaid - totalRefunds;

      const lastTransactionDate =
        customer.sales.length > 0
          ? customer.sales.sort(
              (a, b) =>
                new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime(),
            )[0].saleDate
          : customer.lastPurchaseDate;

      return {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        customerNumber: customer.customerNumber,
        address: customer.address,
        balance: currentBalance,
        totalSales,
        totalPaid,
        totalRefunds,
        lastTransactionDate,
        transactionCount: customer.sales.length,
        openingBalanceAmount: openingAmount,
        openingBalanceType: customer.openingBalanceType,
        openingBalanceDate: customer.openingBalanceDate,
        openingBalanceNote: customer.openingBalanceNote,
      };
    });
  }

  async searchCustomers(tenantClient: PrismaClient, query: string) {
    const prisma = this.getPrisma(tenantClient);
    return prisma.customer.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
          { phone: { contains: query, mode: "insensitive" } },
          { customerNumber: { contains: query, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        customerNumber: true,
        name: true,
        email: true,
        phone: true,
        loyaltyPoints: true,
      },
      take: 10,
      orderBy: { name: "asc" },
    });
  }

  private async generateCustomerNumber(prisma: PrismaClient): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, "");

    // Find the highest number for today
    const lastCustomer = await prisma.customer.findFirst({
      where: {
        customerNumber: {
          startsWith: `CUST-${dateStr}`,
        },
      },
      orderBy: { customerNumber: "desc" },
    });

    let sequence = 1;
    if (lastCustomer) {
      const lastSequence = parseInt(lastCustomer.customerNumber.split("-")[2]);
      sequence = lastSequence + 1;
    }

    return `CUST-${dateStr}-${sequence.toString().padStart(4, "0")}`;
  }
}
