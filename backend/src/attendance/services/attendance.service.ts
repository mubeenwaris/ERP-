import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { AttendanceCorrectionDto, CheckInDto, CheckOutDto, ManualAttendanceDto } from "../dto/attendance.dto";
import { DailySummaryQueryDto, MonthlySummaryQueryDto } from "../dto/summary.dto";
import { AttendanceLogsRepository } from "../repositories/attendance-logs.repository";
import { RostersRepository } from "../repositories/rosters.repository";
import { OvertimesRepository } from "../repositories/overtimes.repository";
import { endOfDay, minutesDiff, startOfDay } from "../utils/time.util";

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "HALF_DAY" | "LEAVE";

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly logsRepo: AttendanceLogsRepository,
    private readonly rosterRepo: RostersRepository,
    private readonly overtimeRepo: OvertimesRepository,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  private getDateWindow(dateStr?: string) {
    const base = dateStr ? new Date(dateStr) : new Date();
    const from = startOfDay(base);
    const to = endOfDay(base);
    return { base, from, to };
  }

  private computeStatus(roster: any | null, checkIn: Date | null, checkOut: Date | null): AttendanceStatus {
    if (!checkIn && !checkOut) return "ABSENT";
    if (!roster?.shift || !checkIn) return "PRESENT";

    const shift = roster.shift;
    const grace = shift.gracePeriodMinutes ?? 0;
    const shiftStart = new Date(shift.startTime);
    const allowedLatest = new Date(shiftStart.getTime() + grace * 60000);

    if (checkIn.getTime() > allowedLatest.getTime()) return "LATE";
    return "PRESENT";
  }

  private computeHalfDay(roster: any | null, checkIn: Date | null, checkOut: Date | null): boolean {
    if (!roster?.shift || !checkIn || !checkOut) return false;
    const shift = roster.shift;
    const shiftStart = new Date(shift.startTime);
    const shiftEnd = new Date(shift.endTime);
    const total = minutesDiff(shiftEnd, shiftStart);
    const worked = minutesDiff(checkOut, checkIn);
    // half-day heuristic: worked < 50% of scheduled minutes
    return total > 0 && worked < Math.floor(total / 2);
  }

  private computeOvertimeMinutes(roster: any | null, checkOut: Date | null): number {
    if (!roster?.shift || !checkOut) return 0;
    const shiftEnd = new Date(roster.shift.endTime);
    if (checkOut.getTime() <= shiftEnd.getTime()) return 0;
    return minutesDiff(checkOut, shiftEnd);
  }

  async checkIn(tenantId: string, dto: CheckInDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const { from, to } = this.getDateWindow();
    const checkInTime = dto.checkInTime ? new Date(dto.checkInTime) : new Date();

    const roster = await this.rosterRepo.findByEmployeeDate(prisma, tenantId, dto.employeeId, startOfDay(checkInTime));
    const existing = await this.logsRepo.findByEmployeeAndDay(prisma, tenantId, dto.employeeId, from, to);

    const baseStatus = this.computeStatus(roster, checkInTime, existing?.checkOutTime ?? null);
    const status: AttendanceStatus = this.computeHalfDay(roster, checkInTime, existing?.checkOutTime ?? null)
      ? "HALF_DAY"
      : baseStatus;

    if (existing) {
      return this.logsRepo.update(prisma, existing.id, {
        checkInTime,
        source: dto.source ?? existing.source,
        status,
      });
    }

    return this.logsRepo.create(prisma, {
      tenantId,
      employeeId: dto.employeeId,
      checkInTime,
      source: dto.source ?? "MANUAL",
      status,
      createdById: userId,
    });
  }

  async checkOut(tenantId: string, dto: CheckOutDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const checkOutTime = dto.checkOutTime ? new Date(dto.checkOutTime) : new Date();
    const { from, to } = this.getDateWindow();

    const existing = await this.logsRepo.findByEmployeeAndDay(prisma, tenantId, dto.employeeId, from, to);
    if (!existing) throw new NotFoundException("Attendance log not found for today");
    if (!existing.checkInTime) throw new BadRequestException("Cannot check-out without check-in");

    const roster = await this.rosterRepo.findByEmployeeDate(prisma, tenantId, dto.employeeId, startOfDay(checkOutTime));

    const baseStatus = this.computeStatus(roster, existing.checkInTime, checkOutTime);
    const status: AttendanceStatus = this.computeHalfDay(roster, existing.checkInTime, checkOutTime)
      ? "HALF_DAY"
      : baseStatus;

    const updated = await this.logsRepo.update(prisma, existing.id, {
      checkOutTime,
      status,
    });

    const overtimeMinutes = this.computeOvertimeMinutes(roster, checkOutTime);
    if (overtimeMinutes > 0) {
      await this.overtimeRepo.upsertByEmployeeDate(
        prisma,
        tenantId,
        dto.employeeId,
        startOfDay(checkOutTime),
        {
          overtimeMinutes,
          approvalStatus: "PENDING",
          approvedById: null,
          createdById: userId,
        },
      );
    }

    return { ...updated, overtimeMinutes };
  }

  async manualEntry(tenantId: string, dto: ManualAttendanceDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const date = new Date(dto.date);
    const from = startOfDay(date);
    const to = endOfDay(date);

    const existing = await this.logsRepo.findByEmployeeAndDay(prisma, tenantId, dto.employeeId, from, to);
    const roster = await this.rosterRepo.findByEmployeeDate(prisma, tenantId, dto.employeeId, startOfDay(date));

    const checkInTime = dto.checkInTime ? new Date(dto.checkInTime) : null;
    const checkOutTime = dto.checkOutTime ? new Date(dto.checkOutTime) : null;

    const baseStatus = dto.status ?? this.computeStatus(roster, checkInTime, checkOutTime);
    const status: AttendanceStatus = baseStatus === "PRESENT" && this.computeHalfDay(roster, checkInTime, checkOutTime)
      ? "HALF_DAY"
      : (baseStatus as AttendanceStatus);

    if (existing) {
      return this.logsRepo.update(prisma, existing.id, {
        checkInTime,
        checkOutTime,
        source: dto.source ?? existing.source,
        status,
      });
    }

    return this.logsRepo.create(prisma, {
      tenantId,
      employeeId: dto.employeeId,
      checkInTime,
      checkOutTime,
      source: dto.source ?? "MANUAL",
      status,
      createdById: userId,
    });
  }

  async correct(tenantId: string, attendanceLogId: string, dto: AttendanceCorrectionDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await prisma.attendanceLog.findUnique({ where: { id: attendanceLogId } });
    if (!existing || existing.tenantId !== tenantId) throw new NotFoundException("Attendance log not found");
    return this.manualEntry(tenantId, { ...dto, employeeId: existing.employeeId }, userId);
  }

  async dailySummary(tenantId: string, query: DailySummaryQueryDto) {
    const prisma = await this.getTenantClient(tenantId);
    const { base } = this.getDateWindow(query.date);
    const from = startOfDay(base);
    const to = endOfDay(base);

    const whereExtra: any = {};
    if (query.employeeId) whereExtra.employeeId = query.employeeId;

    const logs = await this.logsRepo.listByDateRange(prisma, tenantId, from, to, whereExtra);
    const filtered = query.departmentId
      ? logs.filter((l: any) => l.employee?.departmentId === query.departmentId)
      : logs;

    return {
      date: from.toISOString().slice(0, 10),
      total: filtered.length,
      data: filtered.map((l: any) => ({
        id: l.id,
        employeeId: l.employeeId,
        employee: {
          id: l.employee?.id,
          employeeCode: l.employee?.employeeCode,
          firstName: l.employee?.firstName,
          lastName: l.employee?.lastName,
          department: l.employee?.department ? { id: l.employee.department.id, name: l.employee.department.name } : null,
        },
        checkInTime: l.checkInTime,
        checkOutTime: l.checkOutTime,
        source: l.source,
        status: l.status,
      })),
    };
  }

  async monthlySummary(tenantId: string, query: MonthlySummaryQueryDto) {
    const prisma = await this.getTenantClient(tenantId);
    const year = query.year ?? new Date().getFullYear();
    const month = query.month ?? new Date().getMonth() + 1;
    if (month < 1 || month > 12) throw new BadRequestException("Invalid month");

    const from = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
    const to = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    const whereExtra: any = {};
    if (query.employeeId) whereExtra.employeeId = query.employeeId;

    const logs = await this.logsRepo.listByDateRange(prisma, tenantId, from, to, whereExtra);
    const filtered = query.departmentId
      ? logs.filter((l: any) => l.employee?.departmentId === query.departmentId)
      : logs;

    const byEmployee: Record<string, any> = {};
    for (const l of filtered) {
      const key = l.employeeId;
      if (!byEmployee[key]) {
        byEmployee[key] = {
          employeeId: key,
          employee: {
            id: l.employee?.id,
            employeeCode: l.employee?.employeeCode,
            firstName: l.employee?.firstName,
            lastName: l.employee?.lastName,
            department: l.employee?.department ? { id: l.employee.department.id, name: l.employee.department.name } : null,
          },
          present: 0,
          absent: 0,
          late: 0,
          halfDay: 0,
          leave: 0,
        };
      }
      switch (l.status) {
        case "ABSENT":
          byEmployee[key].absent += 1;
          break;
        case "LATE":
          byEmployee[key].late += 1;
          byEmployee[key].present += 1;
          break;
        case "HALF_DAY":
          byEmployee[key].halfDay += 1;
          break;
        case "LEAVE":
          byEmployee[key].leave += 1;
          break;
        default:
          byEmployee[key].present += 1;
      }
    }

    return {
      year,
      month,
      totalEmployees: Object.keys(byEmployee).length,
      data: Object.values(byEmployee),
    };
  }
}

