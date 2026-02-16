import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  Req,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { UOMsService } from "./uoms.service";
import { CreateUOMDto } from "./dto/create-uom.dto";
import { UpdateUOMDto } from "./dto/update-uom.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../users/guards/permissions.guard";
import { RequirePermission } from "../users/decorators/permissions.decorator";
import { PaginationDto } from "../common/dto/pagination.dto";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";

@ApiTags("UOMs")
@Controller("uoms")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class UOMsController {
  constructor(private readonly uomsService: UOMsService) {}

  @Post()
  @RequirePermission("uoms.create")
  @ApiOperation({ summary: "Create a new UOM" })
  @ApiResponse({ status: 201, description: "UOM created successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({
    status: 409,
    description: "UOM with this symbol already exists",
  })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createUOMDto: CreateUOMDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.uomsService.create(tenantClient, createUOMDto, userId);
  }

  @Get()
  @RequirePermission("uoms.read")
  @ApiOperation({ summary: "Get all UOMs" })
  @ApiResponse({ status: 200, description: "UOMs retrieved successfully" })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.uomsService.findAll(tenantClient, paginationDto);
  }

  @Get(":id")
  @RequirePermission("uoms.read")
  @ApiOperation({ summary: "Get UOM by ID" })
  @ApiResponse({ status: 200, description: "UOM retrieved successfully" })
  @ApiResponse({ status: 404, description: "UOM not found" })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param("id") id: string) {
    return this.uomsService.findOne(tenantClient, id);
  }

  @Patch(":id")
  @RequirePermission("uoms.update")
  @ApiOperation({ summary: "Update UOM" })
  @ApiResponse({ status: 200, description: "UOM updated successfully" })
  @ApiResponse({ status: 404, description: "UOM not found" })
  @ApiResponse({
    status: 409,
    description: "UOM with this symbol already exists",
  })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() updateUOMDto: UpdateUOMDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.uomsService.update(tenantClient, id, updateUOMDto, userId);
  }

  @Delete(":id")
  @RequirePermission("uoms.delete")
  @ApiOperation({ summary: "Delete UOM" })
  @ApiResponse({ status: 200, description: "UOM deleted successfully" })
  @ApiResponse({ status: 404, description: "UOM not found" })
  @ApiResponse({
    status: 409,
    description: "Cannot delete UOM that is being used by products",
  })
  remove(@TenantClient() tenantClient: PrismaClient, @Param("id") id: string) {
    return this.uomsService.remove(tenantClient, id);
  }

  @Delete("bulk")
  @RequirePermission("uoms.delete")
  @ApiOperation({ summary: "Bulk delete UOMs" })
  @ApiResponse({ status: 200, description: "UOMs deleted successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 409, description: "Some UOMs cannot be deleted" })
  bulkDelete(
    @TenantClient() tenantClient: PrismaClient,
    @Body() bulkDeleteDto: { ids: string[] },
  ) {
    return this.uomsService.bulkDelete(tenantClient, bulkDeleteDto.ids);
  }

  @Patch(":id/toggle-active")
  @RequirePermission("uoms.update")
  @ApiOperation({ summary: "Toggle UOM active status" })
  @ApiResponse({ status: 200, description: "UOM status toggled successfully" })
  @ApiResponse({ status: 404, description: "UOM not found" })
  toggleActive(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.uomsService.toggleActive(tenantClient, id, userId);
  }
}
