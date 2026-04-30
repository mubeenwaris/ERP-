import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
  ApiSecurity,
} from "@nestjs/swagger";
import { ProductionOrdersService } from "./production-orders.service";
import {
  CreateProductionOrderDto,
  UpdateProductionOrderDto,
  ProductionOrderQueryDto,
  UpdateMaterialsListDto,
} from "./dto/production-order.dto";
import { ProductionOrderStatus } from "./dto/production-order.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";

@ApiTags("Production Orders")
@Controller("production-orders")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
@ApiSecurity("X-Tenant-Id")
export class ProductionOrdersController {
  constructor(
    private readonly productionOrdersService: ProductionOrdersService,
  ) {}

  @Post()
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Create a new production order" })
  @ApiResponse({
    status: 201,
    description: "Production order created successfully",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({
    status: 404,
    description: "Plant, product, or production line not found",
  })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createProductionOrderDto: CreateProductionOrderDto,
    @Request() req,
  ) {
    // #region agent log
    const fs = require("fs");
    const logPath =
      "c:\\Users\\Mubeen\\factory_distribution_system\\.cursor\\debug.log";
    const logEntry =
      JSON.stringify({
        location: "production-orders.controller.ts:create",
        message: "Controller received DTO after validation",
        data: {
          dto: createProductionOrderDto,
          dtoKeys: Object.keys(createProductionOrderDto || {}),
          hasTitle: !!createProductionOrderDto?.title,
          hasDescription: !!createProductionOrderDto?.description,
          hasProductId: !!createProductionOrderDto?.productId,
          hasQuantity: !!createProductionOrderDto?.quantity,
          hasPlantId: !!createProductionOrderDto?.plantId,
          hasPriority: !!createProductionOrderDto?.priority,
          hasScheduledStartDate: !!createProductionOrderDto?.scheduledStartDate,
          hasScheduledEndDate: !!createProductionOrderDto?.scheduledEndDate,
          tenantId: req.user?.tenantId,
          userId: req.user?.id,
        },
        timestamp: Date.now(),
        sessionId: "debug-session",
        runId: "run1",
        hypothesisId: "B",
      }) + "\n";
    try {
      fs.appendFileSync(logPath, logEntry);
    } catch (e) {}
    // #endregion
    return this.productionOrdersService.create(
      tenantClient,
      createProductionOrderDto,
      req.user.tenantId,
      req.user.id,
    );
  }

  @Get()
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Get all production orders" })
  @ApiResponse({
    status: 200,
    description: "Production orders retrieved successfully",
  })
  @ApiQuery({ name: "status", required: false, enum: ProductionOrderStatus })
  @ApiQuery({ name: "plantId", required: false, type: String })
  @ApiQuery({ name: "startDate", required: false, type: String })
  @ApiQuery({ name: "endDate", required: false, type: String })
  @ApiQuery({ name: "page", required: false, type: String })
  @ApiQuery({ name: "limit", required: false, type: String })
  findAll(@Query() query: ProductionOrderQueryDto, @Request() req) {
    return this.productionOrdersService.findAll(req.user.tenantId, query);
  }

  @Get("stats")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Get production statistics" })
  @ApiResponse({
    status: 200,
    description: "Production statistics retrieved successfully",
  })
  @ApiQuery({ name: "plantId", required: false, type: String })
  getStats(@Request() req, @Query("plantId") plantId?: string) {
    return this.productionOrdersService.getProductionStats(
      req.user.tenantId,
      plantId,
    );
  }

  @Get(":id")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Get a production order by ID" })
  @ApiResponse({
    status: 200,
    description: "Production order retrieved successfully",
  })
  @ApiResponse({ status: 404, description: "Production order not found" })
  @ApiParam({ name: "id", type: String })
  findOne(@Param("id") id: string, @Request() req) {
    return this.productionOrdersService.findOne(id, req.user.tenantId);
  }

  @Patch(":id")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Update a production order" })
  @ApiResponse({
    status: 200,
    description: "Production order updated successfully",
  })
  @ApiResponse({ status: 404, description: "Production order not found" })
  @ApiResponse({ status: 400, description: "Invalid status transition" })
  @ApiParam({ name: "id", type: String })
  update(
    @Param("id") id: string,
    @TenantClient() tenantClient: PrismaClient,
    @Body() updateProductionOrderDto: UpdateProductionOrderDto,
    @Request() req,
  ) {
    return this.productionOrdersService.update(
      tenantClient,
      id,
      updateProductionOrderDto,
      req.user.tenantId,
      req.user.id,
    );
  }

  @Patch(":id/materials")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Update production order materials" })
  @ApiResponse({
    status: 200,
    description: "Production order materials updated successfully",
  })
  @ApiResponse({ status: 404, description: "Production order not found" })
  @ApiParam({ name: "id", type: String })
  updateMaterials(
    @Param("id") id: string,
    @TenantClient() tenantClient: PrismaClient,
    @Body() updateDto: UpdateMaterialsListDto,
    @Request() req,
  ) {
    return this.productionOrdersService.updateMaterials(
      tenantClient,
      id,
      updateDto,
      req.user.tenantId,
      req.user.id,
    );
  }

  @Patch(":id/status")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Update production order status" })
  @ApiResponse({
    status: 200,
    description: "Production order status updated successfully",
  })
  @ApiResponse({ status: 404, description: "Production order not found" })
  @ApiResponse({ status: 400, description: "Invalid status transition" })
  @ApiParam({ name: "id", type: String })
  updateStatus(
    @Param("id") id: string,
    @TenantClient() tenantClient: PrismaClient,
    @Body("status") status: ProductionOrderStatus,
    @Request() req,
  ) {
    return this.productionOrdersService.updateStatus(
      tenantClient,
      id,
      status,
      req.user.tenantId,
      req.user.id,
    );
  }

  @Post(":id/start")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Start production" })
  @ApiResponse({ status: 200, description: "Production started successfully" })
  @ApiResponse({ status: 404, description: "Production order not found" })
  @ApiResponse({ status: 400, description: "Cannot start production order" })
  @ApiParam({ name: "id", type: String })
  startProduction(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.productionOrdersService.startProduction(
      tenantClient,
      id,
      req.user.tenantId,
      req.user.id,
    );
  }

  @Post(":id/cancel")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Cancel production order" })
  @ApiResponse({
    status: 200,
    description: "Production order cancelled successfully",
  })
  @ApiResponse({ status: 404, description: "Production order not found" })
  @ApiResponse({ status: 400, description: "Cannot cancel production order" })
  @ApiParam({ name: "id", type: String })
  cancelProduction(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.productionOrdersService.updateStatus(
      tenantClient,
      id,
      ProductionOrderStatus.CANCELLED,
      req.user.tenantId,
      req.user.id,
    );
  }

  @Post(":id/complete")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Complete production and create finished goods" })
  @ApiResponse({
    status: 200,
    description: "Production completed and FG created successfully",
  })
  @ApiResponse({ status: 404, description: "Production order not found" })
  @ApiResponse({ status: 400, description: "Cannot complete production order" })
  @ApiParam({ name: "id", type: String })
  async completeProduction(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body("completedQuantity") completedQuantity: number,
    @Request() req,
  ) {
    const result = await this.productionOrdersService.completeProduction(
      tenantClient,
      id,
      completedQuantity,
      req.user.id,
      req.user.tenantId,
    );

    return {
      success: true,
      message: `Production order completed. Finished goods will be created when Work Order is completed.`,
      data: result,
    };
  }

  @Delete(":id")
  @Roles("ADMIN")
  @ApiOperation({ summary: "Delete a production order" })
  @ApiResponse({
    status: 200,
    description: "Production order deleted successfully",
  })
  @ApiResponse({ status: 404, description: "Production order not found" })
  @ApiResponse({ status: 400, description: "Cannot delete production order" })
  @ApiParam({ name: "id", type: String })
  remove(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.productionOrdersService.remove(
      tenantClient,
      id,
      req.user.tenantId,
      req.user.id,
    );
  }
}
