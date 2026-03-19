import { Injectable } from "@nestjs/common";

@Injectable()
export class PayslipsRepository {
  async createMany(prisma: any, rows: any[]) {
    if (!rows.length) return;
    await prisma.payslip.createMany({ data: rows });
  }

  async list(prisma: any, tenantId: string, filters: { employeeId?: string; year?: number; month?: number }) {
    const where: any = { tenantId };
    if (filters.employeeId) where.employeeId = filters.employeeId;
    if (filters.year) where.year = filters.year;
    if (filters.month) where.month = filters.month;
    return prisma.payslip.findMany({
      where,
      orderBy: [{ year: "desc" }, { month: "desc" }],
    });
  }

  async listForEmployee(prisma: any, tenantId: string, employeeId: string) {
    return this.list(prisma, tenantId, { employeeId });
  }
}

