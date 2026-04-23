import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { SalaryStructuresRepository } from "../repositories/salary-structures.repository";
import { PayrollRunsRepository } from "../repositories/payroll-runs.repository";
import { PayrollEmployeesRepository } from "../repositories/payroll-employees.repository";
import { PayslipsRepository } from "../repositories/payslips.repository";
import { CreateSalaryStructureDto, ListSalaryStructuresQueryDto, UpdateSalaryStructureDto } from "../dto/salary-structure.dto";
import { CreatePayrollRunDto, ListPayrollRunsQueryDto } from "../dto/payroll-run.dto";
import { PayrollCalculationService } from "./payroll-calculation.service";

interface TenantRequestUser {
  id: string;
  tenantId: string;
}

@Injectable()
export class PayrollService {
  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly salaryStructuresRepo: SalaryStructuresRepository,
    private readonly runsRepo: PayrollRunsRepository,
    private readonly payrollEmployeesRepo: PayrollEmployeesRepository,
    private readonly payslipsRepo: PayslipsRepository,
    private readonly calcService: PayrollCalculationService,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  // Salary Structures

  async createSalaryStructure(tenant: TenantRequestUser, dto: CreateSalaryStructureDto) {
    const prisma = await this.getTenantClient(tenant.tenantId);
    const baseSalaryFromComponents =
      dto.components
        ?.filter((c) => c.type === "EARNING")
        .reduce((sum, c) => sum + Number(c.amount || 0), 0) ?? 0;
    const baseSalary = dto.baseSalary ?? baseSalaryFromComponents;

    const structure = await prisma.$transaction(async (tx: any) => {
      const base = await this.salaryStructuresRepo.create(tx, {
        tenantId: tenant.tenantId,
        employeeId: dto.employeeId,
        name: dto.name,
        base_salary: baseSalary,
        effectiveFrom: new Date(dto.effectiveFrom),
        isActive: dto.isActive ?? true,
        createdById: tenant.id,
      });

      const rows =
        dto.components?.map((c) => ({
          structureId: base.id,
          componentId: c.componentId,
          amount: c.amount,
          type: c.type,
          createdById: tenant.id,
        })) ?? [];

      if (rows.length) {
        await tx.salaryStructureComponent.createMany({ data: rows });
      }

      return base;
    });

    return this.salaryStructuresRepo.findById(prisma, structure.id);
  }

  async listSalaryStructures(tenantId: string, query: ListSalaryStructuresQueryDto) {
    const prisma = await this.getTenantClient(tenantId);
    const where: any = {};
    if (query.employeeId) where.employeeId = query.employeeId;
    return this.salaryStructuresRepo.list(prisma, tenantId, where);
  }

  async updateSalaryStructure(tenant: TenantRequestUser, id: string, dto: UpdateSalaryStructureDto) {
    const prisma = await this.getTenantClient(tenant.tenantId);
    const existing = await this.salaryStructuresRepo.findById(prisma, id);
    if (!existing || existing.tenantId !== tenant.tenantId) throw new NotFoundException("Salary structure not found");

    await prisma.$transaction(async (tx: any) => {
      const nextBaseSalaryFromComponents =
        dto.components
          ?.filter((c) => c.type === "EARNING")
          .reduce((sum, c) => sum + Number(c.amount || 0), 0);

      await this.salaryStructuresRepo.update(tx, id, {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.effectiveFrom && { effectiveFrom: new Date(dto.effectiveFrom) }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.baseSalary !== undefined && { base_salary: dto.baseSalary }),
        ...(dto.baseSalary === undefined && nextBaseSalaryFromComponents !== undefined && { base_salary: nextBaseSalaryFromComponents }),
      });

      if (dto.components) {
        const rows = dto.components.map((c) => ({
          structureId: id,
          componentId: c.componentId,
          amount: c.amount,
          type: c.type,
          createdById: tenant.id,
        }));
        await this.salaryStructuresRepo.replaceComponents(tx, id, rows);
      }
    });

    return this.salaryStructuresRepo.findById(prisma, id);
  }

  // Payroll Runs

  async createPayrollRun(tenant: TenantRequestUser, dto: CreatePayrollRunDto) {
    const prisma = await this.getTenantClient(tenant.tenantId);
    const runDate = new Date(Date.UTC(dto.year, dto.month - 1, 1));
    return this.runsRepo.create(prisma, {
      tenantId: tenant.tenantId,
      month: dto.month,
      year: dto.year,
      run_date: runDate,
      departmentId: dto.departmentId ?? null,
      status: "DRAFT",
      createdById: tenant.id,
    });
  }

  async listPayrollRuns(tenantId: string, query: ListPayrollRunsQueryDto) {
    const prisma = await this.getTenantClient(tenantId);
    const where: any = {};
    if (query.year) where.year = query.year;
    if (query.month) where.month = query.month;
    return this.runsRepo.list(prisma, tenantId, where);
  }

  async getPayrollRun(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    const run = await this.runsRepo.findById(prisma, id);
    if (!run || run.tenantId !== tenantId) throw new NotFoundException("Payroll run not found");
    return run;
  }

  async calculatePayroll(tenant: TenantRequestUser, id: string) {
    const prisma = await this.getTenantClient(tenant.tenantId);
    const run = await this.runsRepo.findById(prisma, id);
    if (!run || run.tenantId !== tenant.tenantId) throw new NotFoundException("Payroll run not found");
    if (run.status !== "DRAFT" && run.status !== "CALCULATED") {
      throw new BadRequestException("Only draft or recalculation is allowed");
    }

    const { rows, totalGross, totalDeductions, totalNet } = await this.calcService.calculateForRun({
      tenantId: tenant.tenantId,
      payrollRunId: run.id,
      month: run.month,
      year: run.year,
      departmentId: run.departmentId ?? undefined,
    });

    await prisma.$transaction(async (tx: any) => {
      await tx.payrollEmployee.deleteMany({ where: { payrollRunId: run.id } });
      if (rows.length) {
        await this.payrollEmployeesRepo.createMany(tx, rows);
      }
      await tx.payrollRun.update({
        where: { id: run.id },
        data: {
          status: "CALCULATED",
          total_employees: rows.length,
          total_gross_pay: totalGross,
          total_net_pay: totalNet,
        },
      });
    });

    return {
      runId: run.id,
      employees: rows.length,
      totalGross,
      totalDeductions,
      totalNet,
    };
  }

  async approvePayroll(tenant: TenantRequestUser, id: string) {
    const prisma = await this.getTenantClient(tenant.tenantId);
    const run = await this.runsRepo.findById(prisma, id);
    if (!run || run.tenantId !== tenant.tenantId) throw new NotFoundException("Payroll run not found");
    if (run.status !== "CALCULATED") throw new BadRequestException("Only calculated runs can be approved");

    await prisma.$transaction(async (tx: any) => {
      await this.runsRepo.updateStatus(tx, id, "APPROVED");
      await this.payrollEmployeesRepo.updateStatusByRun(tx, id, "APPROVED");
    });

    return this.runsRepo.findById(prisma, id);
  }

  async postToFinance(tenant: TenantRequestUser, id: string) {
    const prisma = await this.getTenantClient(tenant.tenantId);
    const run = await this.runsRepo.findById(prisma, id);
    if (!run || run.tenantId !== tenant.tenantId) throw new NotFoundException("Payroll run not found");
    if (run.status !== "APPROVED") throw new BadRequestException("Only approved runs can be posted");

    const employees = await this.payrollEmployeesRepo.findByRun(prisma, id);
    const totalNet = employees.reduce((sum, e: any) => sum + Number(e.net_pay), 0);

    await prisma.$transaction(async (tx: any) => {
      // Post a single summarized financial event for now
      await tx.financialEvent.create({
        data: {
          type: "COST_ADJUSTMENT",
          amount: totalNet,
          productId: null,
          referenceType: "PAYROLL_RUN",
          referenceId: id,
        },
      });

      await this.runsRepo.updateStatus(tx, id, "POSTED");
      await this.payrollEmployeesRepo.updateStatusByRun(tx, id, "PAID");
    });

    return { runId: id, totalNet, eventsCreated: 1 };
  }

  async generatePayslips(tenant: TenantRequestUser, runId: string) {
    const prisma = await this.getTenantClient(tenant.tenantId);
    const run = await this.runsRepo.findById(prisma, runId);
    if (!run || run.tenantId !== tenant.tenantId) throw new NotFoundException("Payroll run not found");

    const employees = await this.payrollEmployeesRepo.findByRun(prisma, runId);
    if (!employees.length) {
      return { created: 0, payslips: [] };
    }

    const rows = employees.map((pe: any) => ({
      tenantId: tenant.tenantId,
      employeeId: pe.employeeId,
      month: run.month,
      year: run.year,
      payslip_number: `PS-${run.year}-${String(run.month).padStart(2, "0")}-${pe.employeeId.slice(-6)}-${Date.now().toString().slice(-4)}`,
      basic_salary: pe.basic_salary,
      gross_pay: pe.gross_pay,
      total_deductions: pe.total_deductions,
      net_pay: pe.net_pay,
      createdById: tenant.id,
    }));

    // Delete existing payslips for this run to prevent duplicates
    await prisma.$transaction(async (tx: any) => {
      await tx.payslip.deleteMany({
        where: {
          tenantId: tenant.tenantId,
          month: run.month,
          year: run.year,
          employeeId: { in: employees.map((e: any) => e.employeeId) },
        },
      });
      await this.payslipsRepo.createMany(tx, rows);
    });

    const payslips = await this.payslipsRepo.list(prisma, tenant.tenantId, { year: run.year, month: run.month });
    return { created: rows.length, payslips };
  }

  async deletePayrollRun(tenant: TenantRequestUser, id: string) {
    const prisma = await this.getTenantClient(tenant.tenantId);
    const run = await this.runsRepo.findById(prisma, id);
    if (!run || run.tenantId !== tenant.tenantId) throw new NotFoundException("Payroll run not found");

    await prisma.$transaction(async (tx: any) => {
      await tx.payslip.deleteMany({ where: { tenantId: tenant.tenantId, month: run.month, year: run.year } });
      await tx.payrollEmployee.deleteMany({ where: { payrollRunId: id } });
      await this.runsRepo.delete(tx, id);
    });

    return { deleted: true };
  }

  async deleteSalaryStructure(tenant: TenantRequestUser, id: string) {
    const prisma = await this.getTenantClient(tenant.tenantId);
    const structure = await prisma.salaryStructure.findFirst({
      where: { id, tenantId: tenant.tenantId },
    });
    if (!structure) throw new NotFoundException("Salary structure not found");

    await prisma.$transaction(async (tx: any) => {
      await tx.salaryStructureComponent.deleteMany({
        where: { structureId: id },
      });
      await tx.salaryStructure.delete({
        where: { id },
      });
    });

    return { deleted: true };
  }
}

