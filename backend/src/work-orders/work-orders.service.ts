import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { WorkOrdersRepository } from "./work-orders.repository";
import { CreateWorkOrderDto, UpdateWorkOrderDto } from "./dto/work-order.dto";
import { PrismaClient, WorkOrderStatus } from "@prisma/client";

@Injectable()
export class WorkOrdersService {
  constructor(private readonly workOrdersRepository: WorkOrdersRepository) {}

  async create(
    tenantClient: PrismaClient,
    createDto: CreateWorkOrderDto,
    tenantId: string,
  ) {
    // Validate production order exists
    const productionOrder = await tenantClient.productionOrder.findFirst({
      where: {
        id: createDto.productionOrderId,
        tenantId,
      },
    });

    if (!productionOrder) {
      throw new NotFoundException("Production order not found");
    }

    // Generate work order number if not provided
    const workOrderNumber =
      createDto.workOrderNumber ||
      (await this.generateWorkOrderNumber(tenantClient, tenantId));

    return this.workOrdersRepository.create(tenantClient, {
      workOrderNumber,
      productionOrderId: createDto.productionOrderId,
      title: createDto.title,
      description: createDto.description,
      status: createDto.status,
      priority: createDto.priority,
      scheduledStartDate: new Date(createDto.scheduledStartDate),
      scheduledEndDate: new Date(createDto.scheduledEndDate),
      assignedToId: createDto.assignedToId,
      notes: createDto.notes,
      tenantId,
    });
  }

  async findAll(tenantClient: PrismaClient, tenantId: string, filters: any) {
    return this.workOrdersRepository.findAll(tenantClient, tenantId, filters);
  }

  async findOne(tenantClient: PrismaClient, id: string, tenantId: string) {
    const workOrder = await this.workOrdersRepository.findOne(
      tenantClient,
      id,
      tenantId,
    );
    if (!workOrder) {
      throw new NotFoundException("Work order not found");
    }
    return workOrder;
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateDto: UpdateWorkOrderDto,
    tenantId: string,
  ) {
    const existing = await this.findOne(tenantClient, id, tenantId);

    // Validate status transitions
    if (
      updateDto.status &&
      !this.isValidStatusTransition(existing.status, updateDto.status)
    ) {
      throw new BadRequestException(
        `Invalid status transition from ${existing.status} to ${updateDto.status}`,
      );
    }

    const updateData: any = { ...updateDto };
    if (updateDto.scheduledStartDate) {
      updateData.scheduledStartDate = new Date(updateDto.scheduledStartDate);
    }
    if (updateDto.scheduledEndDate) {
      updateData.scheduledEndDate = new Date(updateDto.scheduledEndDate);
    }

    // Set actual dates based on status
    if (
      updateDto.status === WorkOrderStatus.IN_PROGRESS &&
      !existing.actualStartDate
    ) {
      updateData.actualStartDate = new Date();
    }
    if (
      updateDto.status === WorkOrderStatus.COMPLETED &&
      !existing.actualEndDate
    ) {
      updateData.actualEndDate = new Date();
    }

    return this.workOrdersRepository.update(
      tenantClient,
      id,
      updateData,
      tenantId,
    );
  }

  async remove(tenantClient: PrismaClient, id: string, tenantId: string) {
    const existing = await this.findOne(tenantClient, id, tenantId);

    // Only allow deletion of scheduled work orders
    if (existing.status !== WorkOrderStatus.SCHEDULED) {
      throw new BadRequestException("Can only delete scheduled work orders");
    }

    return this.workOrdersRepository.remove(tenantClient, id, tenantId);
  }

  async getSchedule(
    tenantClient: PrismaClient,
    tenantId: string,
    startDate?: string,
    endDate?: string,
  ) {
    return this.workOrdersRepository.getSchedule(
      tenantClient,
      tenantId,
      startDate,
      endDate,
    );
  }

  private async generateWorkOrderNumber(
    tenantClient: PrismaClient,
    tenantId: string,
  ): Promise<string> {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");

    const count = await tenantClient.workOrder.count({
      where: {
        tenantId,
        createdAt: {
          gte: new Date(year, date.getMonth(), 1),
          lt: new Date(year, date.getMonth() + 1, 1),
        },
      },
    });

    return `WO-${year}${month}-${String(count + 1).padStart(4, "0")}`;
  }

  private isValidStatusTransition(
    currentStatus: WorkOrderStatus,
    newStatus: WorkOrderStatus,
  ): boolean {
    const validTransitions = {
      [WorkOrderStatus.SCHEDULED]: [
        WorkOrderStatus.IN_PROGRESS,
        WorkOrderStatus.CANCELLED,
        WorkOrderStatus.ON_HOLD,
      ],
      [WorkOrderStatus.IN_PROGRESS]: [
        WorkOrderStatus.COMPLETED,
        WorkOrderStatus.CANCELLED,
        WorkOrderStatus.ON_HOLD,
      ],
      [WorkOrderStatus.ON_HOLD]: [
        WorkOrderStatus.SCHEDULED,
        WorkOrderStatus.IN_PROGRESS,
        WorkOrderStatus.CANCELLED,
      ],
      [WorkOrderStatus.COMPLETED]: [],
      [WorkOrderStatus.CANCELLED]: [],
    };

    return validTransitions[currentStatus]?.includes(newStatus) ?? false;
  }
}
