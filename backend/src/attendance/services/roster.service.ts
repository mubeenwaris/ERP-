import { BadRequestException, Injectable } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { CreateRosterDto, GenerateRosterDto, UpdateRosterDto } from "../dto/roster.dto";
import { RostersRepository } from "../repositories/rosters.repository";

@Injectable()
export class RosterService {
  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly repository: RostersRepository,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async assignShift(tenantId: string, dto: CreateRosterDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const date = new Date(dto.date);
    return this.repository.upsertByEmployeeDate(prisma, tenantId, dto.employeeId, date, {
      shiftId: dto.shiftId,
      createdById: userId,
    });
  }

  async generateRoster(tenantId: string, dto: GenerateRosterDto, userId: string) {
    if (!Array.isArray(dto.assignments) || dto.assignments.length === 0) {
      throw new BadRequestException("assignments is required");
    }
    const prisma = await this.getTenantClient(tenantId);
    const created: any[] = [];
    for (const a of dto.assignments) {
      const date = new Date(a.date);
      const row = await this.repository.upsertByEmployeeDate(prisma, tenantId, a.employeeId, date, {
        shiftId: a.shiftId,
        createdById: userId,
      });
      created.push(row);
    }
    return { count: created.length, data: created };
  }

  async updateRoster(tenantId: string, id: string, dto: UpdateRosterDto) {
    const prisma = await this.getTenantClient(tenantId);
    const data: any = {};
    if (dto.employeeId !== undefined) data.employeeId = dto.employeeId;
    if (dto.shiftId !== undefined) data.shiftId = dto.shiftId;
    if (dto.date !== undefined) data.date = new Date(dto.date);
    return this.repository.update(prisma, id, data);
  }

  async listRosters(tenantId: string, startDate: string, endDate: string) {
    const prisma = await this.getTenantClient(tenantId);
    const from = new Date(startDate);
    const to = new Date(endDate);
    return this.repository.findInDateRange(prisma, tenantId, from, to);
  }
}

