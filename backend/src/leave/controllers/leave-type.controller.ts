import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { LeaveTypeService } from "../services/leave-type.service";
import { CreateLeaveTypeDto, UpdateLeaveTypeDto } from "../dto/leave-type.dto";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Leave - Leave Types")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/leave/types")
export class LeaveTypeController {
  constructor(private readonly service: LeaveTypeService) {}

  @Get()
  @RequirePermission("hr.view_leave")
  async list(@Req() req: AuthenticatedRequest) {
    return this.service.list(req.user.tenantId);
  }

  @Post()
  @RequirePermission("hr.approve_leave")
  async create(@Req() req: AuthenticatedRequest, @Body() dto: CreateLeaveTypeDto) {
    return this.service.create(req.user.tenantId, dto, req.user.id);
  }

  @Patch(":id")
  @RequirePermission("hr.approve_leave")
  async update(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() dto: UpdateLeaveTypeDto) {
    return this.service.update(req.user.tenantId, id, dto);
  }

  @Delete(":id")
  @RequirePermission("hr.approve_leave")
  async remove(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.service.remove(req.user.tenantId, id);
  }
}

