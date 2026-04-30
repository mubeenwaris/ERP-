import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { CreateDepartmentDto } from "../dto/create-department.dto";
import { UpdateDepartmentDto } from "../dto/update-department.dto";

@Injectable()
export class DepartmentService {
  constructor(private readonly prismaService: MultiTenantPrismaService) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async listDepartments(tenantId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.department.findMany({
      orderBy: { name: "asc" },
    });
  }

  async getDepartment(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    const department = await prisma.department.findUnique({
      where: { id },
      include: {
        childDepartments: true,
        employees: {
          select: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!department) {
      throw new NotFoundException(`Department with ID ${id} not found`);
    }

    return department;
  }

  async createDepartment(
    tenantId: string,
    dto: CreateDepartmentDto,
    userId: string,
  ) {
    const prisma = await this.getTenantClient(tenantId);

    if (dto.parentDepartmentId) {
      const parent = await prisma.department.findUnique({
        where: { id: dto.parentDepartmentId },
      });
      if (!parent) {
        throw new BadRequestException(
          `Parent department with ID ${dto.parentDepartmentId} not found`,
        );
      }
    }

    return prisma.department.create({
      data: {
        name: dto.name,
        description: dto.description ?? null,
        parentDepartmentId: dto.parentDepartmentId ?? null,
        createdById: userId,
      },
    });
  }

  async updateDepartment(
    tenantId: string,
    id: string,
    dto: UpdateDepartmentDto,
    userId: string,
  ) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Department with ID ${id} not found`);
    }

    if (dto.parentDepartmentId && dto.parentDepartmentId === id) {
      throw new BadRequestException(
        "Department cannot be its own parent department",
      );
    }

    if (dto.parentDepartmentId) {
      const parent = await prisma.department.findUnique({
        where: { id: dto.parentDepartmentId },
      });
      if (!parent) {
        throw new BadRequestException(
          `Parent department with ID ${dto.parentDepartmentId} not found`,
        );
      }
    }

    return prisma.department.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        description:
          dto.description !== undefined ? dto.description : existing.description,
        parentDepartmentId:
          dto.parentDepartmentId !== undefined
            ? dto.parentDepartmentId
            : existing.parentDepartmentId,
        createdById: existing.createdById ?? userId,
      },
    });
  }

  async deleteDepartment(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);

    const existing = await prisma.department.findUnique({
      where: { id },
      include: {
        employees: true,
        childDepartments: true,
      },
    });
    if (!existing) {
      throw new NotFoundException(`Department with ID ${id} not found`);
    }

    if (existing.employees.length > 0) {
      throw new BadRequestException(
        "Cannot delete department with assigned employees",
      );
    }

    if (existing.childDepartments.length > 0) {
      throw new BadRequestException(
        "Cannot delete department with child departments. Reassign or delete children first.",
      );
    }

    await prisma.department.delete({ where: { id } });
  }

  async getDepartmentTree(tenantId: string) {
    const prisma = await this.getTenantClient(tenantId);
    const departments = await prisma.department.findMany({
      orderBy: { name: "asc" },
    });

    const byId = new Map<string, any>();
    departments.forEach((d) =>
      byId.set(d.id, { ...d, children: [] as any[] }),
    );

    const roots: any[] = [];

    for (const dept of departments) {
      const node = byId.get(dept.id);
      if (dept.parentDepartmentId && byId.has(dept.parentDepartmentId)) {
        byId.get(dept.parentDepartmentId).children.push(node);
      } else {
        roots.push(node);
      }
    }

    return roots;
  }
}

