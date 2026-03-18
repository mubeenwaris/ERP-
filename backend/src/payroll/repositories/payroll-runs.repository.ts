import { Injectable } from "@nestjs/common";

@Injectable()
export class PayrollRunsRepository {
  async create(prisma: any, data: any) {
    return prisma.payrollRun.create({ data });
  }

  async findById(prisma: any, id: string) {
    return prisma.payrollRun.findUnique({
      where: { id },
      include: {
        employees: {
          include: {
            employee: {
              include: { department: true },
            },
          },
        },
        department: true,
      },
    });
  }

  async list(prisma: any, tenantId: string, where: any = {}) {
    return prisma.payrollRun.findMany({
      where: { tenantId, ...where },
      orderBy: [{ year: "desc" }, { month: "desc" }],
    });
  }

  async updateStatus(prisma: any, id: string, status: string) {
    return prisma.payrollRun.update({
      where: { id },
      data: { status },
    });
  }

  async delete(prisma: any, id: string) {
    return prisma.payrollRun.delete({
      where: { id },
    });
  }
}

