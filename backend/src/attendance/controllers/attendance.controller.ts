import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { AttendanceService } from "../services/attendance.service";
import { AttendanceCorrectionDto, CheckInDto, CheckOutDto, ManualAttendanceDto } from "../dto/attendance.dto";
import { DailySummaryQueryDto, MonthlySummaryQueryDto } from "../dto/summary.dto";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Attendance - Logs")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/attendance")
export class AttendanceController {
  constructor(private readonly service: AttendanceService) {}

  @Post("check-in")
  @RequirePermission("hr.manage_attendance")
  async checkIn(@Req() req: AuthenticatedRequest, @Body() dto: CheckInDto) {
    return this.service.checkIn(req.user.tenantId, dto, req.user.id);
  }

  @Post("check-out")
  @RequirePermission("hr.manage_attendance")
  async checkOut(@Req() req: AuthenticatedRequest, @Body() dto: CheckOutDto) {
    return this.service.checkOut(req.user.tenantId, dto, req.user.id);
  }

  @Post("manual")
  @RequirePermission("hr.manage_attendance")
  async manual(@Req() req: AuthenticatedRequest, @Body() dto: ManualAttendanceDto) {
    return this.service.manualEntry(req.user.tenantId, dto, req.user.id);
  }

  @Patch(":id/correct")
  @RequirePermission("hr.manage_attendance")
  async correct(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() dto: AttendanceCorrectionDto) {
    return this.service.correct(req.user.tenantId, id, dto, req.user.id);
  }

  @Get("summary/daily")
  @RequirePermission("hr.view")
  async dailySummary(@Req() req: AuthenticatedRequest, @Query() query: DailySummaryQueryDto) {
    return this.service.dailySummary(req.user.tenantId, query);
  }

  @Get("summary/monthly")
  @RequirePermission("hr.view")
  async monthlySummary(@Req() req: AuthenticatedRequest, @Query() query: MonthlySummaryQueryDto) {
    return this.service.monthlySummary(req.user.tenantId, query);
  }
}

