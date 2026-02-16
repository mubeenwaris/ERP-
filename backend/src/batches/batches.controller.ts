import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { BatchesService } from "./batches.service";
import { FilterBatchesDto } from "./dto/filter-batches.dto";
import { CreateBatchDto } from "./dto/create-batch.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../users/guards/permissions.guard";
import { RequirePermission } from "../users/decorators/permissions.decorator";
import { CurrentUser } from "../users/decorators/current-user.decorator";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";
import { BatchStatus } from "@prisma/client";

@ApiTags("Batches")
@Controller("batches")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class BatchesController {
  constructor(private readonly batchesService: BatchesService) {}

  @Post()
  @RequirePermission("stock.create")
  @ApiOperation({ summary: "Create a new batch" })
  @ApiResponse({ status: 201, description: "Batch created successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({
    status: 404,
    description: "Product, warehouse, or zone not found",
  })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createBatchDto: CreateBatchDto,
    @CurrentUser() user: any,
  ) {
    return this.batchesService.create(tenantClient, createBatchDto, user.id);
  }

  @Get()
  @RequirePermission("stock.read")
  @ApiOperation({ summary: "Get all batches with filters" })
  @ApiResponse({ status: 200, description: "Batches retrieved successfully" })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Query() filters: FilterBatchesDto,
  ) {
    return this.batchesService.findAll(tenantClient, filters);
  }

  @Get("expiring")
  @RequirePermission("stock.read")
  @ApiOperation({ summary: "Get batches expiring within X days" })
  @ApiResponse({
    status: 200,
    description: "Expiring batches retrieved successfully",
  })
  findExpiring(
    @TenantClient() tenantClient: PrismaClient,
    @Query("days") days?: string,
  ) {
    const daysNumber = days ? parseInt(days, 10) : 30;
    return this.batchesService.findExpiring(tenantClient, daysNumber);
  }

  @Get(":id")
  @RequirePermission("stock.read")
  @ApiOperation({ summary: "Get batch by ID" })
  @ApiResponse({ status: 200, description: "Batch retrieved successfully" })
  @ApiResponse({ status: 404, description: "Batch not found" })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param("id") id: string) {
    return this.batchesService.findOne(tenantClient, id);
  }

  @Patch(":id")
  @RequirePermission("stock.update")
  @ApiOperation({ summary: "Update batch (status, notes)" })
  @ApiResponse({ status: 200, description: "Batch updated successfully" })
  @ApiResponse({ status: 404, description: "Batch not found" })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() updateData: { status?: BatchStatus; notes?: string },
  ) {
    return this.batchesService.update(tenantClient, id, updateData);
  }
}
