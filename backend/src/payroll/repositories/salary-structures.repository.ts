import { Injectable } from "@nestjs/common";

@Injectable()
export class SalaryStructuresRepository {
  private async withRelations(prisma: any, structure: any) {
    if (!structure) return null;

    const [components, employee] = await Promise.all([
      prisma.salaryStructureComponent.findMany({
        where: { structureId: structure.id },
        orderBy: { createdAt: "asc" },
      }),
      structure.employeeId
        ? prisma.employee.findUnique({ where: { id: structure.employeeId } })
        : Promise.resolve(null),
    ]);

    return { ...structure, components, employee };
  }

  async create(prisma: any, data: any) {
    return prisma.salaryStructure.create({ data });
  }

  async update(prisma: any, id: string, data: any) {
    return prisma.salaryStructure.update({ where: { id }, data });
  }

  async findById(prisma: any, id: string) {
    const structure = await prisma.salaryStructure.findUnique({ where: { id } });
    return this.withRelations(prisma, structure);
  }

  async list(prisma: any, tenantId: string, where: any = {}) {
    const structures = await prisma.salaryStructure.findMany({
      where: { tenantId, ...where },
      orderBy: { effectiveFrom: "desc" },
    });
    if (!structures.length) return [];
    return Promise.all(structures.map((s: any) => this.withRelations(prisma, s)));
  }

  async replaceComponents(prisma: any, structureId: string, rows: any[]) {
    await prisma.salaryStructureComponent.deleteMany({ where: { structureId } });
    if (rows.length > 0) {
      await prisma.salaryStructureComponent.createMany({ data: rows });
    }
  }
}

