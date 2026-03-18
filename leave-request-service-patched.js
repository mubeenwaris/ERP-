"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 2 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 2 ? d(r) : c > 2 ? d(target, key, r) : d(target, key)) || r;
    return c > 2 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LeaveRequestService = void 0;
const common_1 = require("@nestjs/common");
const multi_tenant_prisma_service_1 = require("../../prisma/multi-tenant-prisma.service");
const leave_request_dto_1 = require("../dto/leave-request.dto");
const leave_requests_repository_1 = require("../repositories/leave-requests.repository");
const leave_approvals_repository_1 = require("../repositories/leave-approvals.repository");
const leave_balances_repository_1 = require("../repositories/leave-balances.repository");
const leave_date_util_1 = require("../utils/leave-date.util");
let LeaveRequestService = class LeaveRequestService {
    constructor(prismaService, requestsRepo, approvalsRepo, balancesRepo) {
        this.prismaService = prismaService;
        this.requestsRepo = requestsRepo;
        this.approvalsRepo = approvalsRepo;
        this.balancesRepo = balancesRepo;
    }
    async getTenantClient(tenantId) {
        return (await this.prismaService.getTenantClient(tenantId));
    }
    async apply(tenantId, dto, userId) {
        const prisma = await this.getTenantClient(tenantId);
        const employee = await prisma.employee.findUnique({ where: { id: dto.employeeId } });
        if (!employee)
            throw new common_1.NotFoundException("Employee not found");
        const leaveType = await prisma.leaveType.findUnique({ where: { id: dto.leaveTypeId } });
        if (!leaveType || leaveType.tenantId !== tenantId)
            throw new common_1.NotFoundException("Leave type not found");
        console.log(`[LEAVE DEBUG] Leave type: ${JSON.stringify(leaveType)}`);
        console.log(`[LEAVE DEBUG] requiresApproval: ${leaveType.requiresApproval}`);
        const start = new Date(dto.startDate);
        const end = new Date(dto.endDate);
        const totalDays = (0, leave_date_util_1.calculateTotalDaysInclusive)(start, end);
        if (totalDays <= 0)
            throw new common_1.BadRequestException("Invalid leave date range");
        const year = start.getFullYear();
        const balance = await this.balancesRepo.findOne(prisma, tenantId, dto.employeeId, dto.leaveTypeId, year);
        if (!balance)
            throw new common_1.BadRequestException("Leave balance not initialized for this year");
        if (balance.remainingDays < totalDays)
            throw new common_1.BadRequestException("Insufficient leave balance");
        const request = await this.requestsRepo.create(prisma, {
            tenantId,
            employeeId: dto.employeeId,
            leaveTypeId: dto.leaveTypeId,
            startDate: (0, leave_date_util_1.dateOnly)(start),
            endDate: (0, leave_date_util_1.dateOnly)(end),
            totalDays,
            reason: dto.reason ?? null,
            status: leaveType.requiresApproval ? "PENDING" : "APPROVED",
            createdBy: userId,
        });
        console.log(`[LEAVE DEBUG] Request created with status: ${request.status}`);
        const approverIds = (dto.approverIds && dto.approverIds.length > 0 ? dto.approverIds : employee.managerId ? [employee.managerId] : []);
        console.log(`[LEAVE DEBUG] Approver IDs: ${JSON.stringify(approverIds)}`);
        if (leaveType.requiresApproval) {
            if (approverIds.length === 0) {
                throw new common_1.BadRequestException("This leave type requires approval but no approvers are configured. Please set up a manager or specify approvers.");
            }
            const rows = approverIds.map((approverId, idx) => ({
                tenantId,
                leaveRequestId: request.id,
                approverId,
                approvalLevel: idx + 1,
                status: "PENDING",
                remarks: null,
                createdBy: userId,
            }));
            await this.approvalsRepo.createMany(prisma, rows);
            console.log(`[LEAVE DEBUG] Created approval chain for ${rows.length} approvers`);
        }
        if (!leaveType.requiresApproval) {
            console.log(`[LEAVE DEBUG] Auto-approving leave request`);
            await this.finalizeApprovalAndAttendance(prisma, tenantId, request.id, userId);
            return this.requestsRepo.findById(prisma, request.id);
        }
        console.log(`[LEAVE DEBUG] Returning request with status: ${request.status}`);
        return this.requestsRepo.findById(prisma, request.id);
    }
    async update(tenantId, id, dto) {
        const prisma = await this.getTenantClient(tenantId);
        const existing = await this.requestsRepo.findById(prisma, id);
        if (!existing || existing.tenantId !== tenantId)
            throw new common_1.NotFoundException("Leave request not found");
        if (existing.status !== "PENDING")
            throw new common_1.BadRequestException("Only pending requests can be updated");
        return this.requestsRepo.update(prisma, id, { ...(dto.reason !== undefined && { reason: dto.reason }) });
    }
    async cancel(tenantId, id) {
        const prisma = await this.getTenantClient(tenantId);
        const existing = await this.requestsRepo.findById(prisma, id);
        if (!existing || existing.tenantId !== tenantId)
            throw new common_1.NotFoundException("Leave request not found");
        if (existing.status !== "PENDING")
            throw new common_1.BadRequestException("Only pending requests can be cancelled");
        return this.requestsRepo.update(prisma, id, { status: "CANCELLED" });
    }
    async list(tenantId, query) {
        const prisma = await this.getTenantClient(tenantId);
        const where = {};
        if (query.employeeId)
            where.employeeId = query.employeeId;
        if (query.status)
            where.status = query.status;
        return this.requestsRepo.list(prisma, tenantId, where);
    }
    async finalizeApprovalAndAttendance(tenantClient, tenantId, requestId, userId) {
        const request = await this.requestsRepo.findById(tenantClient, requestId);
        if (!request)
            throw new common_1.NotFoundException("Leave request not found");
        if (request.status === "APPROVED")
            return request;
        const year = new Date(request.startDate).getFullYear();
        const balance = await this.balancesRepo.findOne(tenantClient, tenantId, request.employeeId, request.leaveTypeId, year);
        if (!balance)
            throw new common_1.BadRequestException("Leave balance not initialized");
        if (balance.remainingDays < request.totalDays)
            throw new common_1.BadRequestException("Insufficient leave balance");
        await tenantClient.$transaction(async (tx) => {
            await tx.leaveRequest.update({ where: { id: requestId }, data: { status: "APPROVED" } });
            await tx.leaveBalance.update({
                where: { id: balance.id },
                data: {
                    usedDays: balance.usedDays + request.totalDays,
                    remainingDays: Math.max(0, balance.remainingDays - request.totalDays),
                },
            });
            const days = (0, leave_date_util_1.enumerateDatesInclusive)(new Date(request.startDate), new Date(request.endDate));
            for (const d of days) {
                const dateStart = (0, leave_date_util_1.startOfDay)(d);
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
                }
                else {
                    await tx.attendanceLog.create({
                        data: {
                            tenantId,
                            employeeId: request.employeeId,
                            checkInTime: dateStart,
                            checkOutTime: null,
                            source: "API",
                            status: "LEAVE",
                            createdBy: userId,
                        },
                    });
                }
            }
        });
        return this.requestsRepo.findById(tenantClient, requestId);
    }
};
LeaveRequestService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [multi_tenant_prisma_service_1.MultiTenantPrismaService,
        leave_requests_repository_1.LeaveRequestsRepository,
        leave_approvals_repository_1.LeaveApprovalsRepository,
        leave_balances_repository_1.LeaveBalancesRepository])
], LeaveRequestService);
exports.LeaveRequestService = LeaveRequestService;
