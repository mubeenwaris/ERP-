import { Body, Controller, Get, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { LeaveBalanceService } from "../services/leave-balance.service";
import { AdjustLeaveBalanceDto, GetLeaveBalanceQueryDto, InitYearlyBalancesDto } from "../dto/leave-balance.dto";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Leave - Balances")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/leave/balances")
export class LeaveBalanceController {
  constructor(private readonly service: LeaveBalanceService) {}

  @Get()
  @RequirePermission("hr.view_leave")
  async getEmployeeBalances(@Req() req: AuthenticatedRequest, @Query() query: GetLeaveBalanceQueryDto) {
    return this.service.getEmployeeBalances(req.user.tenantId, query.employeeId, query.year);
  }

  @Post("initialize-year")
  @RequirePermission("hr.approve_leave")
  async initializeYear(@Req() req: AuthenticatedRequest, @Body() dto: InitYearlyBalancesDto) {
    const year = dto.year ?? new Date().getFullYear();
    return this.service.initializeYear(req.user.tenantId, year, req.user.id);
  }

  @Post("adjust")
  @RequirePermission("hr.approve_leave")
  async adjust(@Req() req: AuthenticatedRequest, @Body() dto: AdjustLeaveBalanceDto) {
    return this.service.adjust(req.user.tenantId, dto, req.user.id);
  }
}

