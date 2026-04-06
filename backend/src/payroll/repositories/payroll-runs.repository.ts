import { Injectable } from "@nestjs/common";

@Injectable()
export class PayrollRunsRepository {
  private async withRelations(prisma: any, run: any) {
    if (!run) return null;

    const [employees, department] = await Promise.all([
      prisma.payrollEmployee.findMany({
        where: { payrollRunId: run.id },
        orderBy: { createdAt: "asc" },
      }),
      run.departmentId ? prisma.department.findUnique({ where: { id: run.departmentId } }) : Promise.resolve(null),
    ]);

    return { ...run, employees, department };
  }

  async create(prisma: any, data: any) {
    return prisma.payrollRun.create({ data });
  }

  async findById(prisma: any, id: string) {
    const run = await prisma.payrollRun.findUnique({ where: { id } });
    return this.withRelations(prisma, run);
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

