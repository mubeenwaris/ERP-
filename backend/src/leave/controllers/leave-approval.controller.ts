import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { LeaveApprovalService } from "../services/leave-approval.service";
import { ApproveLeaveDto, ListApprovalsQueryDto, RejectLeaveDto } from "../dto/leave-approval.dto";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Leave - Approvals")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/leave/approvals")
export class LeaveApprovalController {
  constructor(
    private readonly service: LeaveApprovalService,
    private readonly prismaService: MultiTenantPrismaService,
  ) {}

  @Get("pending")
  @RequirePermission("hr.approve_leave")
  async pending(@Req() req: AuthenticatedRequest, @Query() query: ListApprovalsQueryDto) {
    let approverId = query.approverId;
    
    // If no approverId specified, try to get employee ID from current user
    if (!approverId) {
      // Get current user's employee record
      const prisma = await this.prismaService.getTenantClient(req.user.tenantId);
      const employee = await prisma.employee.findFirst({
        where: { userId: req.user.id }
      });
      
      if (employee) {
        approverId = employee.id;
      } else {
        // If user is not linked to an employee, return empty list
        return [];
      }
    } else {
      // If approverId is provided, check if it's an employee code and resolve to ID
      const prisma = await this.prismaService.getTenantClient(req.user.tenantId);
      
      // Try to find by employee code first
      const employeeByCode = await prisma.employee.findUnique({
        where: { employeeCode: approverId }
      });
      
      if (employeeByCode) {
        approverId = employeeByCode.id;
      }
      // If not found by code, assume it's already an ID
    }
    
    return this.service.listPendingForApprover(req.user.tenantId, approverId);
  }

  @Post(":id/approve")
  @RequirePermission("hr.approve_leave")
  async approve(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() dto: ApproveLeaveDto) {
    return this.service.approve(req.user.tenantId, id, dto, req.user.id);
  }

  @Post(":id/reject")
  @RequirePermission("hr.approve_leave")
  async reject(@Req() req: AuthenticatedRequest, @Param("id") id: string, @Body() dto: RejectLeaveDto) {
    return this.service.reject(req.user.tenantId, id, dto);
  }
}

