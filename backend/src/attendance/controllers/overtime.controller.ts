import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { OvertimeService } from "../services/overtime.service";
import { ApproveOvertimeDto, CreateOvertimeDto } from "../dto/overtime.dto";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Attendance - Overtime")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/attendance/overtime")
export class OvertimeController {
  constructor(private readonly service: OvertimeService) {}

  @Post()
  @RequirePermission("hr.manage_attendance")
  async upsert(@Req() req: AuthenticatedRequest, @Body() dto: CreateOvertimeDto) {
    return this.service.upsertOvertime(req.user.tenantId, dto, req.user.id);
  }

  @Post(":id/approve")
  @RequirePermission("hr.approve_overtime")
  async approve(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() dto: ApproveOvertimeDto) {
    return this.service.approveOvertime(req.user.tenantId, id, dto, req.user.id);
  }

  @Get()
  @RequirePermission("hr.view")
  async list(
    @Req() req: AuthenticatedRequest,
    @Query("from") from: string,
    @Query("to") to: string,
    @Query("employeeId") employeeId?: string,
  ) {
    return this.service.listOvertime(req.user.tenantId, from, to, employeeId);
  }
}

