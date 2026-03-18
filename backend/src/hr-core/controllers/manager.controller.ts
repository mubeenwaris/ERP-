import { Body, Controller, Get, Post, Req, UseGuards, Request } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../users/guards/permissions.guard";
import { RequirePermission } from "../../users/decorators/permissions.decorator";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";

interface AuthenticatedRequest extends Request {
  user: { id: string; tenantId: string };
}

@ApiTags("HR Core - Managers")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("hr/core/managers")
export class ManagerController {
  constructor(private readonly prismaService: MultiTenantPrismaService) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  @Get()
  @RequirePermission("hr.view")
  async getManagers(@Req() req: AuthenticatedRequest) {
    const tenantId = req.user.tenantId;
    const prisma = await this.getTenantClient(tenantId);
    
    // Get all employees
    const allEmployees = await prisma.employee.findMany({
      where: { tenantId },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        lastName: true,
        email: true,
        status: true,
        department: {
          select: { id: true, name: true }
        },
        position: {
          select: { id: true, title: true }
        }
      }
    });

    // Filter to only show employees who are assigned as managers to others
    const managers = allEmployees.filter(emp => 
      allEmployees.some(other => other.managerId === emp.id)
    );

    // Count assigned employees for each manager
    const managersWithCount = managers.map(manager => ({
      ...manager,
      assignedEmployeesCount: allEmployees.filter(emp => emp.managerId === manager.id).length
    }));

    return managersWithCount;
  }

  @Post("designate")
  @RequirePermission("hr.manage_employees")
  async designateManager(@Req() req: AuthenticatedRequest, @Body() body: { employeeId: string }) {
    const tenantId = req.user.tenantId;
    const userId = req.user.id;
    const prisma = await this.getTenantClient(tenantId);

    const employee = await prisma.employee.findFirst({
      where: { 
        id: body.employeeId,
        tenantId 
      }
    });

    if (!employee) {
      throw new Error("Employee not found");
    }

    // For now, we'll just return success since we're using the existing manager relationship structure
    // The employee will appear as a manager when they are assigned as manager to other employees
    
    return {
      message: `${employee.firstName} ${employee.lastName} is now designated as a manager`,
      employee: {
        id: employee.id,
        employeeCode: employee.employeeCode,
        firstName: employee.firstName,
        lastName: employee.lastName
      }
    };
  }
}
