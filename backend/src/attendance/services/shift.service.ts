import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { CreateShiftDto, UpdateShiftDto } from "../dto/shift.dto";
import { ShiftsRepository } from "../repositories/shifts.repository";
import { parseHHmmToDate } from "../utils/time.util";

@Injectable()
export class ShiftService {
  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly repository: ShiftsRepository,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  private normalizeTimes(startTime: string, endTime: string): { start: Date; end: Date } {
    // Store shift start/end anchored to an arbitrary date; business logic uses time-of-day.
    const base = new Date("2000-01-01T00:00:00.000Z");
    const start = parseHHmmToDate(base, startTime);
    let end = parseHHmmToDate(base, endTime);
    if (end.getTime() <= start.getTime()) {
      // crosses midnight
      end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
    }
    return { start, end };
  }

  async createShift(tenantId: string, dto: CreateShiftDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const { start, end } = this.normalizeTimes(dto.startTime, dto.endTime);

    const grace = dto.gracePeriodMinutes ?? 0;
    const brk = dto.breakMinutes ?? 0;
    if (grace < 0 || brk < 0) throw new BadRequestException("Invalid minutes value");

    return this.repository.create(prisma, {
      tenantId,
      name: dto.name,
      startTime: start,
      endTime: end,
      gracePeriodMinutes: grace,
      breakMinutes: brk,
      isNightShift: dto.isNightShift ?? false,
      createdById: userId,
    });
  }

  async updateShift(tenantId: string, id: string, dto: UpdateShiftDto) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await this.repository.findById(prisma, id);
    if (!existing || existing.tenantId !== tenantId) {
      throw new NotFoundException("Shift not found");
    }

    const data: any = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.gracePeriodMinutes !== undefined) data.gracePeriodMinutes = dto.gracePeriodMinutes;
    if (dto.breakMinutes !== undefined) data.breakMinutes = dto.breakMinutes;
    if (dto.isNightShift !== undefined) data.isNightShift = dto.isNightShift;

    if (dto.startTime !== undefined || dto.endTime !== undefined) {
      const startStr = dto.startTime ?? "00:00";
      const endStr = dto.endTime ?? "00:00";
      const { start, end } = this.normalizeTimes(startStr, endStr);
      if (dto.startTime !== undefined) data.startTime = start;
      if (dto.endTime !== undefined) data.endTime = end;
    }

    return this.repository.update(prisma, id, data);
  }

  async listShifts(tenantId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return this.repository.findAll(prisma, tenantId);
  }

  async deleteShift(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await this.repository.findById(prisma, id);
    if (!existing || existing.tenantId !== tenantId) {
      throw new NotFoundException("Shift not found");
    }
    return this.repository.delete(prisma, id);
  }
}

