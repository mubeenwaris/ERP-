import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { ApplyLeaveRequestDto, ListLeaveRequestsQueryDto, UpdateLeaveRequestDto } from "../dto/leave-request.dto";
import { LeaveRequestsRepository } from "../repositories/leave-requests.repository";
import { LeaveApprovalsRepository } from "../repositories/leave-approvals.repository";
import { LeaveBalancesRepository } from "../repositories/leave-balances.repository";
import { calculateTotalDaysInclusive, dateOnly, enumerateDatesInclusive, startOfDay } from "../utils/leave-date.util";

@Injectable()
export class LeaveRequestService {
  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly requestsRepo: LeaveRequestsRepository,
    private readonly approvalsRepo: LeaveApprovalsRepository,
    private readonly balancesRepo: LeaveBalancesRepository,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async apply(tenantId: string, dto: ApplyLeaveRequestDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const employee = await prisma.employee.findUnique({ where: { id: dto.employeeId } });
    if (!employee) throw new NotFoundException("Employee not found");

    const leaveType = await prisma.leaveType.findUnique({ where: { id: dto.leaveTypeId } });
    if (!leaveType || leaveType.tenantId !== tenantId) throw new NotFoundException("Leave type not found");

    console.log(`[LEAVE DEBUG] Leave type: ${JSON.stringify(leaveType)}`);
    console.log(`[LEAVE DEBUG] requiresApproval: ${leaveType.requiresApproval}`);

    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    const totalDays = calculateTotalDaysInclusive(start, end);
    if (totalDays <= 0) throw new BadRequestException("Invalid leave date range");

    const year = start.getFullYear();
    const balance = await this.balancesRepo.findOne(prisma, tenantId, dto.employeeId, dto.leaveTypeId, year);
    if (!balance) throw new BadRequestException("Leave balance not initialized for this year");
    if (balance.remainingDays < totalDays) throw new BadRequestException("Insufficient leave balance");

    const status = leaveType.requiresApproval ? "PENDING" : "APPROVED";

    const request = await this.requestsRepo.create(prisma, {
      tenantId,
      employeeId: dto.employeeId,
      leaveTypeId: dto.leaveTypeId,
      startDate: dateOnly(start),
      endDate: dateOnly(end),
      totalDays,
      reason: dto.reason ?? null,
      status,
      createdById: userId,
    });

    console.log(`[LEAVE DEBUG] Request created with status: ${request.status}`);

    // If approval is required, create approval records
    if (leaveType.requiresApproval) {
      await this.createApprovalRecords(prisma, tenantId, request.id, employee.managerId, userId);
    } else {
      // Auto-approve: Update leave balance immediately
      await this.finalizeApprovalAndAttendance(prisma, tenantId, request.id, userId);
    }
    
    return this.requestsRepo.findById(prisma, request.id);
  }

  async update(tenantId: string, id: string, dto: UpdateLeaveRequestDto) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await this.requestsRepo.findById(prisma, id);
    if (!existing || existing.tenantId !== tenantId) throw new NotFoundException("Leave request not found");
    if (existing.status !== "PENDING") throw new BadRequestException("Only pending requests can be updated");
    return this.requestsRepo.update(prisma, id, { ...(dto.reason !== undefined && { reason: dto.reason }) });
  }

  async cancel(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await this.requestsRepo.findById(prisma, id);
    if (!existing || existing.tenantId !== tenantId) throw new NotFoundException("Leave request not found");
    if (existing.status !== "PENDING") throw new BadRequestException("Only pending requests can be cancelled");
    return this.requestsRepo.update(prisma, id, { status: "CANCELLED" });
  }

  async list(tenantId: string, query: ListLeaveRequestsQueryDto) {
    const prisma = await this.getTenantClient(tenantId);
    const where: any = {};
    if (query.employeeId) where.employeeId = query.employeeId;
    if (query.status) where.status = query.status;
    return this.requestsRepo.list(prisma, tenantId, where);
  }

  // Create approval records when leave requires approval
  private async createApprovalRecords(prisma: any, tenantId: string, requestId: string, managerId: string | null, userId: string) {
    if (!managerId) {
      throw new BadRequestException("Cannot create approval records: employee has no assigned manager");
    }

    const approvalData = [{
      tenantId,
      leaveRequestId: requestId,
      approverId: managerId,
      approvalLevel: 1,
      status: "PENDING",
      createdById: userId,
    }];

    return await this.approvalsRepo.createMany(prisma, approvalData);
  }

  // Shared finalization used by approvals service as well.
  async finalizeApprovalAndAttendance(tenantClient: any, tenantId: string, requestId: string, userId: string) {
    const request = await this.requestsRepo.findById(tenantClient, requestId);
    if (!request) throw new NotFoundException("Leave request not found");
    if (request.status === "APPROVED") return request;

    const year = new Date(request.startDate).getFullYear();
    const balance = await this.balancesRepo.findOne(tenantClient, tenantId, request.employeeId, request.leaveTypeId, year);
    if (!balance) throw new BadRequestException("Leave balance not initialized");
    if (balance.remainingDays < request.totalDays) throw new BadRequestException("Insufficient leave balance");

    await tenantClient.$transaction(async (tx: any) => {
      await tx.leaveRequest.update({ where: { id: requestId }, data: { status: "APPROVED" } });
      await tx.leaveBalance.update({
        where: { id: balance.id },
        data: {
          usedDays: balance.usedDays + request.totalDays,
          remainingDays: Math.max(0, balance.remainingDays - request.totalDays),
        },
      });

      // Attendance integration: mark each approved date as LEAVE.
      const days = enumerateDatesInclusive(new Date(request.startDate), new Date(request.endDate));
      for (const d of days) {
        const dateStart = startOfDay(d);
        // We anchor checkInTime to day start so it appears in daily summary.
        const existingLog = await tx.attendanceLog.findFirst({
          where: {
            tenantId,
            employeeId: request.employeeId,
            checkInTime: { gte: dateStart, lte: new Date(dateStart.getTime() + 24 * 60 * 60 * 1000 - 1) },
          },
        });

        if (existingLog) {
          await tx.attendanceLog.update({
            where: { id: existingLog.id },
            data: { status: "LEAVE", source: "API" },
          });
        } else {
          await tx.attendanceLog.create({
            data: {
              tenantId,
              employeeId: request.employeeId,
              checkInTime: dateStart,
              checkOutTime: null,
              source: "API",
              status: "LEAVE",
              createdById: userId,
            },
          });
        }
      }
    });

    return this.requestsRepo.findById(tenantClient, requestId);
  }
}

