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
  ApiQuery,
} from "@nestjs/swagger";
import { LocationsService } from "./locations.service";
import { CreateLocationDto } from "./dto/create-location.dto";
import { UpdateLocationDto } from "./dto/update-location.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PaginationDto } from "../common/dto/pagination.dto";
import { LocationsQueryDto } from "./dto/locations-query.dto";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";
import { PermissionsGuard } from "../users/guards/permissions.guard";
import { RequirePermission } from "../users/decorators/permissions.decorator";

@ApiTags("Locations")
@Controller("locations")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Post()
  @RequirePermission("locations.create")
  @ApiOperation({ summary: "Create a new location" })
  @ApiResponse({ status: 201, description: "Location created successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({
    status: 409,
    description: "Location with this name already exists",
  })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createLocationDto: CreateLocationDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.locationsService.create(
      tenantClient,
      createLocationDto,
      userId,
    );
  }

  @Get()
  @RequirePermission("locations.read")
  @ApiOperation({ summary: "Get all locations" })
  @ApiResponse({ status: 200, description: "Locations retrieved successfully" })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Query() queryDto: LocationsQueryDto,
  ) {
    const { page, limit, search } = queryDto;
    const paginationDto = { page, limit };
    return this.locationsService.findAll(tenantClient, paginationDto, search);
  }

  @Get("pos")
  @RequirePermission("locations.read")
  @ApiOperation({ summary: "Get locations optimized for POS" })
  @ApiResponse({
    status: 200,
    description: "Locations retrieved successfully for POS",
  })
  findAllForPOS(@TenantClient() tenantClient: PrismaClient) {
    return this.locationsService.findAllForPOS(tenantClient);
  }

  @Get(":id")
  @RequirePermission("locations.read")
  @ApiOperation({ summary: "Get location by ID" })
  @ApiResponse({ status: 200, description: "Location retrieved successfully" })
  @ApiResponse({ status: 404, description: "Location not found" })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param("id") id: string) {
    return this.locationsService.findOne(tenantClient, id);
  }

  @Patch(":id")
  @RequirePermission("locations.update")
  @ApiOperation({ summary: "Update location" })
  @ApiResponse({ status: 200, description: "Location updated successfully" })
  @ApiResponse({ status: 404, description: "Location not found" })
  @ApiResponse({
    status: 409,
    description: "Location with this name already exists",
  })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Body() updateLocationDto: UpdateLocationDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.locationsService.update(
      tenantClient,
      id,
      updateLocationDto,
      userId,
    );
  }

  @Delete(":id")
  @RequirePermission("locations.delete")
  @ApiOperation({ summary: "Delete location" })
  @ApiResponse({ status: 200, description: "Location deleted successfully" })
  @ApiResponse({ status: 404, description: "Location not found" })
  @ApiResponse({
    status: 409,
    description: "Cannot delete location with existing stock",
  })
  remove(@TenantClient() tenantClient: PrismaClient, @Param("id") id: string) {
    return this.locationsService.remove(tenantClient, id);
  }

  @Delete("bulk")
  @RequirePermission("locations.delete")
  @ApiOperation({ summary: "Bulk delete locations" })
  @ApiResponse({ status: 200, description: "Locations deleted successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 409, description: "Some locations cannot be deleted" })
  bulkDelete(
    @TenantClient() tenantClient: PrismaClient,
    @Body() bulkDeleteDto: { ids: string[] },
  ) {
    return this.locationsService.bulkDelete(tenantClient, bulkDeleteDto.ids);
  }
}
