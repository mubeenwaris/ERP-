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
  Req,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from "@nestjs/swagger";
import { WasteManagementService } from "./waste-management.service";
import {
  CreateWasteManagementDto,
  UpdateWasteManagementDto,
} from "./dto/waste-management.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";
import { TenantRequest } from "../common/middleware/tenant-context.middleware";

@ApiTags("Waste Management")
@Controller("waste-management")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class WasteManagementController {
  constructor(
    private readonly wasteManagementService: WasteManagementService,
  ) {}

  @Post()
  @ApiOperation({ summary: "Create waste record" })
  @ApiResponse({
    status: 201,
    description: "Waste record created successfully",
  })
  async create(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Body() createDto: CreateWasteManagementDto,
  ) {
    return this.wasteManagementService.create(
      tenantClient,
      createDto,
      req.tenantId,
      req.user?.id,
    );
  }

  @Get()
  @ApiOperation({ summary: "Get all waste records" })
  @ApiQuery({ name: "wasteType", required: false })
  @ApiQuery({ name: "productId", required: false })
  @ApiQuery({ name: "plantId", required: false })
  @ApiQuery({ name: "warehouseId", required: false })
  @ApiQuery({ name: "sourceType", required: false })
  @ApiQuery({ name: "startDate", required: false })
  @ApiQuery({ name: "endDate", required: false })
  @ApiQuery({ name: "page", required: false })
  @ApiQuery({ name: "limit", required: false })
  @ApiResponse({
    status: 200,
    description: "Waste records retrieved successfully",
  })
  async findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Query() query: any,
  ) {
    return this.wasteManagementService.findAll(
      tenantClient,
      req.tenantId,
      query,
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Get waste record by ID" })
  @ApiParam({ name: "id", description: "Waste record ID" })
  @ApiResponse({
    status: 200,
    description: "Waste record retrieved successfully",
  })
  async findOne(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Param("id") id: string,
  ) {
    return this.wasteManagementService.findOne(tenantClient, id, req.tenantId);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update waste record" })
  @ApiParam({ name: "id", description: "Waste record ID" })
  @ApiResponse({
    status: 200,
    description: "Waste record updated successfully",
  })
  async update(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Param("id") id: string,
    @Body() updateDto: UpdateWasteManagementDto,
  ) {
    return this.wasteManagementService.update(
      tenantClient,
      id,
      updateDto,
      req.tenantId,
    );
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete waste record" })
  @ApiParam({ name: "id", description: "Waste record ID" })
  @ApiResponse({
    status: 200,
    description: "Waste record deleted successfully",
  })
  async remove(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Param("id") id: string,
  ) {
    return this.wasteManagementService.remove(tenantClient, id, req.tenantId);
  }
}
