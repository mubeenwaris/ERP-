import { Injectable } from "@nestjs/common";

@Injectable()
export class LeaveTypesRepository {
  async create(tenantClient: any, data: any) {
    return tenantClient.leaveType.create({ data });
  }

  async update(tenantClient: any, id: string, data: any) {
    return tenantClient.leaveType.update({ where: { id }, data });
  }

  async findById(tenantClient: any, id: string) {
    return tenantClient.leaveType.findUnique({ where: { id } });
  }

  async findAll(tenantClient: any, tenantId: string) {
    return tenantClient.leaveType.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
  }

  async delete(tenantClient: any, id: string) {
    return tenantClient.leaveType.delete({ where: { id } });
  }
}

