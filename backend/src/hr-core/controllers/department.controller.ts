import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Patch,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { DepartmentService } from "../services/department.service";
import { CreateDepartmentDto } from "../dto/create-department.dto";
import { UpdateDepartmentDto } from "../dto/update-department.dto";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    tenantId: string;
  };
}

@ApiTags("HR Core - Departments")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/core/departments")
export class DepartmentController {
  constructor(private readonly departmentService: DepartmentService) {}

  @Get()
  @RequirePermission("hr.view")
  async listDepartments(@Req() req: AuthenticatedRequest) {
    const tenantId = req.user.tenantId;
    return this.departmentService.listDepartments(tenantId);
  }

  @Get("tree")
  @RequirePermission("hr.view")
  async getDepartmentTree(@Req() req: AuthenticatedRequest) {
    const tenantId = req.user.tenantId;
    return this.departmentService.getDepartmentTree(tenantId);
  }

  @Get(":id")
  @RequirePermission("hr.view")
  async getDepartment(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    const tenantId = req.user.tenantId;
    return this.departmentService.getDepartment(tenantId, id);
  }

  @Post()
  @RequirePermission("hr.manage_employees")
  async createDepartment(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateDepartmentDto,
  ) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    return this.departmentService.createDepartment(tenantId, dto, userId);
  }

  @Patch(":id")
  @RequirePermission("hr.manage_employees")
  async updateDepartment(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body() dto: UpdateDepartmentDto,
  ) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    return this.departmentService.updateDepartment(tenantId, id, dto, userId);
  }

  @Delete(":id")
  @RequirePermission("hr.manage_employees")
  async deleteDepartment(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    const tenantId = req.user.tenantId;
    await this.departmentService.deleteDepartment(tenantId, id);
    return { success: true };
  }
}

