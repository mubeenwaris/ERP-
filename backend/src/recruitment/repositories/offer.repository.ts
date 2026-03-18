import { Injectable } from "@nestjs/common";

@Injectable()
export class OfferRepository {
  async create(prisma: any, data: any) {
    return prisma.offer.create({
      data,
      include: {
        application: {
          include: {
            candidate: true,
            requisition: {
              include: {
                department: true,
                position: true,
              },
            },
          },
        },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async findById(prisma: any, id: string) {
    return prisma.offer.findUnique({
      where: { id },
      include: {
        application: {
          include: {
            candidate: true,
            requisition: {
              include: {
                department: true,
                position: true,
              },
            },
          },
        },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async list(prisma: any, tenantId: string, filters: any = {}) {
    const { page = 1, limit = 20, applicationId, status } = filters;
    const where: any = { tenantId };

    if (applicationId) where.applicationId = applicationId;
    if (status) where.status = status;

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.offer.findMany({
        where,
        include: {
          application: {
            include: {
              candidate: true,
              requisition: {
                include: {
                  department: true,
                  position: true,
                },
              },
            },
          },
          creator: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.offer.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async update(prisma: any, id: string, data: any) {
    return prisma.offer.update({
      where: { id },
      data,
      include: {
        application: {
          include: {
            candidate: true,
            requisition: {
              include: {
                department: true,
                position: true,
              },
            },
          },
        },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async delete(prisma: any, id: string) {
    return prisma.offer.delete({
      where: { id },
    });
  }

  async findByApplication(prisma: any, applicationId: string) {
    return prisma.offer.findFirst({
      where: { applicationId },
      include: {
        application: {
          include: {
            candidate: true,
            requisition: {
              include: {
                department: true,
                position: true,
              },
            },
          },
        },
      },
    });
  }

  async findAcceptedOffers(prisma: any, tenantId: string) {
    return prisma.offer.findMany({
      where: { 
        tenantId, 
        status: 'ACCEPTED',
        application: {
          stage: 'OFFERED'
        }
      },
      include: {
        application: {
          include: {
            candidate: true,
            requisition: {
              include: {
                department: true,
                position: true,
              },
            },
          },
        },
      },
    });
  }
}
