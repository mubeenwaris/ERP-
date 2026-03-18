import { Injectable } from "@nestjs/common";

@Injectable()
export class LeaveApprovalsRepository {
  async createMany(tenantClient: any, rows: any[]) {
    if (rows.length === 0) return { count: 0 };
    return tenantClient.leaveApproval.createMany({ data: rows });
  }

  async update(tenantClient: any, id: string, data: any) {
    return tenantClient.leaveApproval.update({
      where: { id },
      data,
      include: {
        leaveRequest: { include: { leaveType: true, employee: true, approvals: true } },
        approver: true,
      },
    });
  }

  async findById(tenantClient: any, id: string) {
    return tenantClient.leaveApproval.findUnique({
      where: { id },
      include: {
        leaveRequest: { include: { leaveType: true, employee: true, approvals: true } },
        approver: true,
      },
    });
  }

  async listPendingForApprover(tenantClient: any, tenantId: string, approverId: string) {
    return tenantClient.leaveApproval.findMany({
      where: { tenantId, approverId, status: "PENDING" },
      orderBy: [{ createdAt: "asc" }],
      include: {
        leaveRequest: {
          include: { leaveType: true, employee: { include: { department: true } }, approvals: true },
        },
      },
    });
  }

  async listForRequest(tenantClient: any, leaveRequestId: string) {
    return tenantClient.leaveApproval.findMany({
      where: { leaveRequestId },
      orderBy: { approvalLevel: "asc" },
    });
  }
}

