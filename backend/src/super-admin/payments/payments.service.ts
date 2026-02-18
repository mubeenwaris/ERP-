import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { MasterPrismaService } from "../../master-prisma/master-prisma.service";
import { CreatePaymentDto } from "./dto/create-payment.dto";
import { UpdatePaymentDto } from "./dto/update-payment.dto";
import { PaymentFiltersDto } from "./dto/payment-filters.dto";
import { Prisma } from "@prisma/client";
const Decimal = Prisma.Decimal;
type Decimal = Prisma.Decimal;

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(private masterPrisma: MasterPrismaService) { }

  async create(createPaymentDto: CreatePaymentDto) {
    // Verify subscription exists
    const subscription = await this.masterPrisma.subscription.findUnique({
      where: { id: createPaymentDto.subscriptionId },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!subscription) {
      throw new NotFoundException("Subscription not found");
    }

    // Check if reference number already exists (if provided)
    if (createPaymentDto.referenceNumber) {
      const existing = await this.masterPrisma.payment.findUnique({
        where: { referenceNumber: createPaymentDto.referenceNumber },
      });

      if (existing) {
        throw new ConflictException(
          "Payment with this reference number already exists",
        );
      }
    }

    try {
      const payment = await this.masterPrisma.payment.create({
        data: {
          subscriptionId: createPaymentDto.subscriptionId,
          amount: new Decimal(createPaymentDto.amount),
          currency: createPaymentDto.currency || "USD",
          paymentDate: createPaymentDto.paymentDate
            ? new Date(createPaymentDto.paymentDate)
            : new Date(),
          paymentMethod: createPaymentDto.paymentMethod,
          referenceNumber: createPaymentDto.referenceNumber,
          status: createPaymentDto.status || "PENDING",
          notes: createPaymentDto.notes,
        },
        include: {
          subscription: {
            include: {
              tenant: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      });

      this.logger.log(
        `Payment created: ${payment.id} for subscription ${subscription.id}`,
      );
      return payment;
    } catch (error) {
      this.logger.error(`Failed to create payment: ${error.message}`);
      throw new BadRequestException("Failed to create payment");
    }
  }

  async findAll(params: { page?: number; limit?: number } & PaymentFiltersDto) {
    const {
      page,
      limit,
      subscriptionId,
      tenantId,
      paymentMethod,
      status,
      startDate,
      endDate,
    } = params;

    const shouldPaginate = page !== undefined || limit !== undefined;
    const finalPage = shouldPaginate ? (page ?? 1) : undefined;
    const finalLimit = shouldPaginate ? (limit ?? 100) : undefined;
    const skip =
      finalLimit !== undefined && finalPage !== undefined
        ? (finalPage - 1) * finalLimit
        : undefined;

    const where: any = {};

    if (subscriptionId) {
      where.subscriptionId = subscriptionId;
    }

    if (tenantId) {
      // Get subscriptions for this tenant
      const subscriptions = await this.masterPrisma.subscription.findMany({
        where: { tenantId },
        select: { id: true },
      });
      where.subscriptionId = { in: subscriptions.map((s) => s.id) };
    }

    if (paymentMethod) {
      where.paymentMethod = paymentMethod;
    }

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.paymentDate = {};
      if (startDate) {
        where.paymentDate.gte = new Date(startDate);
      }
      if (endDate) {
        where.paymentDate.lte = new Date(endDate);
      }
    }

    const [payments, total] = await Promise.all([
      this.masterPrisma.payment.findMany({
        where,
        orderBy: { paymentDate: "desc" },
        skip: skip ?? undefined,
        take: finalLimit ?? undefined,
        include: {
          subscription: {
            include: {
              tenant: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      }),
      this.masterPrisma.payment.count({ where }),
    ]);

    // Calculate totals
    const totalAmount = payments.reduce((sum, payment) => {
      return sum + Number(payment.amount);
    }, 0);

    return {
      data: payments,
      meta: {
        page: finalPage,
        limit: finalLimit,
        total,
        totalPages: finalLimit ? Math.ceil(total / finalLimit) : 1,
        totalAmount,
      },
    };
  }

  async findOne(id: string) {
    const payment = await this.masterPrisma.payment.findUnique({
      where: { id },
      include: {
        subscription: {
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                address: true,
              },
            },
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException("Payment not found");
    }

    return payment;
  }

  async update(id: string, updatePaymentDto: UpdatePaymentDto) {
    await this.findOne(id); // Verify payment exists

    // Check for reference number conflicts
    if (updatePaymentDto.referenceNumber) {
      const existing = await this.masterPrisma.payment.findFirst({
        where: {
          referenceNumber: updatePaymentDto.referenceNumber,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException(
          "Payment with this reference number already exists",
        );
      }
    }

    const updateData: any = {};

    if (updatePaymentDto.amount !== undefined) {
      updateData.amount = new Decimal(updatePaymentDto.amount);
    }
    if (updatePaymentDto.currency !== undefined)
      updateData.currency = updatePaymentDto.currency;
    if (updatePaymentDto.paymentDate !== undefined) {
      updateData.paymentDate = new Date(updatePaymentDto.paymentDate);
    }
    if (updatePaymentDto.paymentMethod !== undefined)
      updateData.paymentMethod = updatePaymentDto.paymentMethod;
    if (updatePaymentDto.referenceNumber !== undefined)
      updateData.referenceNumber = updatePaymentDto.referenceNumber;
    if (updatePaymentDto.status !== undefined)
      updateData.status = updatePaymentDto.status;
    if (updatePaymentDto.notes !== undefined)
      updateData.notes = updatePaymentDto.notes;

    return this.masterPrisma.payment.update({
      where: { id },
      data: updateData,
      include: {
        subscription: {
          include: {
            tenant: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id); // Verify payment exists

    // Only allow deletion of pending payments
    const payment = await this.masterPrisma.payment.findUnique({
      where: { id },
    });

    if (payment?.status !== "PENDING") {
      throw new BadRequestException("Can only delete pending payments");
    }

    return this.masterPrisma.payment.delete({
      where: { id },
    });
  }

  async getStats(tenantId?: string) {
    const where: any = {};

    if (tenantId) {
      const subscriptions = await this.masterPrisma.subscription.findMany({
        where: { tenantId },
        select: { id: true },
      });
      where.subscriptionId = { in: subscriptions.map((s) => s.id) };
    }

    const [totalPayments, totalAmount, byStatus, byMethod] = await Promise.all([
      this.masterPrisma.payment.count({ where }),
      this.masterPrisma.payment.aggregate({
        where,
        _sum: { amount: true },
      }),
      this.masterPrisma.payment.groupBy({
        by: ["status"],
        where,
        _count: { id: true },
        _sum: { amount: true },
      }),
      this.masterPrisma.payment.groupBy({
        by: ["paymentMethod"],
        where,
        _count: { id: true },
        _sum: { amount: true },
      }),
    ]);

    return {
      totalPayments,
      totalAmount: totalAmount._sum.amount
        ? Number(totalAmount._sum.amount)
        : 0,
      byStatus: byStatus.map((item) => ({
        status: item.status,
        count: item._count.id,
        amount: item._sum.amount ? Number(item._sum.amount) : 0,
      })),
      byMethod: byMethod.map((item) => ({
        method: item.paymentMethod,
        count: item._count.id,
        amount: item._sum.amount ? Number(item._sum.amount) : 0,
      })),
    };
  }
}
