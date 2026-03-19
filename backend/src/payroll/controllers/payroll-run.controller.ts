import { Body, Controller, Delete, Get, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { PayrollService } from "../services/payroll.service";
import { CreatePayrollRunDto, ListPayrollRunsQueryDto, PayrollRunActionDto } from "../dto/payroll-run.dto";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Payroll - Runs")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/payroll-runs")
export class PayrollRunController {
  constructor(private readonly payrollService: PayrollService) {}

  @Post()
  @RequirePermission("hr.manage_payroll")
  async create(@Req() req: AuthenticatedRequest, @Body() dto: CreatePayrollRunDto) {
    return this.payrollService.createPayrollRun(req.user, dto);
  }

  @Get()
  @RequirePermission("hr.manage_payroll")
  async list(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListPayrollRunsQueryDto,
  ) {
    return this.payrollService.listPayrollRuns(req.user.tenantId, query);
  }

  @Get(":id")
  @RequirePermission("hr.manage_payroll")
  async get(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.payrollService.getPayrollRun(req.user.tenantId, id);
  }

  @Post(":id/calculate")
  @RequirePermission("hr.manage_payroll")
  async calculate(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() _dto: PayrollRunActionDto,
  ) {
    return this.payrollService.calculatePayroll(req.user, id);
  }

  @Post(":id/approve")
  @RequirePermission("hr.approve_payroll")
  async approve(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() _dto: PayrollRunActionDto,
  ) {
    return this.payrollService.approvePayroll(req.user, id);
  }

  @Post(":id/post")
  @RequirePermission("hr.post_payroll_finance")
  async post(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() _dto: PayrollRunActionDto,
  ) {
    return this.payrollService.postToFinance(req.user, id);
  }

  @Post(":id/payslips")
  @RequirePermission("hr.manage_payroll")
  async generatePayslips(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.payrollService.generatePayslips(req.user, id);
  }

  @Delete(":id")
  @RequirePermission("hr.manage_payroll")
  async delete(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.payrollService.deletePayrollRun(req.user, id);
  }
}

