import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { ReorderService } from "./reorder.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";

@ApiTags("Reorder Alerts")
@Controller("reorder")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReorderController {
  constructor(private readonly reorderService: ReorderService) {}

  @Get("alerts")
  @ApiOperation({ summary: "Get all reorder alerts" })
  @ApiResponse({
    status: 200,
    description: "Reorder alerts retrieved successfully",
  })
  getAlerts(@TenantClient() tenantClient: PrismaClient) {
    return this.reorderService.getReorderAlerts(tenantClient);
  }

  @Get("summary")
  @ApiOperation({ summary: "Get reorder summary" })
  @ApiResponse({
    status: 200,
    description: "Reorder summary retrieved successfully",
  })
  getSummary(@TenantClient() tenantClient: PrismaClient) {
    return this.reorderService.getReorderSummary(tenantClient);
  }

  @Get("suggestions/:productId")
  @ApiOperation({ summary: "Get reorder suggestions for a product" })
  @ApiResponse({
    status: 200,
    description: "Reorder suggestions retrieved successfully",
  })
  @ApiResponse({ status: 404, description: "Product not found" })
  getSuggestions(
    @TenantClient() tenantClient: PrismaClient,
    @Param("productId") productId: string,
  ) {
    return this.reorderService.getReorderSuggestions(tenantClient, productId);
  }
}
