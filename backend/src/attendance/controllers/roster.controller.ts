import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { RosterService } from "../services/roster.service";
import { CreateRosterDto, GenerateRosterDto, UpdateRosterDto } from "../dto/roster.dto";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Attendance - Rosters")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/attendance/rosters")
export class RosterController {
  constructor(private readonly service: RosterService) {}

  @Post()
  @RequirePermission("hr.manage_attendance")
  async assign(@Req() req: AuthenticatedRequest, @Body() dto: CreateRosterDto) {
    return this.service.assignShift(req.user.tenantId, dto, req.user.id);
  }

  @Post("generate")
  @RequirePermission("hr.manage_attendance")
  async generate(@Req() req: AuthenticatedRequest, @Body() dto: GenerateRosterDto) {
    return this.service.generateRoster(req.user.tenantId, dto, req.user.id);
  }

  @Patch(":id")
  @RequirePermission("hr.manage_attendance")
  async update(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() dto: UpdateRosterDto) {
    return this.service.updateRoster(req.user.tenantId, id, dto);
  }

  @Get()
  @RequirePermission("hr.view")
  async list(
    @Req() req: AuthenticatedRequest,
    @Query("startDate") startDate: string,
    @Query("endDate") endDate: string,
  ) {
    return this.service.listRosters(req.user.tenantId, startDate, endDate);
  }
}

