import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { LeaveRequestService } from "../services/leave-request.service";
import { ApplyLeaveRequestDto, ListLeaveRequestsQueryDto, UpdateLeaveRequestDto } from "../dto/leave-request.dto";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Leave - Requests")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/leave/requests")
export class LeaveRequestController {
  constructor(private readonly service: LeaveRequestService) {}

  @Post()
  @RequirePermission("hr.apply_leave")
  async apply(@Req() req: AuthenticatedRequest, @Body() dto: ApplyLeaveRequestDto) {
    return this.service.apply(req.user.tenantId, dto, req.user.id);
  }

  @Patch(":id")
  @RequirePermission("hr.apply_leave")
  async update(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() dto: UpdateLeaveRequestDto) {
    return this.service.update(req.user.tenantId, id, dto);
  }

  @Post(":id/cancel")
  @RequirePermission("hr.apply_leave")
  async cancel(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.service.cancel(req.user.tenantId, id);
  }

  @Get()
  @RequirePermission("hr.view_leave")
  async list(@Req() req: AuthenticatedRequest, @Query() query: ListLeaveRequestsQueryDto) {
    return this.service.list(req.user.tenantId, query);
  }
}

