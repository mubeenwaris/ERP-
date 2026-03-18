import { Body, Controller, Delete, Get, Post, Put, Query, Req, Param, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { PayrollService } from "../services/payroll.service";
import { CreateSalaryStructureDto, ListSalaryStructuresQueryDto, UpdateSalaryStructureDto } from "../dto/salary-structure.dto";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Payroll - Salary Structures")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/payroll/salary-structures")
export class SalaryStructureController {
  constructor(private readonly payrollService: PayrollService) {}

  @Post()
  @RequirePermission("hr.manage_payroll")
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateSalaryStructureDto,
  ) {
    return this.payrollService.createSalaryStructure(req.user, dto);
  }

  @Get()
  @RequirePermission("hr.manage_payroll")
  async list(
    @Req() req: AuthenticatedRequest,
    @Query() query: ListSalaryStructuresQueryDto,
  ) {
    return this.payrollService.listSalaryStructures(req.user.tenantId, query);
  }

  @Put(":id")
  @RequirePermission("hr.manage_payroll")
  async update(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() dto: UpdateSalaryStructureDto,
  ) {
    return this.payrollService.updateSalaryStructure(req.user, id, dto);
  }

  @Delete(":id")
  @RequirePermission("hr.manage_payroll")
  async delete(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
  ) {
    return this.payrollService.deleteSalaryStructure(req.user, id);
  }
}

