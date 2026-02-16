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
import { BOMService } from "./bom.service";
import { CreateBOMDto, UpdateBOMDto } from "./dto/bom.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";
import { TenantRequest } from "../common/middleware/tenant-context.middleware";

@ApiTags("BOM")
@Controller("bom")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BOMController {
  constructor(private readonly bomService: BOMService) {}

  @Post()
  @ApiOperation({ summary: "Create BOM" })
  @ApiResponse({ status: 201, description: "BOM created successfully" })
  async create(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Body() createDto: CreateBOMDto,
  ) {
    return this.bomService.create(
      tenantClient,
      createDto,
      req.tenantId,
      req.user?.id,
    );
  }

  @Get()
  @ApiOperation({ summary: "Get all BOMs" })
  @ApiQuery({ name: "productId", required: false })
  @ApiQuery({ name: "isActive", required: false })
  @ApiQuery({ name: "page", required: false })
  @ApiQuery({ name: "limit", required: false })
  @ApiResponse({ status: 200, description: "BOMs retrieved successfully" })
  async findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Query() query: any,
  ) {
    return this.bomService.findAll(tenantClient, req.tenantId, query);
  }

  @Get("validate/:productId")
  @ApiOperation({ summary: "Validate BOM for production" })
  @ApiParam({ name: "productId", description: "Product ID" })
  @ApiResponse({ status: 200, description: "BOM validation result" })
  async validateForProduction(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Param("productId") productId: string,
  ) {
    return this.bomService.validateForProduction(
      tenantClient,
      productId,
      req.tenantId,
    );
  }

  @Get(":id")
  @ApiOperation({ summary: "Get BOM by ID" })
  @ApiParam({ name: "id", description: "BOM ID" })
  @ApiResponse({ status: 200, description: "BOM retrieved successfully" })
  async findOne(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Param("id") id: string,
  ) {
    return this.bomService.findOne(tenantClient, id, req.tenantId);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update BOM" })
  @ApiParam({ name: "id", description: "BOM ID" })
  @ApiResponse({ status: 200, description: "BOM updated successfully" })
  async update(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Param("id") id: string,
    @Body() updateDto: UpdateBOMDto,
  ) {
    return this.bomService.update(tenantClient, id, updateDto, req.tenantId);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete BOM" })
  @ApiParam({ name: "id", description: "BOM ID" })
  @ApiResponse({ status: 200, description: "BOM deleted successfully" })
  async remove(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Param("id") id: string,
  ) {
    return this.bomService.remove(tenantClient, id, req.tenantId);
  }
}
