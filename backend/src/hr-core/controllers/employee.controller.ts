import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  Request,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { EmployeeService } from "../services/employee.service";
import { CreateEmployeeDto } from "../dto/create-employee.dto";
import { UpdateEmployeeDto } from "../dto/update-employee.dto";
import { EmployeeFiltersDto } from "../dto/employee-filters.dto";
import { TerminateEmployeeDto } from "../dto/terminate-employee.dto";
import { AssignManagerDto } from "../dto/assign-manager.dto";
import { AttachEmployeeDocumentDto } from "../dto/attach-employee-document.dto";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    tenantId: string;
  };
}

@ApiTags("HR Core - Employees")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/core/employees")
export class EmployeeController {
  constructor(private readonly employeeService: EmployeeService) {}

  @Get()
  @RequirePermission("hr.view")
  async listEmployees(
    @Req() req: AuthenticatedRequest,
    @Query() filters: EmployeeFiltersDto,
  ) {
    const tenantId = req.user.tenantId;
    return this.employeeService.listEmployees(tenantId, filters);
  }

  @Get("managers")
  @RequirePermission("hr.view")
  async getManagers(@Req() req: AuthenticatedRequest) {
    const tenantId = req.user.tenantId;
    return this.employeeService.getManagers(tenantId);
  }

  @Post("managers/designate")
  @RequirePermission("hr.manage_employees")
  async designateManager(@Req() req: AuthenticatedRequest, @Body() body: { employeeId: string }) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    return this.employeeService.designateManager(tenantId, body.employeeId, userId);
  }

  @Get(":id")
  @RequirePermission("hr.view")
  async getEmployee(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    const tenantId = req.user.tenantId;
    return this.employeeService.getEmployee(tenantId, id);
  }

  @Post()
  @RequirePermission("hr.manage_employees")
  async createEmployee(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateEmployeeDto,
  ) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    return this.employeeService.createEmployee(tenantId, dto, userId);
  }

  @Patch(":id")
  @RequirePermission("hr.manage_employees")
  async updateEmployee(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() dto: UpdateEmployeeDto,
  ) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    return this.employeeService.updateEmployee(tenantId, id, dto, userId);
  }

  @Post(":id/terminate")
  @RequirePermission("hr.manage_employees")
  async terminateEmployee(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() dto: TerminateEmployeeDto,
  ) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    return this.employeeService.terminateEmployee(tenantId, id, dto, userId);
  }

  @Post(":id/assign-manager")
  @RequirePermission("hr.manage_employees")
  async assignManager(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() dto: AssignManagerDto,
  ) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    return this.employeeService.assignManager(tenantId, id, dto, userId);
  }

  @Post(":id/documents")
  @RequirePermission("hr.manage_employees")
  async attachDocument(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() dto: AttachEmployeeDocumentDto,
  ) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    return this.employeeService.attachDocument(tenantId, id, dto, userId);
  }
}

