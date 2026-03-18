import { Injectable } from "@nestjs/common";

@Injectable()
export class ShiftsRepository {
  async create(tenantClient: any, data: any) {
    return tenantClient.shift.create({ data });
  }

  async update(tenantClient: any, id: string, data: any) {
    return tenantClient.shift.update({ where: { id }, data });
  }

  async findAll(tenantClient: any, tenantId: string) {
    return tenantClient.shift.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(tenantClient: any, id: string) {
    return tenantClient.shift.findUnique({ where: { id } });
  }

  async delete(tenantClient: any, id: string) {
    return tenantClient.shift.delete({ where: { id } });
  }
}

