import { Controller, Get, Query, UseGuards, Req } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { DashboardService } from "./dashboard.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";
import { TenantRequest } from "../common/middleware/tenant-context.middleware";

@ApiTags("Dashboard")
@Controller("dashboard")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @ApiOperation({ summary: "Get dashboard metrics" })
  @ApiResponse({
    status: 200,
    description: "Dashboard metrics retrieved successfully",
  })
  async getDashboard(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
  ) {
    const metrics = await this.dashboardService.getDashboardMetrics(
      tenantClient,
      req.tenantId,
    );
    return metrics;
  }

  @Get("factory")
  @ApiOperation({ summary: "Get factory dashboard metrics" })
  @ApiQuery({
    name: "plantId",
    required: false,
    description: "Filter by plant ID",
  })
  @ApiResponse({
    status: 200,
    description: "Factory dashboard metrics retrieved successfully",
  })
  async getFactoryDashboard(
    @TenantClient() tenantClient: PrismaClient,
    @Req() req: TenantRequest,
    @Query("plantId") plantId?: string,
  ) {
    const metrics = await this.dashboardService.getFactoryDashboardMetrics(
      tenantClient,
      req.tenantId,
      plantId,
    );
    return metrics;
  }
}
