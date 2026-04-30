import { Injectable, NotFoundException } from "@nestjs/common";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { CreatePositionDto } from "../dto/create-position.dto";
import { UpdatePositionDto } from "../dto/update-position.dto";

@Injectable()
export class PositionService {
  constructor(private readonly prismaService: MultiTenantPrismaService) {}

  private async getTenantClient(tenantId: string): Promise<any> {
    return (await this.prismaService.getTenantClient(tenantId)) as any;
  }

  async listPositions(tenantId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.position.findMany({
      orderBy: { title: "asc" },
    });
  }

  async getPosition(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    const position = await prisma.position.findUnique({
      where: { id },
      include: {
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

    if (!position) {
      throw new NotFoundException(`Position with ID ${id} not found`);
    }

    return position;
  }

  async createPosition(tenantId: string, dto: CreatePositionDto, userId: string) {
    const prisma = await this.getTenantClient(tenantId);
    return prisma.position.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        createdById: userId,
      },
    });
  }

  async updatePosition(
    tenantId: string,
    id: string,
    dto: UpdatePositionDto,
    userId: string,
  ) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await prisma.position.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Position with ID ${id} not found`);
    }

    return prisma.position.update({
      where: { id },
      data: {
        title: dto.title ?? existing.title,
        description:
          dto.description !== undefined ? dto.description : existing.description,
        createdById: existing.createdById ?? userId,
      },
    });
  }

  async deletePosition(tenantId: string, id: string) {
    const prisma = await this.getTenantClient(tenantId);
    const existing = await prisma.position.findUnique({
      where: { id },
      include: { employees: true },
    });
    if (!existing) {
      throw new NotFoundException(`Position with ID ${id} not found`);
    }

    if (existing.employees.length > 0) {
      throw new Error("Cannot delete position with assigned employees");
    }

    await prisma.position.delete({ where: { id } });
  }
}

