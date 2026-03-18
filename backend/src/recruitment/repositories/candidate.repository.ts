import { Injectable } from "@nestjs/common";

@Injectable()
export class CandidateRepository {
  async create(prisma: any, data: any) {
    return prisma.candidate.create({ data });
  }

  async findById(prisma: any, id: string) {
    return prisma.candidate.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, name: true, email: true } },
        applications: {
          include: {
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

  async findByEmail(prisma: any, tenantId: string, email: string) {
    return prisma.candidate.findFirst({
      where: { tenantId, email },
    });
  }

  async list(prisma: any, tenantId: string, filters: any = {}) {
    const { page = 1, limit = 20, search, source } = filters;
    const where: any = { tenantId };

    if (source) where.source = source;
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.candidate.findMany({
        where,
        include: {
          creator: { select: { id: true, name: true, email: true } },
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.candidate.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async update(prisma: any, id: string, data: any) {
    return prisma.candidate.update({
      where: { id },
      data,
      include: {
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async delete(prisma: any, id: string) {
    return prisma.candidate.delete({
      where: { id },
    });
  }
}
