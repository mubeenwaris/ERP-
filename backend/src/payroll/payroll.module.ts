import { Module } from "@nestjs/common";
import { MultiTenantPrismaModule } from "../prisma/multi-tenant-prisma.module";
import { CommonServicesModule } from "../common/services/common-services.module";
import { UsersModule } from "../users/users.module";
import { AttendanceModule } from "../attendance/attendance.module";
import { LeaveModule } from "../leave/leave.module";
import { FactoryReportsModule } from "../factory-reports/factory-reports.module";
import { SalaryStructureController } from "./controllers/salary-structure.controller";
import { PayrollRunController } from "./controllers/payroll-run.controller";
import { PayslipController } from "./controllers/payslip.controller";
import { PayslipPdfController } from "./controllers/payslip-pdf.controller";
import { SalaryStructuresRepository } from "./repositories/salary-structures.repository";
import { PayrollRunsRepository } from "./repositories/payroll-runs.repository";
import { PayrollEmployeesRepository } from "./repositories/payroll-employees.repository";
import { PayslipsRepository } from "./repositories/payslips.repository";
import { PayrollService } from "./services/payroll.service";
import { PayrollCalculationService } from "./services/payroll-calculation.service";
import { PayslipService } from "./services/payslip.service";

@Module({
  imports: [MultiTenantPrismaModule, CommonServicesModule, UsersModule, AttendanceModule, LeaveModule, FactoryReportsModule],
  controllers: [SalaryStructureController, PayrollRunController, PayslipController, PayslipPdfController],
  providers: [
    SalaryStructuresRepository,
    PayrollRunsRepository,
    PayrollEmployeesRepository,
    PayslipsRepository,
    PayrollService,
    PayrollCalculationService,
    PayslipService,
  ],
  exports: [PayrollService, PayrollCalculationService, PayslipService],
})
export class PayrollModule {}

