import { Module } from "@nestjs/common";
import { MultiTenantPrismaModule } from "../prisma/multi-tenant-prisma.module";
import { CommonServicesModule } from "../common/services/common-services.module";
import { UsersModule } from "../users/users.module";
import { ShiftController } from "./controllers/shift.controller";
import { RosterController } from "./controllers/roster.controller";
import { AttendanceController } from "./controllers/attendance.controller";
import { OvertimeController } from "./controllers/overtime.controller";
import { ShiftService } from "./services/shift.service";
import { RosterService } from "./services/roster.service";
import { AttendanceService } from "./services/attendance.service";
import { OvertimeService } from "./services/overtime.service";
import { ShiftsRepository } from "./repositories/shifts.repository";
import { RostersRepository } from "./repositories/rosters.repository";
import { AttendanceLogsRepository } from "./repositories/attendance-logs.repository";
import { OvertimesRepository } from "./repositories/overtimes.repository";

@Module({
  imports: [MultiTenantPrismaModule, CommonServicesModule, UsersModule],
  providers: [
    ShiftService,
    RosterService,
    AttendanceService,
    OvertimeService,
    ShiftsRepository,
    RostersRepository,
    AttendanceLogsRepository,
    OvertimesRepository,
  ],
  controllers: [
    ShiftController,
    RosterController,
    AttendanceController,
    OvertimeController,
  ],
  exports: [ShiftService, RosterService, AttendanceService, OvertimeService],
})
export class AttendanceModule {}

