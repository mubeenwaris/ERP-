import { Injectable } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { AttendanceService } from "../../attendance/services/attendance.service";

type CalculationInput = {
  tenantId: string;
  payrollRunId: string;
  month: number;
  year: number;
  departmentId?: string;
};

@Injectable()
export class PayrollCalculationService {
  constructor(
    private readonly prismaService: MultiTenantPrismaService,
    private readonly attendanceService: AttendanceService,
  ) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  /**
   * Calculate payroll for all eligible employees in the run's scope.
   * Returns rows to be inserted into PayrollEmployee + summary figures.
   */
  async calculateForRun(input: CalculationInput) {
    const { tenantId, payrollRunId, month, year, departmentId } = input;
    const prisma = await this.getTenantClient(tenantId);

    const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
    const workingDays = this.computeWorkingDaysInMonth(firstOfMonth);
    console.log(`[DEBUG] Calculating payroll for ${month}/${year}, firstOfMonth: ${firstOfMonth.toISOString()}, workingDays: ${workingDays}`);

    // Load employees in scope
    const employees = await prisma.employee.findMany({
      where: {
        status: "ACTIVE",
        ...(departmentId ? { departmentId } : {}),
      },
    });
    console.log(`[DEBUG] Found ${employees.length} active employees`);

    if (!employees.length) {
      return { rows: [], totalGross: 0, totalDeductions: 0, totalNet: 0 };
    }

    const rows: any[] = [];
    let totalGross = 0;
    let totalDeductions = 0;
    let totalNet = 0;

    for (const emp of employees) {
      console.log(`[DEBUG] Processing employee ${emp.id} (${emp.firstName} ${emp.lastName})`);
      // Active salary structure for this month
      const structure = await prisma.salaryStructure.findFirst({
        where: {
          tenantId,
          employeeId: emp.id,
          isActive: true,
          effectiveFrom: { lte: firstOfMonth },
        },
        orderBy: { effectiveFrom: "desc" },
      });

      if (!structure) {
        console.log(`[DEBUG] No salary structure found for employee ${emp.id}, effectiveFrom <= ${firstOfMonth.toISOString()}`);
        continue;
      }
      const components = await prisma.salaryStructureComponent.findMany({
        where: { structureId: structure.id },
      });
      console.log(`[DEBUG] Found salary structure ${structure.id} with ${components.length} components`);

      const gross = components
        .filter((c: any) => c.type === "EARNING")
        .reduce((sum: number, c: any) => sum + Number(c.amount), 0);
      const baseDeductions = components
        .filter((c: any) => c.type === "DEDUCTION")
        .reduce((sum: number, c: any) => sum + Number(c.amount), 0);

      // Attendance-based deductions
      const attendanceSummary: any = await this.attendanceService.monthlySummary(tenantId, {
        employeeId: emp.id,
        month,
        year,
      } as any);
      const statsForEmp = Array.isArray(attendanceSummary.data)
        ? attendanceSummary.data.find((r: any) => r.employeeId === emp.id) ?? attendanceSummary
        : attendanceSummary;

      const presentDays = statsForEmp.present ?? 0;
      const absentDays = statsForEmp.absent ?? 0;
      const halfDays = statsForEmp.halfDay ?? 0;

      const effectiveWorkingDays = workingDays || presentDays + absentDays + halfDays;
      const dailySalary = effectiveWorkingDays > 0 ? gross / effectiveWorkingDays : 0;

      const unpaidDays = absentDays + halfDays * 0.5;
      const unpaidDeduction = dailySalary * unpaidDays;

      // Very simple late penalty: 0.25 day per late
      const lateCount = statsForEmp.late ?? 0;
      const lateDeduction = dailySalary * 0.25 * lateCount;

      // TODO: overtime & tax rules could be integrated here; for now basic deduction only.
      const totalEmpDeductions = baseDeductions + unpaidDeduction + lateDeduction;
      const net = Math.max(0, gross - totalEmpDeductions);

      totalGross += gross;
      totalDeductions += totalEmpDeductions;
      totalNet += net;

      rows.push({
        tenantId,
        payrollRunId,
        employeeId: emp.id,
        basic_salary: gross,
        gross_pay: gross,
        total_deductions: totalEmpDeductions,
        net_pay: net,
        status: "PENDING",
      });
    }

    return { rows, totalGross, totalDeductions, totalNet };
  }

  private computeWorkingDaysInMonth(firstOfMonth: Date): number {
    const year = firstOfMonth.getUTCFullYear();
    const month = firstOfMonth.getUTCMonth();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    let workingDays = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const day = new Date(Date.UTC(year, month, d)).getUTCDay();
      if (day !== 0 && day !== 6) {
        workingDays++;
      }
    }
    return workingDays;
  }
}

