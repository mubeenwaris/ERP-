import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

@Injectable()
export class AuditService {
  private getPrisma(tenantClient?: PrismaClient | Prisma.TransactionClient): PrismaClient | Prisma.TransactionClient {
    if (!tenantClient) {
      throw new BadRequestException('Tenant context is required for audit operations');
    }

    return tenantClient;
  }

  async findAll(
    tenantClient: PrismaClient | Prisma.TransactionClient,
    userId?: string,
    entityName?: string,
    action?: string,
    limit: number = 100,
    offset: number = 0,
  ) {
    const prisma = this.getPrisma(tenantClient);

    const where: any = {};
    
    if (userId) {
      where.userId = userId;
    }
    
    if (entityName) {
      where.entityName = entityName;
    }
    
    if (action) {
      where.action = action;
    }

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: { timestamp: 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      total,
      limit,
      offset,
    };
  }

  async findOne(tenantClient: PrismaClient | Prisma.TransactionClient, id: string) {
    const prisma = this.getPrisma(tenantClient);

    return prisma.auditLog.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async log(
    tenantClient: PrismaClient | Prisma.TransactionClient,
    userId: string,
    entityName: string,
    entityId: string,
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'UPDATE_PAYMENT' | 'MARK_RECEIVED' | 'CREATE_RETURN' | 'BULK_ADJUST' | 'BULK_TRANSFER' | 'APPROVE' | 'PAY',
    oldValue?: any,
    newValue?: any,
  ) {
    const prisma = this.getPrisma(tenantClient);

    return prisma.auditLog.create({
      data: {
        userId,
        entityName,
        entityId,
        action,
        oldValue: oldValue ? JSON.parse(JSON.stringify(oldValue)) : null,
        newValue: newValue ? JSON.parse(JSON.stringify(newValue)) : null,
      },
    });
  }

  async getAuditSummary(tenantClient: PrismaClient | Prisma.TransactionClient) {
    const prisma = this.getPrisma(tenantClient);

    const [totalLogs, recentLogs, actionCounts] = await Promise.all([
      prisma.auditLog.count(),
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { timestamp: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.auditLog.groupBy({
        by: ['action'],
        _count: {
          action: true,
        },
      }),
    ]);

    return {
      totalLogs,
      recentLogs,
      actionCounts: actionCounts.reduce((acc, item) => {
        acc[item.action] = item._count.action;
        return acc;
      }, {} as Record<string, number>),
    };
  }
}
