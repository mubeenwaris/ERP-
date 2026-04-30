import { Injectable, NotFoundException } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { CreateLeaveTypeDto, UpdateLeaveTypeDto } from "../dto/leave-type.dto";
import { LeaveTypesRepository } from "../repositories/leave-types.repository";

@Injectable()
export class LeaveTypeService {
  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly repo: LeaveTypesRepository,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async create(tenantId: string, dto: CreateLeaveTypeDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return this.repo.create(prisma, {
      tenantId,
      name: dto.name,
      description: dto.description ?? null,
      maxDaysPerYear: dto.maxDaysPerYear,
      carryForwardAllowed: dto.carryForwardAllowed ?? false,
      requiresApproval: dto.requiresApproval ?? true,
      createdById: userId,
    });
  }

  async update(tenantId: string, id: string, dto: UpdateLeaveTypeDto) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await this.repo.findById(prisma, id);
    if (!existing || existing.tenantId !== tenantId) throw new NotFoundException("Leave type not found");
    return this.repo.update(prisma, id, {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.maxDaysPerYear !== undefined && { maxDaysPerYear: dto.maxDaysPerYear }),
      ...(dto.carryForwardAllowed !== undefined && { carryForwardAllowed: dto.carryForwardAllowed }),
      ...(dto.requiresApproval !== undefined && { requiresApproval: dto.requiresApproval }),
    });
  }

  async list(tenantId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return this.repo.findAll(prisma, tenantId);
  }

  async remove(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await this.repo.findById(prisma, id);
    if (!existing || existing.tenantId !== tenantId) throw new NotFoundException("Leave type not found");
    return this.repo.delete(prisma, id);
  }
}

