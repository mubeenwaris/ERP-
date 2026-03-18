import { Injectable } from "@nestjs/common";

@Injectable()
export class JobRequisitionRepository {
  async create(prisma: any, data: any) {
    return prisma.jobRequisition.create({ data });
  }

  async findById(prisma: any, id: string) {
    return prisma.jobRequisition.findUnique({
      where: { id },
      include: {
        department: true,
        position: true,
        creator: { select: { id: true, name: true, email: true } },
        applications: {
          include: {
            candidate: true,
          },
        },
      },
    });
  }

  async list(prisma: any, tenantId: string, filters: any = {}) {
    const { page = 1, limit = 20, search, departmentId, positionId, status, employmentType } = filters;
    const where: any = { tenantId };

    if (departmentId) where.departmentId = departmentId;
    if (positionId) where.positionId = positionId;
    if (status) where.status = status;
    if (employmentType) where.employmentType = employmentType;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.jobRequisition.findMany({
        where,
        include: {
          department: true,
          position: true,
          creator: { select: { id: true, name: true, email: true } },
          _count: { select: { applications: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.jobRequisition.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async update(prisma: any, id: string, data: any) {
    return prisma.jobRequisition.update({
      where: { id },
      data,
      include: {
        department: true,
        position: true,
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async delete(prisma: any, id: string) {
    return prisma.jobRequisition.delete({
      where: { id },
    });
  }
}
