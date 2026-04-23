import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { ApproveOvertimeDto, CreateOvertimeDto } from "../dto/overtime.dto";
import { OvertimesRepository } from "../repositories/overtimes.repository";

@Injectable()
export class OvertimeService {
  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly repository: OvertimesRepository,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async upsertOvertime(tenantId: string, dto: CreateOvertimeDto, userId: string) {
    if (dto.overtimeMinutes < 0) throw new BadRequestException("Invalid overtime minutes");
    const prisma = await this.getTenantClient(tenantId);
    return this.repository.upsertByEmployeeDate(prisma, tenantId, dto.employeeId, new Date(dto.date), {
      overtimeMinutes: dto.overtimeMinutes,
      approvalStatus: "PENDING",
      approvedById: null,
      createdById: userId,
    });
  }

  async approveOvertime(tenantId: string, overtimeId: string, dto: ApproveOvertimeDto, approverUserId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await this.repository.findById(prisma, overtimeId);
    if (!existing || existing.tenantId !== tenantId) throw new NotFoundException("Overtime not found");

    return this.repository.update(prisma, overtimeId, {
      approvalStatus: dto.status,
      approvedById: approverUserId,
    });
  }

  async listOvertime(tenantId: string, from: string, to: string, employeeId?: string) {
    const prisma = await this.getTenantClient(tenantId);
    const whereExtra: any = {};
    if (employeeId) whereExtra.employeeId = employeeId;
    return this.repository.listByDateRange(prisma, tenantId, new Date(from), new Date(to), whereExtra);
  }
}

