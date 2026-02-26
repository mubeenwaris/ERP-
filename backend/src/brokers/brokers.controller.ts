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
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { BrokersService } from "./brokers.service";
import { CreateBrokerDto } from "./dto/create-broker.dto";
import { UpdateBrokerDto } from "./dto/update-broker.dto";
import { AssignProductsDto } from "./dto/assign-products.dto";
import { AssignTerritoriesDto } from "./dto/assign-territories.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";
import { PermissionsGuard } from "../users/guards/permissions.guard";
import { RequirePermission } from "../users/decorators/permissions.decorator";

@ApiTags("Brokers")
@Controller("brokers")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class BrokersController {
  constructor(private readonly brokersService: BrokersService) {}

  @Post()
  @RequirePermission("brokers.create")
  @ApiOperation({ summary: "Create a new broker" })
  @ApiResponse({ status: 201, description: "Broker created successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({
    status: 409,
    description: "Broker with this email already exists",
  })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createBrokerDto: CreateBrokerDto,
    @Request() req,
  ) {
    return this.brokersService.create(
      tenantClient,
      createBrokerDto,
      req.user.id,
    );
  }

  @Get()
  @RequirePermission("brokers.read")
  @ApiOperation({ summary: "Get all brokers with filters" })
  @ApiResponse({ status: 200, description: "Brokers retrieved successfully" })
  findAll(@TenantClient() tenantClient: PrismaClient, @Query() filters: any) {
    return this.brokersService.findAll(tenantClient, filters);
  }

  @Get("suggest")
  @RequirePermission("brokers.read")
  @ApiOperation({ summary: "Get suggested brokers for a product and area" })
  @ApiQuery({ name: "productId", description: "Product ID", required: true })
  @ApiQuery({
    name: "customerArea",
    description: "Customer area",
    required: false,
  })
  @ApiResponse({
    status: 200,
    description: "Suggested brokers retrieved successfully",
  })
  getSuggestedBroker(
    @TenantClient() tenantClient: PrismaClient,
    @Query("productId") productId: string,
    @Query("customerArea") customerArea?: string,
  ) {
    return this.brokersService.getSuggestedBroker(
      tenantClient,
      productId,
      customerArea,
    );
  }

  @Get("commissions")
  @RequirePermission("brokers.read")
  @ApiOperation({ summary: "Get all broker commissions with filters" })
  @ApiResponse({
    status: 200,
    description: "Commissions retrieved successfully",
  })
  getCommissions(
    @TenantClient() tenantClient: PrismaClient,
    @Query() filters: any,
  ) {
    return this.brokersService.getCommissions(tenantClient, filters);
  }

  @Get(":id")
  @RequirePermission("brokers.read")
  @ApiOperation({ summary: "Get broker by ID with details" })
  @ApiResponse({ status: 200, description: "Broker retrieved successfully" })
  @ApiResponse({ status: 404, description: "Broker not found" })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param("id") id: string) {
    return this.brokersService.findOne(tenantClient, id);
  }

  @Get(":id/performance")
  @RequirePermission("brokers.read")
  @ApiOperation({ summary: "Get broker performance metrics" })
  @ApiQuery({ name: "startDate", description: "Start date", required: false })
  @ApiQuery({ name: "endDate", description: "End date", required: false })
  @ApiResponse({
    status: 200,
    description: "Broker performance retrieved successfully",
  })
  @ApiResponse({ status: 404, description: "Broker not found" })
  getBrokerPerformance(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    return this.brokersService.getBrokerPerformance(
      tenantClient,
      id,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Patch(":id")
  @RequirePermission("brokers.update")
  @ApiOperation({ summary: "Update broker information" })
  @ApiResponse({ status: 200, description: "Broker updated successfully" })
  @ApiResponse({ status: 404, description: "Broker not found" })
  @ApiResponse({
    status: 409,
    description: "Broker with this email already exists",
  })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() updateBrokerDto: UpdateBrokerDto,
    @Request() req,
  ) {
    return this.brokersService.update(
      tenantClient,
      id,
      updateBrokerDto,
      req.user.id,
    );
  }

  @Delete(":id")
  @RequirePermission("brokers.delete")
  @ApiOperation({ summary: "Soft delete broker" })
  @ApiResponse({ status: 200, description: "Broker deleted successfully" })
  @ApiResponse({ status: 404, description: "Broker not found" })
  delete(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.brokersService.remove(tenantClient, id, req.user.id);
  }

  @Post(":id/products")
  @RequirePermission("brokers.update")
  @ApiOperation({ summary: "Assign products to broker" })
  @ApiResponse({ status: 200, description: "Products assigned successfully" })
  @ApiResponse({ status: 404, description: "Broker or product not found" })
  @ApiResponse({ status: 400, description: "Product is not a finished good" })
  assignProducts(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() assignProductsDto: AssignProductsDto,
    @Request() req,
  ) {
    return this.brokersService.assignProducts(
      tenantClient,
      id,
      assignProductsDto,
      req.user.id,
    );
  }

  @Post(":id/territories")
  @RequirePermission("brokers.update")
  @ApiOperation({ summary: "Assign territories to broker" })
  @ApiResponse({
    status: 200,
    description: "Territories assigned successfully",
  })
  @ApiResponse({ status: 404, description: "Broker not found" })
  assignTerritories(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() assignTerritoriesDto: AssignTerritoriesDto,
    @Request() req,
  ) {
    return this.brokersService.assignTerritories(
      tenantClient,
      id,
      assignTerritoriesDto,
      req.user.id,
    );
  }

  @Post("commissions/:id/approve")
  @RequirePermission("brokers.update")
  @ApiOperation({ summary: "Approve broker commission" })
  @ApiResponse({ status: 200, description: "Commission approved successfully" })
  @ApiResponse({ status: 404, description: "Commission not found" })
  approveCommission(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.brokersService.approveCommission(tenantClient, id, req.user.id);
  }

  @Post("commissions/:id/pay")
  @RequirePermission("brokers.update")
  @ApiOperation({ summary: "Pay broker commission" })
  @ApiResponse({ status: 200, description: "Commission paid successfully" })
  @ApiResponse({ status: 404, description: "Commission not found" })
  payCommission(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() body: { amount: number; paymentReference?: string },
    @Request() req,
  ) {
    const normalizedReference =
      body.paymentReference &&
      body.paymentReference.toString().trim().length > 0
        ? body.paymentReference
        : null;

    return this.brokersService.payCommission(
      tenantClient,
      id,
      body.amount,
      req.user.id,
      normalizedReference,
    );
  }
}
