import { AttendanceService } from "./services/attendance.service";
import { AttendanceLogsRepository } from "./repositories/attendance-logs.repository";
import { RostersRepository } from "./repositories/rosters.repository";
import { OvertimesRepository } from "./repositories/overtimes.repository";

describe("HR Attendance Phase 3 - Core flows", () => {
  let service: AttendanceService;
  let prismaClient: any;
  let multiTenantPrismaService: { getTenantClient: jest.Mock };

  const tenantId = "test-tenant";
  const userId = "test-user";

  beforeEach(() => {
    prismaClient = {
      attendanceLog: {
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      roster: {
        findFirst: jest.fn(),
      },
      overtime: {
        upsert: jest.fn(),
      },
    };

    multiTenantPrismaService = {
      getTenantClient: jest.fn().mockResolvedValue(prismaClient),
    };

    service = new AttendanceService(
      multiTenantPrismaService as any,
      new AttendanceLogsRepository(),
      new RostersRepository(),
      new OvertimesRepository(),
    );
  });

  it("should check-in and mark late when beyond grace period", async () => {
    const shift = {
      startTime: new Date("2000-01-01T09:00:00.000Z"),
      endTime: new Date("2000-01-01T17:00:00.000Z"),
      gracePeriodMinutes: 10,
    };
    prismaClient.roster.findFirst.mockResolvedValue({ shift });
    prismaClient.attendanceLog.findFirst.mockResolvedValue(null);
    prismaClient.attendanceLog.create.mockImplementation(async (args: any) => ({
      id: "log-1",
      ...args.data,
    }));

    const checkInTime = new Date("2026-03-10T09:25:00.000Z").toISOString();
    const result = await service.checkIn(
      tenantId,
      { employeeId: "emp-1", checkInTime, source: "MANUAL" },
      userId,
    );

    expect(multiTenantPrismaService.getTenantClient).toHaveBeenCalledWith(tenantId);
    expect(prismaClient.attendanceLog.create).toHaveBeenCalled();
    expect(result.status).toBe("LATE");
  });

  it("should check-out and create overtime when after shift end", async () => {
    const shift = {
      startTime: new Date("2000-01-01T09:00:00.000Z"),
      endTime: new Date("2000-01-01T17:00:00.000Z"),
      gracePeriodMinutes: 0,
    };
    prismaClient.roster.findFirst.mockResolvedValue({ shift });
    prismaClient.attendanceLog.findFirst.mockResolvedValue({
      id: "log-1",
      tenantId,
      employeeId: "emp-1",
      checkInTime: new Date("2026-03-10T09:00:00.000Z"),
      checkOutTime: null,
      source: "MANUAL",
      status: "PRESENT",
    });
    prismaClient.attendanceLog.update.mockImplementation(async (args: any) => ({
      id: "log-1",
      ...args.data,
    }));
    prismaClient.overtime.upsert.mockResolvedValue({ id: "ot-1" });

    const checkOutTime = new Date("2026-03-10T18:10:00.000Z").toISOString();
    const result: any = await service.checkOut(tenantId, { employeeId: "emp-1", checkOutTime }, userId);

    expect(prismaClient.attendanceLog.update).toHaveBeenCalled();
    expect(prismaClient.overtime.upsert).toHaveBeenCalled();
    expect(result.overtimeMinutes).toBeGreaterThan(0);
  });
});

