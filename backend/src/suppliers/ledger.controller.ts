import { Controller, Get, Param, Query, UseGuards, Res } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { Response } from "express";
import { SupplierLedgerService } from "./ledger.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../users/guards/permissions.guard";
import { RequirePermission } from "../users/decorators/permissions.decorator";
import { LedgerQueryDto } from "./dto/ledger-query.dto";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";

@ApiTags("Supplier Ledger")
@Controller("suppliers")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class SupplierLedgerController {
  constructor(private readonly ledgerService: SupplierLedgerService) {}

  @Get(":id/ledger")
  @RequirePermission("suppliers.read")
  @ApiOperation({ summary: "Get supplier ledger with running balance" })
  @ApiResponse({
    status: 200,
    description: "Supplier ledger retrieved successfully",
  })
  @ApiResponse({ status: 404, description: "Supplier not found" })
  getSupplierLedger(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Query() queryDto: LedgerQueryDto,
  ) {
    return this.ledgerService.getSupplierLedger(tenantClient, id, queryDto);
  }

  @Get(":id/ledger/export/csv")
  @ApiOperation({ summary: "Export supplier ledger to CSV" })
  @ApiResponse({
    status: 200,
    description: "CSV export generated successfully",
  })
  async exportCsv(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Query() queryDto: LedgerQueryDto,
    @Res() res: Response,
  ) {
    const csvData = await this.ledgerService.exportToCsv(
      tenantClient,
      id,
      queryDto,
    );

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=supplier-${id}-ledger.csv`,
    );
    res.send(csvData);
  }

  @Get(":id/ledger/export/pdf")
  @ApiOperation({ summary: "Export supplier ledger to PDF" })
  @ApiResponse({
    status: 200,
    description: "PDF export generated successfully",
  })
  async exportPdf(
    @TenantClient() tenantClient: PrismaClient,
    @Param("id") id: string,
    @Query() queryDto: LedgerQueryDto,
    @Res() res: Response,
  ) {
    const pdfBuffer = await this.ledgerService.exportToPdf(
      tenantClient,
      id,
      queryDto,
    );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=supplier-${id}-ledger.pdf`,
    );
    res.send(pdfBuffer);
  }
}
