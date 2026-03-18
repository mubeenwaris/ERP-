import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { ApproveLeaveDto, RejectLeaveDto } from "../dto/leave-approval.dto";
import { LeaveApprovalsRepository } from "../repositories/leave-approvals.repository";
import { LeaveRequestsRepository } from "../repositories/leave-requests.repository";
import { LeaveRequestService } from "./leave-request.service";

@Injectable()
export class LeaveApprovalService {
  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly approvalsRepo: LeaveApprovalsRepository,
    private readonly requestsRepo: LeaveRequestsRepository,
    private readonly leaveRequestService: LeaveRequestService,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async listPendingForApprover(tenantId: string, approverId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return this.approvalsRepo.listPendingForApprover(prisma, tenantId, approverId);
  }

  async approve(tenantId: string, approvalId: string, dto: ApproveLeaveDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const approval = await this.approvalsRepo.findById(prisma, approvalId);
    if (!approval || approval.tenantId !== tenantId) throw new NotFoundException("Approval not found");
    if (approval.status !== "PENDING") throw new BadRequestException("Approval already processed");

    const updated = await this.approvalsRepo.update(prisma, approvalId, {
      status: "APPROVED",
      remarks: dto.remarks ?? null,
    });

    const requestId = updated.leaveRequestId;
    const request = await this.requestsRepo.findById(prisma, requestId);
    if (!request) throw new NotFoundException("Leave request not found");

    // If any rejection exists, request is rejected. If all approved, finalize.
    const approvals = request.approvals || [];
    const anyRejected = approvals.some((a: any) => a.status === "REJECTED");
    const allApproved = approvals.length > 0 && approvals.every((a: any) => a.status === "APPROVED");

    if (anyRejected) {
      await this.requestsRepo.update(prisma, requestId, { status: "REJECTED" });
      return this.requestsRepo.findById(prisma, requestId);
    }

    if (allApproved) {
      return this.leaveRequestService.finalizeApprovalAndAttendance(prisma, tenantId, requestId, userId);
    }

    return this.requestsRepo.findById(prisma, requestId);
  }

  async reject(tenantId: string, approvalId: string, dto: RejectLeaveDto) {
    const prisma = await this.getTenantClient(tenantId);
    const approval = await this.approvalsRepo.findById(prisma, approvalId);
    if (!approval || approval.tenantId !== tenantId) throw new NotFoundException("Approval not found");
    if (approval.status !== "PENDING") throw new BadRequestException("Approval already processed");

    const updated = await this.approvalsRepo.update(prisma, approvalId, {
      status: "REJECTED",
      remarks: dto.remarks,
    });

    // Immediately reject the request
    await this.requestsRepo.update(prisma, updated.leaveRequestId, { status: "REJECTED" });
    return this.requestsRepo.findById(prisma, updated.leaveRequestId);
  }
}

