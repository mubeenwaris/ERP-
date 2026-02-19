import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { MasterPrismaService } from "../../master-prisma/master-prisma.service";
import { CreateSubscriptionDto } from "./dto/create-subscription.dto";
import { UpdateSubscriptionDto } from "./dto/update-subscription.dto";
import { Prisma } from "@prisma/client";
const Decimal = Prisma.Decimal;
type Decimal = Prisma.Decimal;

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  constructor(private masterPrisma: MasterPrismaService) { }

  async create(createSubscriptionDto: CreateSubscriptionDto) {
    // Verify tenant exists
    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id: createSubscriptionDto.tenantId },
    });

    if (!tenant) {
      throw new NotFoundException("Tenant not found");
    }

    try {
      const subscription = await this.masterPrisma.subscription.create({
        data: {
          tenantId: createSubscriptionDto.tenantId,
          type: createSubscriptionDto.type,
          startDate: new Date(createSubscriptionDto.startDate),
          endDate: createSubscriptionDto.endDate
            ? new Date(createSubscriptionDto.endDate)
            : null,
          amount: new Decimal(createSubscriptionDto.amount),
          currency: createSubscriptionDto.currency || "USD",
          status: "ACTIVE",
          notes: createSubscriptionDto.notes,
        },
        include: {
          tenant: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          payments: {
            orderBy: { paymentDate: "desc" },
            take: 5,
          },
        },
      });

      this.logger.log(
        `Subscription created: ${subscription.id} for tenant ${tenant.name}`,
      );
      return subscription;
    } catch (error) {
      this.logger.error(`Failed to create subscription: ${error.message}`);
      throw new BadRequestException("Failed to create subscription");
    }
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    tenantId?: string;
    status?: string;
  }) {
    const { page, limit, tenantId, status } = params;

    const shouldPaginate = page !== undefined || limit !== undefined;
    const finalPage = shouldPaginate ? (page ?? 1) : undefined;
    const finalLimit = shouldPaginate ? (limit ?? 100) : undefined;
    const skip =
      finalLimit !== undefined && finalPage !== undefined
        ? (finalPage - 1) * finalLimit
        : undefined;

    const where: any = {};

    if (tenantId) {
      where.tenantId = tenantId;
    }

    if (status) {
      where.status = status;
    }

    const [subscriptions, total] = await Promise.all([
      this.masterPrisma.subscription.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: skip ?? undefined,
        take: finalLimit ?? undefined,
        include: {
          tenant: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          payments: {
            orderBy: { paymentDate: "desc" },
            take: 5,
          },
          _count: {
            select: {
              payments: true,
            },
          },
        },
      }),
      this.masterPrisma.subscription.count({ where }),
    ]);

    return {
      data: subscriptions,
      meta: {
        page: finalPage,
        limit: finalLimit,
        total,
        totalPages: finalLimit ? Math.ceil(total / finalLimit) : 1,
      },
    };
  }

  async findOne(id: string) {
    const subscription = await this.masterPrisma.subscription.findUnique({
      where: { id },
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
        payments: {
          orderBy: { paymentDate: "desc" },
        },
      },
    });

    if (!subscription) {
      throw new NotFoundException("Subscription not found");
    }

    return subscription;
  }

  async update(id: string, updateSubscriptionDto: UpdateSubscriptionDto) {
    await this.findOne(id); // Verify subscription exists

    const updateData: any = {};

    if (updateSubscriptionDto.type !== undefined)
      updateData.type = updateSubscriptionDto.type;
    if (updateSubscriptionDto.startDate !== undefined) {
      updateData.startDate = new Date(updateSubscriptionDto.startDate);
    }
    if (updateSubscriptionDto.endDate !== undefined) {
      updateData.endDate = updateSubscriptionDto.endDate
        ? new Date(updateSubscriptionDto.endDate)
        : null;
    }
    if (updateSubscriptionDto.amount !== undefined) {
      updateData.amount = new Decimal(updateSubscriptionDto.amount);
    }
    if (updateSubscriptionDto.currency !== undefined)
      updateData.currency = updateSubscriptionDto.currency;
    if (updateSubscriptionDto.status !== undefined)
      updateData.status = updateSubscriptionDto.status;
    if (updateSubscriptionDto.notes !== undefined)
      updateData.notes = updateSubscriptionDto.notes;

    return this.masterPrisma.subscription.update({
      where: { id },
      data: updateData,
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id); // Verify subscription exists

    // Check if there are payments
    const paymentsCount = await this.masterPrisma.payment.count({
      where: { subscriptionId: id },
    });

    if (paymentsCount > 0) {
      throw new BadRequestException(
        "Cannot delete subscription with existing payments",
      );
    }

    return this.masterPrisma.subscription.delete({
      where: { id },
    });
  }

  async cancel(id: string) {
    const subscription = await this.findOne(id);

    return this.masterPrisma.subscription.update({
      where: { id },
      data: {
        status: "CANCELLED",
      },
    });
  }
}
