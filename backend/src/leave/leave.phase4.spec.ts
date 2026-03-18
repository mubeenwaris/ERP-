import { LeaveRequestService } from "./services/leave-request.service";
import { LeaveApprovalService } from "./services/leave-approval.service";
import { LeaveRequestsRepository } from "./repositories/leave-requests.repository";
import { LeaveApprovalsRepository } from "./repositories/leave-approvals.repository";
import { LeaveBalancesRepository } from "./repositories/leave-balances.repository";

describe("HR Leave Phase 4 - Core flows", () => {
  let requestService: LeaveRequestService;
  let approvalService: LeaveApprovalService;

  let prismaClient: any;
  let multiTenantPrismaService: { getTenantClient: jest.Mock };

  const tenantId = "test-tenant";
  const userId = "test-user";

  beforeEach(() => {
    prismaClient = {
      employee: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      leaveType: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      leaveBalance: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        upsert: jest.fn(),
        update: jest.fn(),
      },
      leaveRequest: {
        create: jest.fn(),
        update: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      leaveApproval: {
        createMany: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
      attendanceLog: {
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn(async (cb: any) => cb(prismaClient)),
    };

    multiTenantPrismaService = {
      getTenantClient: jest.fn().mockResolvedValue(prismaClient),
    };

    requestService = new LeaveRequestService(
      multiTenantPrismaService as any,
      new LeaveRequestsRepository(),
      new LeaveApprovalsRepository(),
      new LeaveBalancesRepository(),
    );

    approvalService = new LeaveApprovalService(
      multiTenantPrismaService as any,
      new LeaveApprovalsRepository(),
      new LeaveRequestsRepository(),
      requestService,
    );
  });

  it("should create leave request and approval records", async () => {
    prismaClient.employee.findUnique.mockResolvedValue({ id: "emp-1", managerId: "mgr-1" });
    prismaClient.leaveType.findUnique.mockResolvedValue({ id: "lt-1", tenantId, requiresApproval: true });
    prismaClient.leaveBalance.findFirst.mockResolvedValue({
      id: "bal-1",
      remainingDays: 10,
      usedDays: 0,
    });
    prismaClient.leaveRequest.create.mockImplementation(async (args: any) => ({
      id: "req-1",
      ...args.data,
      approvals: [],
      leaveType: { id: "lt-1" },
    }));
    prismaClient.leaveRequest.findUnique.mockResolvedValue({
      id: "req-1",
      tenantId,
      employeeId: "emp-1",
      leaveTypeId: "lt-1",
      startDate: new Date("2026-03-10"),
      endDate: new Date("2026-03-10"),
      totalDays: 1,
      status: "PENDING",
      approvals: [{ id: "appr-1", status: "PENDING" }],
      leaveType: { id: "lt-1", requiresApproval: true },
      employee: { id: "emp-1" },
    });

    const res = await requestService.apply(
      tenantId,
      { employeeId: "emp-1", leaveTypeId: "lt-1", startDate: "2026-03-10", endDate: "2026-03-10" },
      userId,
    );

    expect(prismaClient.leaveRequest.create).toHaveBeenCalled();
    expect(prismaClient.leaveApproval.createMany).toHaveBeenCalled();
    expect(res.id).toBe("req-1");
  });

  it("should deduct balance and mark attendance as LEAVE on final approval", async () => {
    prismaClient.leaveApproval.findUnique.mockResolvedValue({
      id: "appr-1",
      tenantId,
      status: "PENDING",
      leaveRequestId: "req-1",
    });
    prismaClient.leaveApproval.update.mockResolvedValue({
      id: "appr-1",
      tenantId,
      status: "APPROVED",
      leaveRequestId: "req-1",
    });
    prismaClient.leaveRequest.findUnique.mockResolvedValue({
      id: "req-1",
      tenantId,
      status: "PENDING",
      employeeId: "emp-1",
      leaveTypeId: "lt-1",
      totalDays: 1,
      startDate: new Date("2026-03-10"),
      endDate: new Date("2026-03-10"),
      approvals: [{ id: "appr-1", status: "APPROVED" }],
    });
    prismaClient.leaveBalance.findFirst.mockResolvedValue({
      id: "bal-1",
      remainingDays: 5,
      usedDays: 0,
    });
    prismaClient.attendanceLog.findFirst.mockResolvedValue(null);

    await approvalService.approve(tenantId, "appr-1", {}, userId);

    expect(prismaClient.leaveBalance.update).toHaveBeenCalled();
    expect(prismaClient.attendanceLog.create).toHaveBeenCalled();
  });

  it("should reject request and not deduct balance", async () => {
    prismaClient.leaveApproval.findUnique.mockResolvedValue({
      id: "appr-2",
      tenantId,
      status: "PENDING",
      leaveRequestId: "req-2",
    });
    prismaClient.leaveApproval.update.mockResolvedValue({
      id: "appr-2",
      tenantId,
      status: "REJECTED",
      leaveRequestId: "req-2",
    });
    prismaClient.leaveRequest.update.mockResolvedValue({ id: "req-2", status: "REJECTED" });
    prismaClient.leaveRequest.findUnique.mockResolvedValue({ id: "req-2", status: "REJECTED", approvals: [] });

    await approvalService.reject(tenantId, "appr-2", { remarks: "Not allowed" });

    expect(prismaClient.leaveBalance.update).not.toHaveBeenCalled();
    expect(prismaClient.leaveRequest.update).toHaveBeenCalled();
  });
});

