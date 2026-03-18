import { Injectable } from "@nestjs/common";

@Injectable()
export class LeaveBalancesRepository {
  async upsert(tenantClient: any, tenantId: string, employeeId: string, leaveTypeId: string, year: number, data: any) {
    return tenantClient.leaveBalance.upsert({
      where: {
        employeeId_leaveTypeId_year: { employeeId, leaveTypeId, year },
      },
      create: {
        tenantId,
        employeeId,
        leaveTypeId,
        year,
        ...data,
      },
      update: data,
    });
  }

  async findOne(tenantClient: any, tenantId: string, employeeId: string, leaveTypeId: string, year: number) {
    return tenantClient.leaveBalance.findFirst({
      where: { tenantId, employeeId, leaveTypeId, year },
      include: { leaveType: true },
    });
  }

  async listForEmployee(tenantClient: any, tenantId: string, employeeId: string, year: number) {
    return tenantClient.leaveBalance.findMany({
      where: { tenantId, employeeId, year },
      include: { leaveType: true },
      orderBy: { leaveTypeId: "asc" },
    });
  }

  async update(tenantClient: any, id: string, data: any) {
    return tenantClient.leaveBalance.update({ where: { id }, data });
  }
}

