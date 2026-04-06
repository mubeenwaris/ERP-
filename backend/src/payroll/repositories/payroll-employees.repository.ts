import { Injectable } from "@nestjs/common";

@Injectable()
export class PayrollEmployeesRepository {
  private async withRelations(prisma: any, row: any) {
    const employee = await prisma.employee.findUnique({
      where: { id: row.employeeId },
      include: { department: true },
    });
    return { ...row, employee };
  }

  async createMany(prisma: any, rows: any[]) {
    if (!rows.length) return;
    await prisma.payrollEmployee.createMany({ data: rows });
  }

  async findByRun(prisma: any, payrollRunId: string) {
    const rows = await prisma.payrollEmployee.findMany({
      where: { payrollRunId },
      orderBy: { createdAt: "asc" },
    });
    if (!rows.length) return [];
    return Promise.all(rows.map((row: any) => this.withRelations(prisma, row)));
  }

  async updateStatusByRun(prisma: any, payrollRunId: string, status: string) {
    await prisma.payrollEmployee.updateMany({
      where: { payrollRunId },
      data: { status },
    });
  }
}

