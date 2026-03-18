import { Injectable } from "@nestjs/common";

@Injectable()
export class AttendanceLogsRepository {
  async findByEmployeeAndDay(
    tenantClient: any,
    tenantId: string,
    employeeId: string,
    from: Date,
    to: Date,
  ) {
    return tenantClient.attendanceLog.findFirst({
      where: {
        tenantId,
        employeeId,
        OR: [
          { checkInTime: { gte: from, lte: to } },
          { checkOutTime: { gte: from, lte: to } },
        ],
      },
    });
  }

  async create(tenantClient: any, data: any) {
    return tenantClient.attendanceLog.create({ data });
  }

  async update(tenantClient: any, id: string, data: any) {
    return tenantClient.attendanceLog.update({ where: { id }, data });
  }

  async listByDateRange(
    tenantClient: any,
    tenantId: string,
    from: Date,
    to: Date,
    whereExtra: any = {},
  ) {
    return tenantClient.attendanceLog.findMany({
      where: {
        tenantId,
        OR: [
          { checkInTime: { gte: from, lte: to } },
          { checkOutTime: { gte: from, lte: to } },
        ],
        ...whereExtra,
      },
      orderBy: [{ checkInTime: "asc" }, { createdAt: "asc" }],
      include: { employee: { include: { department: true } } },
    });
  }
}

