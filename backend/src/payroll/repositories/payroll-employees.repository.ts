import { Injectable } from "@nestjs/common";

@Injectable()
export class PayrollEmployeesRepository {
  async createMany(prisma: any, rows: any[]) {
    if (!rows.length) return;
    await prisma.payrollEmployee.createMany({ data: rows });
  }

  async findByRun(prisma: any, payrollRunId: string) {
    return prisma.payrollEmployee.findMany({
      where: { payrollRunId },
      include: { employee: { include: { department: true } } },
    });
  }

  async updateStatusByRun(prisma: any, payrollRunId: string, status: string) {
    await prisma.payrollEmployee.updateMany({
      where: { payrollRunId },
      data: { status },
    });
  }
}

