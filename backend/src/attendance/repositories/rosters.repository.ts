import { Injectable } from "@nestjs/common";

@Injectable()
export class RostersRepository {
  async upsertByEmployeeDate(
    tenantClient: any,
    tenantId: string,
    employeeId: string,
    date: Date,
    data: any,
  ) {
    return tenantClient.roster.upsert({
      where: {
        employeeId_date: {
          employeeId,
          date,
        },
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
    return tenantClient.roster.update({ where: { id }, data });
  }

  async findByEmployeeDate(
    tenantClient: any,
    tenantId: string,
    employeeId: string,
    date: Date,
  ) {
    return tenantClient.roster.findFirst({
      where: { tenantId, employeeId, date },
      include: { shift: true },
    });
  }

  async findInDateRange(tenantClient: any, tenantId: string, from: Date, to: Date) {
    return tenantClient.roster.findMany({
      where: {
        tenantId,
        date: { gte: from, lte: to },
      },
      orderBy: [{ date: "asc" }, { employeeId: "asc" }],
      include: {
        shift: true,
        employee: { include: { department: true } },
      },
    });
  }
}

