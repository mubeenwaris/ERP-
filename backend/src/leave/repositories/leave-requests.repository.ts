import { Injectable } from "@nestjs/common";

@Injectable()
export class LeaveRequestsRepository {
  async create(tenantClient: any, data: any) {
    return tenantClient.leaveRequest.create({
      data,
      include: { leaveType: true, approvals: true },
    });
  }

  async update(tenantClient: any, id: string, data: any) {
    return tenantClient.leaveRequest.update({
      where: { id },
      data,
      include: { leaveType: true, approvals: true },
    });
  }

  async findById(tenantClient: any, id: string) {
    return tenantClient.leaveRequest.findUnique({
      where: { id },
      include: {
        leaveType: true,
        approvals: { orderBy: { approvalLevel: "asc" } },
        employee: { include: { department: true } },
      },
    });
  }

  async list(tenantClient: any, tenantId: string, whereExtra: any = {}) {
    return tenantClient.leaveRequest.findMany({
      where: { tenantId, ...whereExtra },
      orderBy: { createdAt: "desc" },
      include: {
        leaveType: true,
        approvals: { orderBy: { approvalLevel: "asc" } },
        employee: { include: { department: true } },
      },
    });
  }
}

