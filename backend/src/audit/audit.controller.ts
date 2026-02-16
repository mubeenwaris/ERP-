import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { AuditService } from "./audit.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";
import { PermissionsGuard } from "../users/guards/permissions.guard";
import { RequirePermission } from "../users/decorators/permissions.decorator";

@ApiTags("Audit Logs")
@Controller("audit-logs")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @RequirePermission("audit.view")
  @ApiOperation({ summary: "Get all audit logs" })
  @ApiResponse({
    status: 200,
    description: "Audit logs retrieved successfully",
  })
  @ApiQuery({
    name: "userId",
    required: false,
    description: "Filter by user ID",
  })
  @ApiQuery({
    name: "entityName",
    required: false,
    description: "Filter by entity name",
  })
  @ApiQuery({
    name: "action",
    required: false,
    description: "Filter by action",
  })
  @ApiQuery({
    name: "limit",
    required: false,
    description: "Number of records to return",
    type: Number,
  })
  @ApiQuery({
    name: "offset",
    required: false,
    description: "Number of records to skip",
    type: Number,
  })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Query("userId") userId?: string,
    @Query("entityName") entityName?: string,
    @Query("action") action?: string,
    @Query("limit") limit?: string,
    @Query("offset") offset?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 100;
    const offsetNum = offset ? parseInt(offset, 10) : 0;
    return this.auditService.findAll(
      tenantClient,
      userId,
      entityName,
      action,
      limitNum,
      offsetNum,
    );
  }

  @Get("summary")
  @RequirePermission("audit.view")
  @ApiOperation({ summary: "Get audit summary" })
  @ApiResponse({
    status: 200,
    description: "Audit summary retrieved successfully",
  })
  getSummary(@TenantClient() tenantClient: PrismaClient) {
    return this.auditService.getAuditSummary(tenantClient);
  }
}
