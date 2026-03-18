import { Injectable } from "@nestjs/common";

@Injectable()
export class ApplicationRepository {
  async create(prisma: any, data: any) {
    return prisma.application.create({
      data,
      include: {
        candidate: true,
        requisition: {
          include: {
            department: true,
            position: true,
          },
        },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async findById(prisma: any, id: string) {
    return prisma.application.findUnique({
      where: { id },
      include: {
        candidate: true,
        requisition: {
          include: {
            department: true,
            position: true,
          },
        },
        interviews: {
          include: {
            interviewer: { select: { id: true, name: true, email: true } },
          },
          orderBy: { interviewDate: 'desc' },
        },
        offers: {
          orderBy: { createdAt: 'desc' },
        },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async list(prisma: any, tenantId: string, filters: any = {}) {
    const { page = 1, limit = 20, search, candidateId, requisitionId, stage } = filters;
    const where: any = { tenantId };

    if (candidateId) where.candidateId = candidateId;
    if (requisitionId) where.requisitionId = requisitionId;
    if (stage) where.stage = stage;
    if (search) {
      where.OR = [
        { candidate: { firstName: { contains: search, mode: 'insensitive' } } },
        { candidate: { lastName: { contains: search, mode: 'insensitive' } } },
        { candidate: { email: { contains: search, mode: 'insensitive' } } },
        { requisition: { title: { contains: search, mode: 'insensitive' } } },
        { notes: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.application.findMany({
        where,
        include: {
          candidate: true,
          requisition: {
            include: {
              department: true,
              position: true,
            },
          },
          creator: { select: { id: true, name: true, email: true } },
          _count: { select: { interviews: true, offers: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.application.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async update(prisma: any, id: string, data: any) {
    return prisma.application.update({
      where: { id },
      data,
      include: {
        candidate: true,
        requisition: {
          include: {
            department: true,
            position: true,
          },
        },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async updateStage(prisma: any, id: string, stage: string, notes?: string) {
    return prisma.application.update({
      where: { id },
      data: { stage, notes },
      include: {
        candidate: true,
        requisition: {
          include: {
            department: true,
            position: true,
          },
        },
      },
    });
  }

  async delete(prisma: any, id: string) {
    return prisma.application.delete({
      where: { id },
    });
  }

  async findByCandidateAndRequisition(prisma: any, candidateId: string, requisitionId: string) {
    return prisma.application.findFirst({
      where: { candidateId, requisitionId },
    });
  }
}
