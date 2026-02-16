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
import { CustomersService } from "./customers.service";
import { CreateCustomerDto } from "./dto/create-customer.dto";
import { UpdateCustomerDto } from "./dto/update-customer.dto";
import { CustomerFiltersDto } from "./dto/customer-filters.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";
import { PermissionsGuard } from "../users/guards/permissions.guard";
import { RequirePermission } from "../users/decorators/permissions.decorator";

@ApiTags("Customers")
@Controller("customers")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @RequirePermission("customers.create")
  @ApiOperation({ summary: "Create a new customer" })
  @ApiResponse({ status: 201, description: "Customer created successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({
    status: 409,
    description: "Customer with this email already exists",
  })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createCustomerDto: CreateCustomerDto,
    @Request() req,
  ) {
    return this.customersService.create(
      tenantClient,
      createCustomerDto,
      req.user.id,
    );
  }

  @Get()
  @RequirePermission("customers.read")
  @ApiOperation({ summary: "Get all customers with pagination and filters" })
  @ApiResponse({ status: 200, description: "Customers retrieved successfully" })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Query() filters: CustomerFiltersDto,
  ) {
    return this.customersService.findAll(tenantClient, filters);
  }

  @Get("deleted")
  @RequirePermission("customers.read")
  @ApiOperation({ summary: "Get all soft deleted customers" })
  @ApiResponse({
    status: 200,
    description: "Deleted customers retrieved successfully",
  })
  findDeleted(@TenantClient() tenantClient: PrismaClient) {
    return this.customersService.findDeleted(tenantClient);
  }

  @Get("search")
  @RequirePermission("customers.read")
  @ApiOperation({
    summary: "Quick search customers by name, email, phone, or customer number",
  })
  @ApiQuery({ name: "q", description: "Search query", example: "John" })
  @ApiResponse({ status: 200, description: "Search results" })
  search(
    @TenantClient() tenantClient: PrismaClient,
    @Query("q") query: string,
  ) {
    return this.customersService.searchCustomers(tenantClient, query);
  }

  @Get("ledger-overview")
  @RequirePermission("customers.read")
  @ApiOperation({ summary: "Get all customers with their ledger summaries" })
  @ApiQuery({
    name: "search",
    description: "Search customers by name, email, or phone",
    required: false,
  })
  @ApiResponse({
    status: 200,
    description: "Customer ledger overview retrieved successfully",
  })
  getLedgerOverview(
    @TenantClient() tenantClient: PrismaClient,
    @Query("search") search?: string,
  ) {
    return this.customersService.getLedgerOverview(tenantClient, search);
  }

  @Get(":id")
  @RequirePermission("customers.read")
  @ApiOperation({ summary: "Get customer by ID with purchase history" })
  @ApiResponse({ status: 200, description: "Customer retrieved successfully" })
  @ApiResponse({ status: 404, description: "Customer not found" })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param("id") id: string) {
    return this.customersService.findOne(tenantClient, id);
  }

  @Get(":id/sales")
  @RequirePermission("customers.read")
  @ApiOperation({ summary: "Get customer purchase history" })
  @ApiResponse({
    status: 200,
    description: "Purchase history retrieved successfully",
  })
  @ApiResponse({ status: 404, description: "Customer not found" })
  getCustomerSales(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
  ) {
    return this.customersService.findOne(tenantClient, id);
  }

  @Get(":id/stats")
  @RequirePermission("customers.read")
  @ApiOperation({ summary: "Get customer statistics" })
  @ApiResponse({
    status: 200,
    description: "Customer statistics retrieved successfully",
  })
  @ApiResponse({ status: 404, description: "Customer not found" })
  getCustomerStats(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
  ) {
    return this.customersService.getCustomerStats(tenantClient, id);
  }

  @Patch(":id")
  @RequirePermission("customers.update")
  @ApiOperation({ summary: "Update customer information" })
  @ApiResponse({ status: 200, description: "Customer updated successfully" })
  @ApiResponse({ status: 404, description: "Customer not found" })
  @ApiResponse({
    status: 409,
    description: "Customer with this email already exists",
  })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @Request() req,
  ) {
    return this.customersService.update(
      tenantClient,
      id,
      updateCustomerDto,
      req.user.id,
    );
  }

  @Patch(":id/loyalty-points")
  @RequirePermission("customers.update")
  @ApiOperation({ summary: "Update customer loyalty points" })
  @ApiResponse({
    status: 200,
    description: "Loyalty points updated successfully",
  })
  @ApiResponse({ status: 404, description: "Customer not found" })
  updateLoyaltyPoints(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() body: { points: number; action: "ADD" | "SUBTRACT" },
    @Request() req,
  ) {
    return this.customersService.updateLoyaltyPoints(
      tenantClient,
      id,
      body.points,
      body.action,
      req.user.id,
    );
  }

  @Delete(":id")
  @RequirePermission("customers.delete")
  @ApiOperation({ summary: "Soft delete customer (set inactive)" })
  @ApiResponse({ status: 200, description: "Customer deleted successfully" })
  @ApiResponse({ status: 404, description: "Customer not found" })
  delete(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.customersService.delete(tenantClient, id, req.user.id);
  }

  @Patch(":id/restore")
  @RequirePermission("customers.update")
  @ApiOperation({ summary: "Restore a soft deleted customer" })
  @ApiResponse({ status: 200, description: "Customer restored successfully" })
  @ApiResponse({ status: 404, description: "Customer not found" })
  restore(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.customersService.restore(tenantClient, id, req.user.id);
  }

  @Delete(":id/permanent")
  @RequirePermission("customers.delete")
  @ApiOperation({ summary: "Permanently delete a customer" })
  @ApiResponse({
    status: 200,
    description: "Customer permanently deleted successfully",
  })
  @ApiResponse({ status: 404, description: "Customer not found" })
  permanentDelete(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Request() req,
  ) {
    return this.customersService.permanentDelete(tenantClient, id, req.user.id);
  }
}
