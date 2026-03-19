import { Injectable } from "@nestjs/common";

@Injectable()
export class SalaryStructuresRepository {
  async create(prisma: any, data: any) {
    return prisma.salaryStructure.create({ data });
  }

  async update(prisma: any, id: string, data: any) {
    return prisma.salaryStructure.update({ where: { id }, data });
  }

  async findById(prisma: any, id: string) {
    return prisma.salaryStructure.findUnique({
      where: { id },
      include: { components: true, employee: true },
    });
  }

  async list(prisma: any, tenantId: string, where: any = {}) {
    return prisma.salaryStructure.findMany({
      where: { tenantId, ...where },
      include: { components: true, employee: true },
      orderBy: { effectiveFrom: "desc" },
    });
  }

  async replaceComponents(prisma: any, structureId: string, rows: any[]) {
    await prisma.salaryStructureComponent.deleteMany({ where: { structureId } });
    if (rows.length > 0) {
      await prisma.salaryStructureComponent.createMany({ data: rows });
    }
  }
}

