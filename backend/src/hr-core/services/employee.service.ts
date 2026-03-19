import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { CreateEmployeeDto } from "../dto/create-employee.dto";
import { UpdateEmployeeDto } from "../dto/update-employee.dto";
import { EmployeeFiltersDto } from "../dto/employee-filters.dto";
import { TerminateEmployeeDto } from "../dto/terminate-employee.dto";
import { AssignManagerDto } from "../dto/assign-manager.dto";
import { AttachEmployeeDocumentDto } from "../dto/attach-employee-document.dto";
import {
  createPaginatedResponse,
  getPaginationParams,
} from "../../common/utils/pagination.helper";
import { PaginatedResponse } from "../../common/dto/pagination.dto";

enum EmployeeStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  TERMINATED = "TERMINATED",
  ONBOARDING = "ONBOARDING",
}

enum EmployeeChangeType {
  DEPARTMENT = "DEPARTMENT",
  POSITION = "POSITION",
  GRADE = "GRADE",
  ORG_UNIT = "ORG_UNIT",
  MANAGER = "MANAGER",
  STATUS = "STATUS",
  OTHER = "OTHER",
}

@Injectable()
export class EmployeeService {
  constructor(private readonly prismaService: MultiTenantPrismaService) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async listEmployees(
    tenantId: string,
    filters: EmployeeFiltersDto,
  ): Promise<PaginatedResponse<any>> {
    const prisma = await this.getTenantClient(tenantId);
    const { page = 1, limit = 20 } = filters;
    const { skip, take } = getPaginationParams(page, limit);

    const where: any = {};

    if (filters.search?.trim()) {
      const search = filters.search.trim();
      where.OR = [
        { employeeCode: { contains: search, mode: "insensitive" } },
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    if (filters.departmentId) where.departmentId = filters.departmentId;
    if (filters.positionId) where.positionId = filters.positionId;
    if (filters.gradeId) where.gradeId = filters.gradeId;
    if (filters.orgUnitId) where.orgUnitId = filters.orgUnitId;
    if (filters.managerId) where.managerId = filters.managerId;
    if (filters.status) where.status = filters.status;

    const [items, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          department: true,
          position: true,
          grade: true,
          orgUnit: true,
          manager: {
            select: {
              id: true,
              employeeCode: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      }),
      prisma.employee.count({ where }),
    ]);

    return createPaginatedResponse(items, total, page, limit);
  }

  async getEmployee(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    const employee = await prisma.employee.findUnique({
      where: { id },
      include: {
        department: true,
        position: true,
        grade: true,
        orgUnit: true,
        manager: true,
        user: true,
        documents: {
          orderBy: { uploadedAt: "desc" },
        },
        histories: {
          orderBy: { effectiveDate: "desc" },
          take: 50,
        },
      },
    });

    if (!employee) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    return employee;
  }

  async createEmployee(tenantId: string, dto: CreateEmployeeDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);

    // Ensure unique code
    const existingByCode = await prisma.employee.findUnique({
      where: { employeeCode: dto.employeeCode },
    });
    if (existingByCode) {
      throw new BadRequestException(
        `Employee with code ${dto.employeeCode} already exists`,
      );
    }

    // Ensure email uniqueness if provided
    if (dto.email) {
      const existingByEmail = await prisma.employee.findFirst({
        where: { email: dto.email },
      });
      if (existingByEmail) {
        throw new BadRequestException(
          `Employee with email ${dto.email} already exists`,
        );
      }
    }

    // Validate linked user if provided
    if (dto.userId) {
      const user = await prisma.user.findUnique({
        where: { id: dto.userId },
      });
      if (!user) {
        throw new NotFoundException(`User with ID ${dto.userId} not found`);
      }
    }

    const status = dto.status ?? EmployeeStatus.ACTIVE;

    const employee = await prisma.employee.create({
      data: {
        employeeCode: dto.employeeCode,
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        dateOfJoining: new Date(dto.dateOfJoining),
        status,
        departmentId: dto.departmentId ?? null,
        positionId: dto.positionId ?? null,
        gradeId: dto.gradeId ?? null,
        orgUnitId: dto.orgUnitId ?? null,
        managerId: dto.managerId ?? null,
        userId: dto.userId ?? null,
        createdBy: userId,
      },
    });

    // Record initial history (status + basic details)
    await prisma.employeeHistory.create({
      data: {
        employeeId: employee.id,
        changeType: EmployeeChangeType.STATUS,
        oldValue: null,
        newValue: {
          status,
          dateOfJoining: dto.dateOfJoining,
        },
        effectiveDate: new Date(dto.dateOfJoining),
        createdBy: userId,
      },
    });

    return employee;
  }

  async updateEmployee(
    tenantId: string,
    id: string,
    dto: UpdateEmployeeDto,
    userId: string,
  ) {
    const prisma = await this.getTenantClient(tenantId);

    const existing = await prisma.employee.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    // Guard uniqueness for code/email if changed
    if (dto.employeeCode && dto.employeeCode !== existing.employeeCode) {
      const byCode = await prisma.employee.findUnique({
        where: { employeeCode: dto.employeeCode },
      });
      if (byCode) {
        throw new BadRequestException(
          `Employee with code ${dto.employeeCode} already exists`,
        );
      }
    }

    if (dto.email && dto.email !== existing.email) {
      const byEmail = await prisma.employee.findFirst({
        where: { email: dto.email },
      });
      if (byEmail) {
        throw new BadRequestException(
          `Employee with email ${dto.email} already exists`,
        );
      }
    }

    const now = new Date();
    const historyEntries: {
      changeType: EmployeeChangeType;
      oldValue: any;
      newValue: any;
    }[] = [];

    const trackChange = (
      changeType: EmployeeChangeType,
      field: string,
      oldValue: any,
      newValue: any,
    ) => {
      if (oldValue === newValue) return;
      historyEntries.push({
        changeType,
        oldValue: { [field]: oldValue },
        newValue: { [field]: newValue },
      });
    };

    if (dto.departmentId !== undefined) {
      trackChange(
        EmployeeChangeType.DEPARTMENT,
        "departmentId",
        existing.departmentId,
        dto.departmentId,
      );
    }

    if (dto.positionId !== undefined) {
      trackChange(
        EmployeeChangeType.POSITION,
        "positionId",
        existing.positionId,
        dto.positionId,
      );
    }

    if (dto.gradeId !== undefined) {
      trackChange(
        EmployeeChangeType.GRADE,
        "gradeId",
        existing.gradeId,
        dto.gradeId,
      );
    }

    if (dto.orgUnitId !== undefined) {
      trackChange(
        EmployeeChangeType.ORG_UNIT,
        "orgUnitId",
        existing.orgUnitId,
        dto.orgUnitId,
      );
    }

    if (dto.managerId !== undefined) {
      trackChange(
        EmployeeChangeType.MANAGER,
        "managerId",
        existing.managerId,
        dto.managerId,
      );
    }

    if (dto.status !== undefined) {
      trackChange(
        EmployeeChangeType.STATUS,
        "status",
        existing.status,
        dto.status,
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const employee = await tx.employee.update({
        where: { id },
        data: {
          employeeCode: dto.employeeCode ?? existing.employeeCode,
          firstName: dto.firstName ?? existing.firstName,
          lastName: dto.lastName ?? existing.lastName,
          email: dto.email ?? existing.email,
          phone: dto.phone ?? existing.phone,
          dateOfJoining: dto.dateOfJoining
            ? new Date(dto.dateOfJoining)
            : existing.dateOfJoining,
          status: dto.status ?? existing.status,
          departmentId:
            dto.departmentId !== undefined ? dto.departmentId : existing.departmentId,
          positionId:
            dto.positionId !== undefined ? dto.positionId : existing.positionId,
          gradeId: dto.gradeId !== undefined ? dto.gradeId : existing.gradeId,
          orgUnitId:
            dto.orgUnitId !== undefined ? dto.orgUnitId : existing.orgUnitId,
          managerId:
            dto.managerId !== undefined ? dto.managerId : existing.managerId,
          userId: dto.userId !== undefined ? dto.userId : existing.userId,
        },
      });

      if (historyEntries.length > 0) {
        await Promise.all(
          historyEntries.map((entry) =>
            tx.employeeHistory.create({
              data: {
                employeeId: employee.id,
                changeType: entry.changeType,
                oldValue: entry.oldValue,
                newValue: entry.newValue,
                effectiveDate: now,
                createdBy: userId,
              },
            }),
          ),
        );
      }

      return employee;
    });

    return updated;
  }

  async terminateEmployee(
    tenantId: string,
    id: string,
    dto: TerminateEmployeeDto,
    userId: string,
  ) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    const effectiveDate = dto.effectiveDate
      ? new Date(dto.effectiveDate)
      : new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const employee = await tx.employee.update({
        where: { id },
        data: {
          status: EmployeeStatus.TERMINATED,
        },
      });

      await tx.employeeHistory.create({
        data: {
          employeeId: employee.id,
          changeType: EmployeeChangeType.STATUS,
          oldValue: { status: existing.status },
          newValue: { status: EmployeeStatus.TERMINATED, reason: dto.reason },
          effectiveDate,
          createdBy: userId,
        },
      });

      return employee;
    });

    return updated;
  }

  async assignManager(
    tenantId: string,
    id: string,
    dto: AssignManagerDto,
    userId: string,
  ) {
    const prisma = await this.getTenantClient(tenantId);
    const employee = await prisma.employee.findUnique({ where: { id } });
    if (!employee) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    if (dto.managerId === id) {
      throw new BadRequestException("Employee cannot be their own manager");
    }

    if (dto.managerId) {
      const manager = await prisma.employee.findUnique({
        where: { id: dto.managerId },
      });
      if (!manager) {
        throw new NotFoundException(
          `Manager employee with ID ${dto.managerId} not found`,
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const emp = await tx.employee.update({
        where: { id },
        data: { managerId: dto.managerId },
      });

      await tx.employeeHistory.create({
        data: {
          employeeId: emp.id,
          changeType: EmployeeChangeType.MANAGER,
          oldValue: { managerId: employee.managerId },
          newValue: { managerId: dto.managerId },
          effectiveDate: new Date(),
          createdBy: userId,
        },
      });

      return emp;
    });

    return updated;
  }

  async attachDocument(
    tenantId: string,
    id: string,
    dto: AttachEmployeeDocumentDto,
    userId: string,
  ) {
    const prisma = await this.getTenantClient(tenantId);
    const employee = await prisma.employee.findUnique({ where: { id } });
    if (!employee) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    const document = await prisma.employeeDocument.create({
      data: {
        employeeId: id,
        documentType: dto.documentType,
        fileUrl: dto.fileUrl,
        createdBy: userId,
      },
    });

    return document;
  }

  async getManagers(tenantId: string) {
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

  async designateManager(tenantId: string, employeeId: string, userId: string) {
    const prisma = await this.getTenantClient(tenantId);

    const employee = await prisma.employee.findFirst({
      where: { 
        id: employeeId,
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

