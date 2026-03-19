import { Injectable } from "@nestjs/common";

@Injectable()
export class OvertimesRepository {
  async upsertByEmployeeDate(
    tenantClient: any,
    tenantId: string,
    employeeId: string,
    date: Date,
    data: any,
  ) {
    return tenantClient.overtime.upsert({
      where: {
        employeeId_date: { employeeId, date },
      },
      create: {
        tenantId,
        employeeId,
        date,
        ...data,
      },
      update: data,
    });
  }

  async update(tenantClient: any, id: string, data: any) {
    return tenantClient.overtime.update({ where: { id }, data });
  }

  async findById(tenantClient: any, id: string) {
    return tenantClient.overtime.findUnique({ where: { id }, include: { employee: true } });
  }

  async listByDateRange(tenantClient: any, tenantId: string, from: Date, to: Date, whereExtra: any = {}) {
    return tenantClient.overtime.findMany({
      where: {
        tenantId,
        date: { gte: from, lte: to },
        ...whereExtra,
      },
      orderBy: [{ date: "asc" }, { createdAt: "desc" }],
      include: { employee: { include: { department: true } } },
    });
  }
}

