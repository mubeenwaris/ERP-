import { Module } from "@nestjs/common";
import { MultiTenantPrismaModule } from "../prisma/multi-tenant-prisma.module";
import { CommonServicesModule } from "../common/services/common-services.module";
import { UsersModule } from "../users/users.module";
import { EmployeeService } from "./services/employee.service";
import { DepartmentService } from "./services/department.service";
import { PositionService } from "./services/position.service";
import { GradeService } from "./services/grade.service";
import { OrgUnitService } from "./services/org-unit.service";
import { EmployeeController } from "./controllers/employee.controller";
import { DepartmentController } from "./controllers/department.controller";
import { PositionController } from "./controllers/position.controller";
import { GradeController } from "./controllers/grade.controller";
import { OrgUnitController } from "./controllers/org-unit.controller";

@Module({
  imports: [MultiTenantPrismaModule, CommonServicesModule, UsersModule],
  providers: [
    EmployeeService,
    DepartmentService,
    PositionService,
    GradeService,
    OrgUnitService,
  ],
  controllers: [
    EmployeeController,
    DepartmentController,
    PositionController,
    GradeController,
    OrgUnitController,
  ],
  exports: [EmployeeService, DepartmentService, PositionService, GradeService, OrgUnitService],
})
export class HrCoreModule {}

