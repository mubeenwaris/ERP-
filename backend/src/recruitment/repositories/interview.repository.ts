import { Injectable } from "@nestjs/common";

@Injectable()
export class InterviewRepository {
  async create(prisma: any, data: any) {
    return prisma.interview.create({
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
        interviewer: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async findById(prisma: any, id: string) {
    return prisma.interview.findUnique({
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
        interviewer: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async list(prisma: any, tenantId: string, filters: any = {}) {
    const { page = 1, limit = 20, applicationId, interviewerId, dateFrom, dateTo } = filters;
    const where: any = { tenantId };

    if (applicationId) where.applicationId = applicationId;
    if (interviewerId) where.interviewerId = interviewerId;
    if (dateFrom || dateTo) {
      where.interviewDate = {};
      if (dateFrom) where.interviewDate.gte = dateFrom;
      if (dateTo) where.interviewDate.lte = dateTo;
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.interview.findMany({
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
          interviewer: { select: { id: true, name: true, email: true } },
          creator: { select: { id: true, name: true, email: true } },
        },
        orderBy: { interviewDate: 'asc' },
        skip,
        take: limit,
      }),
      prisma.interview.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async update(prisma: any, id: string, data: any) {
    return prisma.interview.update({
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
        interviewer: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async delete(prisma: any, id: string) {
    return prisma.interview.delete({
      where: { id },
    });
  }

  async findByInterviewerAndTime(prisma: any, interviewerId: string, interviewDate: Date) {
    const startOfDay = new Date(interviewDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(interviewDate);
    endOfDay.setHours(23, 59, 59, 999);

    return prisma.interview.findFirst({
      where: {
        interviewerId,
        interviewDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });
  }
}
