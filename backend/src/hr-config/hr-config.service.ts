import { Injectable } from "@nestjs/common";
import { MultiTenantPrismaService } from "../prisma/multi-tenant-prisma.service";
import { CreateTaxRuleDto } from "./dto/create-tax-rule.dto";
import { UpdateTaxRuleDto } from "./dto/update-tax-rule.dto";
import { CreateDeductionRuleDto } from "./dto/create-deduction-rule.dto";
import { UpdateDeductionRuleDto } from "./dto/update-deduction-rule.dto";
import { CreateLeavePolicyDto } from "./dto/create-leave-policy.dto";
import { UpdateLeavePolicyDto } from "./dto/update-leave-policy.dto";
import { CreateWorkingCalendarDto } from "./dto/create-working-calendar.dto";
import { UpdateWorkingCalendarDto } from "./dto/update-working-calendar.dto";
import { CreateSalaryComponentDto } from "./dto/create-salary-component.dto";
import { UpdateSalaryComponentDto } from "./dto/update-salary-component.dto";

@Injectable()
export class HrConfigService {
  constructor(private readonly prismaService: MultiTenantPrismaService) {}

  // Multi-tenant Prisma client exposes tenant-specific models that are not part of the base PrismaClient type.
  // We intentionally type this as any to allow access to those dynamic model properties in a type-safe way at runtime.
  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async listTaxRules(tenantId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.taxRule.findMany({
      orderBy: { effectiveFrom: "desc" },
    });
  }

  async createTaxRule(tenantId: string, dto: CreateTaxRuleDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.taxRule.create({
      data: {
        countryCode: dto.countryCode,
        name: dto.name,
        slabMin: dto.slabMin,
        slabMax: dto.slabMax ?? null,
        ratePercent: dto.ratePercent,
        isActive: dto.isActive ?? true,
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        createdById: userId,
      },
    });
  }

  async updateTaxRule(tenantId: string, id: string, dto: UpdateTaxRuleDto) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.taxRule.update({
      where: { id },
      data: {
        ...(dto.countryCode && { countryCode: dto.countryCode }),
        ...(dto.name && { name: dto.name }),
        ...(dto.slabMin && { slabMin: dto.slabMin }),
        ...(dto.slabMax !== undefined && { slabMax: dto.slabMax }),
        ...(dto.ratePercent && { ratePercent: dto.ratePercent }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.effectiveFrom && { effectiveFrom: new Date(dto.effectiveFrom) }),
        ...(dto.effectiveTo !== undefined && {
          effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        }),
      },
    });
  }

  async deleteTaxRule(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    // soft delete via isActive flag to avoid breaking history
    return prisma.taxRule.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async listDeductionRules(tenantId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.deductionRule.findMany({
      orderBy: { effectiveFrom: "desc" },
    });
  }

  async createDeductionRule(tenantId: string, dto: CreateDeductionRuleDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.deductionRule.create({
      data: {
        code: dto.code,
        name: dto.name,
        description: dto.description ?? null,
        calculationType: dto.calculationType,
        amount: dto.amount !== undefined ? dto.amount : null,
        ratePercent: dto.ratePercent !== undefined ? dto.ratePercent : null,
        formula: dto.formula ?? null,
        isStatutory: dto.isStatutory ?? false,
        isActive: dto.isActive ?? true,
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        createdById: userId,
      },
    });
  }

  async updateDeductionRule(tenantId: string, id: string, dto: UpdateDeductionRuleDto) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.deductionRule.update({
      where: { id },
      data: {
        ...(dto.code && { code: dto.code }),
        ...(dto.name && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.calculationType && { calculationType: dto.calculationType }),
        ...(dto.amount !== undefined && { amount: dto.amount }),
        ...(dto.ratePercent !== undefined && { ratePercent: dto.ratePercent }),
        ...(dto.formula !== undefined && { formula: dto.formula }),
        ...(dto.isStatutory !== undefined && { isStatutory: dto.isStatutory }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.effectiveFrom && { effectiveFrom: new Date(dto.effectiveFrom) }),
        ...(dto.effectiveTo !== undefined && {
          effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        }),
      },
    });
  }

  async deleteDeductionRule(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.deductionRule.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async listLeavePolicies(tenantId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.leavePolicy.findMany({
      orderBy: { effectiveFrom: "desc" },
    });
  }

  async createLeavePolicy(tenantId: string, dto: CreateLeavePolicyDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.leavePolicy.create({
      data: {
        name: dto.name,
        leaveTypeCode: dto.leaveTypeCode,
        applicableGrade: dto.applicableGrade ?? null,
        daysPerYear: dto.daysPerYear,
        maxCarryForward: dto.maxCarryForward,
        encashmentRule: dto.encashmentRule ?? null,
        probationEligible: dto.probationEligible ?? false,
        isActive: dto.isActive ?? true,
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        createdById: userId,
      },
    });
  }

  async updateLeavePolicy(tenantId: string, id: string, dto: UpdateLeavePolicyDto) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.leavePolicy.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.leaveTypeCode && { leaveTypeCode: dto.leaveTypeCode }),
        ...(dto.applicableGrade !== undefined && { applicableGrade: dto.applicableGrade }),
        ...(dto.daysPerYear !== undefined && { daysPerYear: dto.daysPerYear }),
        ...(dto.maxCarryForward !== undefined && { maxCarryForward: dto.maxCarryForward }),
        ...(dto.encashmentRule !== undefined && { encashmentRule: dto.encashmentRule }),
        ...(dto.probationEligible !== undefined && { probationEligible: dto.probationEligible }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.effectiveFrom && { effectiveFrom: new Date(dto.effectiveFrom) }),
        ...(dto.effectiveTo !== undefined && {
          effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        }),
      },
    });
  }

  async deleteLeavePolicy(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.leavePolicy.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async listWorkingCalendars(tenantId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.workingCalendar.findMany({
      orderBy: { effectiveFrom: "desc" },
    });
  }

  async createWorkingCalendar(tenantId: string, dto: CreateWorkingCalendarDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.workingCalendar.create({
      data: {
        name: dto.name,
        code: dto.code,
        description: dto.description ?? null,
        timezone: dto.timezone,
        weeklyOffDays: dto.weeklyOffDays,
        holidaysJson: dto.holidaysJson ?? {},
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        isActive: dto.isActive ?? true,
        createdById: userId,
      },
    });
  }

  async updateWorkingCalendar(tenantId: string, id: string, dto: UpdateWorkingCalendarDto) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.workingCalendar.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.code && { code: dto.code }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.timezone && { timezone: dto.timezone }),
        ...(dto.weeklyOffDays && { weeklyOffDays: dto.weeklyOffDays }),
        ...(dto.holidaysJson !== undefined && { holidaysJson: dto.holidaysJson }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.effectiveFrom && { effectiveFrom: new Date(dto.effectiveFrom) }),
        ...(dto.effectiveTo !== undefined && {
          effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        }),
      },
    });
  }

  async deleteWorkingCalendar(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.workingCalendar.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async listSalaryComponents(tenantId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.salaryComponent.findMany({
      orderBy: { effectiveFrom: "desc" },
    });
  }

  async createSalaryComponent(tenantId: string, dto: CreateSalaryComponentDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.salaryComponent.create({
      data: {
        code: dto.code,
        name: dto.name,
        type: dto.type,
        category: dto.category ?? null,
        calculationType: dto.calculationType,
        amount: dto.amount !== undefined ? dto.amount : null,
        percentage: dto.percentage !== undefined ? dto.percentage : null,
        formula: dto.formula ?? null,
        isTaxable: dto.isTaxable ?? true,
        isDefault: dto.isDefault ?? false,
        isActive: dto.isActive ?? true,
        effectiveFrom: new Date(dto.effectiveFrom),
        effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        createdById: userId,
      },
    });
  }

  async updateSalaryComponent(tenantId: string, id: string, dto: UpdateSalaryComponentDto) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.salaryComponent.update({
      where: { id },
      data: {
        ...(dto.code && { code: dto.code }),
        ...(dto.name && { name: dto.name }),
        ...(dto.type && { type: dto.type }),
        ...(dto.category !== undefined && { category: dto.category }),
        ...(dto.calculationType && { calculationType: dto.calculationType }),
        ...(dto.amount !== undefined && { amount: dto.amount }),
        ...(dto.percentage !== undefined && { percentage: dto.percentage }),
        ...(dto.formula !== undefined && { formula: dto.formula }),
        ...(dto.isTaxable !== undefined && { isTaxable: dto.isTaxable }),
        ...(dto.isDefault !== undefined && { isDefault: dto.isDefault }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.effectiveFrom && { effectiveFrom: new Date(dto.effectiveFrom) }),
        ...(dto.effectiveTo !== undefined && {
          effectiveTo: dto.effectiveTo ? new Date(dto.effectiveTo) : null,
        }),
      },
    });
  }

  async deleteSalaryComponent(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.salaryComponent.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
