import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { ShiftService } from "../services/shift.service";
import { CreateShiftDto, UpdateShiftDto } from "../dto/shift.dto";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Attendance - Shifts")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/attendance/shifts")
export class ShiftController {
  constructor(private readonly service: ShiftService) {}

  @Get()
  @RequirePermission("hr.view")
  async list(@Req() req: AuthenticatedRequest) {
    return this.service.listShifts(req.user.tenantId);
  }

  @Post()
  @RequirePermission("hr.manage_attendance")
  async create(@Req() req: AuthenticatedRequest, @Body() dto: CreateShiftDto) {
    return this.service.createShift(req.user.tenantId, dto, req.user.id);
  }

  @Patch(":id")
  @RequirePermission("hr.manage_attendance")
  async update(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() dto: UpdateShiftDto) {
    return this.service.updateShift(req.user.tenantId, id, dto);
  }

  @Delete(":id")
  @RequirePermission("hr.manage_attendance")
  async remove(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.service.deleteShift(req.user.tenantId, id);
  }
}

