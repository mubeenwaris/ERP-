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
} from "@nestjs/swagger";
import { FactoryReceivingService } from "./factory-receiving.service";
import {
  CreateFactoryReceivingDto,
  UpdateFactoryReceivingDto,
  FactoryReceivingQueryDto,
  CreateQualityInspectionDto,
} from "./dto/factory-receiving.dto";
import { ReceivingStatus } from "./dto/factory-receiving.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";

@ApiTags("Factory Receiving")
@Controller("factory-receiving")
@UseGuards(JwtAuthGuard, RolesGuard)
export class FactoryReceivingController {
  constructor(
    private readonly factoryReceivingService: FactoryReceivingService,
  ) {}

  @Post()
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Create a new factory receiving" })
  @ApiResponse({
    status: 201,
    description: "Factory receiving created successfully",
  })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({
    status: 404,
    description: "Warehouse, purchase order, or supplier not found",
  })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createFactoryReceivingDto: CreateFactoryReceivingDto,
    @Request() req,
  ) {
    return this.factoryReceivingService.create(
      tenantClient,
      createFactoryReceivingDto,
      req.user.tenantId,
      req.user.id,
    );
  }

  @Get()
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Get all factory receiving records" })
  @ApiResponse({
    status: 200,
    description: "Factory receiving records retrieved successfully",
  })
  @ApiQuery({ name: "status", required: false, enum: ReceivingStatus })
  @ApiQuery({ name: "receivingType", required: false, type: String })
  @ApiQuery({ name: "warehouseId", required: false, type: String })
  @ApiQuery({ name: "supplierId", required: false, type: String })
  @ApiQuery({ name: "startDate", required: false, type: String })
  @ApiQuery({ name: "endDate", required: false, type: String })
  @ApiQuery({ name: "page", required: false, type: String })
  @ApiQuery({ name: "limit", required: false, type: String })
  findAll(@Query() query: FactoryReceivingQueryDto, @Request() req) {
    return this.factoryReceivingService.findAll(req.user.tenantId, query);
  }

  @Get("stats")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Get factory receiving statistics" })
  @ApiResponse({
    status: 200,
    description: "Factory receiving statistics retrieved successfully",
  })
  @ApiQuery({ name: "warehouseId", required: false, type: String })
  getStats(@Request() req, @Query("warehouseId") warehouseId?: string) {
    return this.factoryReceivingService.getFactoryReceivingStats(
      req.user.tenantId,
      warehouseId,
    );
  }

  @Get("pending-inspections")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Get pending inspections" })
  @ApiResponse({
    status: 200,
    description: "Pending inspections retrieved successfully",
  })
  getPendingInspections(@Request() req) {
    return this.factoryReceivingService.getPendingInspections(
      req.user.tenantId,
    );
  }

  @Get(":id")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Get a factory receiving record by ID" })
  @ApiResponse({
    status: 200,
    description: "Factory receiving record retrieved successfully",
  })
  @ApiResponse({ status: 404, description: "Factory receiving not found" })
  @ApiParam({ name: "id", type: String })
  findOne(@Param("id") id: string, @Request() req) {
    return this.factoryReceivingService.findOne(id, req.user.tenantId);
  }

  @Patch(":id")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Update a factory receiving record" })
  @ApiResponse({
    status: 200,
    description: "Factory receiving record updated successfully",
  })
  @ApiResponse({ status: 404, description: "Factory receiving not found" })
  @ApiResponse({ status: 400, description: "Invalid status transition" })
  @ApiParam({ name: "id", type: String })
  update(
    @Param("id") id: string,
    @TenantClient() tenantClient: PrismaClient,
    @Body() updateFactoryReceivingDto: UpdateFactoryReceivingDto,
    @Request() req,
  ) {
    return this.factoryReceivingService.update(
      tenantClient,
      id,
      updateFactoryReceivingDto,
      req.user.tenantId,
      req.user.id,
    );
  }

  @Patch(":id/start-inspection")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Start inspection" })
  @ApiResponse({ status: 200, description: "Inspection started successfully" })
  @ApiResponse({ status: 404, description: "Factory receiving not found" })
  @ApiResponse({ status: 400, description: "Cannot start inspection" })
  @ApiParam({ name: "id", type: String })
  startInspection(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body("comments") comments: string,
    @Request() req,
  ) {
    return this.factoryReceivingService.startInspection(
      tenantClient,
      id,
      req.user.id,
      comments,
      req.user.tenantId,
    );
  }

  @Patch(":id/approve")
  @Roles("ADMIN", "MANAGER")
  @ApiOperation({ summary: "Approve factory receiving" })
  @ApiResponse({
    status: 200,
    description: "Factory receiving approved successfully",
  })
  @ApiResponse({ status: 404, description: "Factory receiving not found" })
  @ApiResponse({ status: 400, description: "Cannot approve factory receiving" })
  @ApiParam({ name: "id", type: String })
  approve(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body("comments") comments: string,
    @Request() req,
  ) {
    return this.factoryReceivingService.approveReceiving(
      tenantClient,
      id,
      req.user.id,
      comments,
      req.user.tenantId,
    );
  }

  @Patch(":id/reject")
  @Roles("ADMIN", "MANAGER")
  @ApiOperation({ summary: "Reject factory receiving" })
  @ApiResponse({
    status: 200,
    description: "Factory receiving rejected successfully",
  })
  @ApiResponse({ status: 404, description: "Factory receiving not found" })
  @ApiResponse({ status: 400, description: "Cannot reject factory receiving" })
  @ApiParam({ name: "id", type: String })
  reject(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body("comments") comments: string,
    @Request() req,
  ) {
    return this.factoryReceivingService.rejectReceiving(
      tenantClient,
      id,
      req.user.id,
      comments,
      req.user.tenantId,
    );
  }

  @Patch(":id/quarantine")
  @Roles("ADMIN", "MANAGER")
  @ApiOperation({ summary: "Quarantine factory receiving" })
  @ApiResponse({
    status: 200,
    description: "Factory receiving quarantined successfully",
  })
  @ApiResponse({ status: 404, description: "Factory receiving not found" })
  @ApiResponse({
    status: 400,
    description: "Cannot quarantine factory receiving",
  })
  @ApiParam({ name: "id", type: String })
  quarantine(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body("comments") comments: string,
    @Request() req,
  ) {
    return this.factoryReceivingService.quarantineReceiving(
      tenantClient,
      id,
      req.user.id,
      comments,
      req.user.tenantId,
    );
  }

  @Patch(":id/complete")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Complete factory receiving" })
  @ApiResponse({
    status: 200,
    description: "Factory receiving completed successfully",
  })
  @ApiResponse({ status: 404, description: "Factory receiving not found" })
  @ApiResponse({
    status: 400,
    description: "Cannot complete factory receiving",
  })
  @ApiParam({ name: "id", type: String })
  complete(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.factoryReceivingService.completeReceiving(
      tenantClient,
      id,
      req.user.id,
      req.user.tenantId,
    );
  }

  @Patch(":id/status")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Update factory receiving status" })
  @ApiResponse({
    status: 200,
    description: "Factory receiving status updated successfully",
  })
  @ApiResponse({ status: 404, description: "Factory receiving not found" })
  @ApiResponse({ status: 400, description: "Invalid status transition" })
  @ApiParam({ name: "id", type: String })
  updateStatus(
    @Param("id") id: string,
    @TenantClient() tenantClient: PrismaClient,
    @Body("status") status: ReceivingStatus,
    @Request() req,
  ) {
    return this.factoryReceivingService.update(
      tenantClient,
      id,
      { status },
      req.user.tenantId,
      req.user.id,
    );
  }

  @Post(":id/quality-inspection")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({ summary: "Create quality inspection" })
  @ApiResponse({
    status: 201,
    description: "Quality inspection created successfully",
  })
  @ApiResponse({ status: 404, description: "Factory receiving item not found" })
  @ApiParam({ name: "id", type: String })
  createQualityInspection(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() createDto: CreateQualityInspectionDto,
    @Request() req,
  ) {
    return this.factoryReceivingService.createQualityInspection(
      tenantClient,
      createDto,
      req.user.tenantId,
      req.user.id,
    );
  }

  @Post(":id/check-status")
  @Roles("ADMIN", "STAFF")
  @ApiOperation({
    summary: "Check and update receiving status based on quality inspections",
  })
  @ApiResponse({
    status: 200,
    description: "Receiving status checked and updated if needed",
  })
  @ApiResponse({ status: 404, description: "Factory receiving not found" })
  @ApiParam({ name: "id", type: String })
  checkStatus(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.factoryReceivingService.checkAndUpdateReceivingStatus(
      tenantClient,
      id,
      req.user.tenantId,
      req.user.id,
    );
  }

  @Delete(":id")
  @Roles("ADMIN")
  @ApiOperation({ summary: "Delete a factory receiving record" })
  @ApiResponse({
    status: 200,
    description: "Factory receiving record deleted successfully",
  })
  @ApiResponse({ status: 404, description: "Factory receiving not found" })
  @ApiResponse({ status: 400, description: "Cannot delete factory receiving" })
  @ApiParam({ name: "id", type: String })
  remove(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.factoryReceivingService.remove(
      tenantClient,
      id,
      req.user.tenantId,
      req.user.id,
    );
  }
}
