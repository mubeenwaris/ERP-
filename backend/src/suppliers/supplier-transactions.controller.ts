import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { SupplierTransactionsService } from "./supplier-transactions.service";
import { CreateSupplierTransactionDto } from "./dto/create-supplier-transaction.dto";
import { UpdateSupplierTransactionDto } from "./dto/update-supplier-transaction.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { PermissionsGuard } from "../users/guards/permissions.guard";
import { RequirePermission } from "../users/decorators/permissions.decorator";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";

@ApiTags("Supplier Transactions")
@Controller("suppliers/:supplierId/transactions")
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class SupplierTransactionsController {
  constructor(
    private readonly transactionsService: SupplierTransactionsService,
  ) {}

  @Post()
  @RequirePermission("suppliers.update")
  @ApiOperation({ summary: "Create a manual supplier transaction" })
  @ApiResponse({ status: 201, description: "Transaction created successfully" })
  @ApiResponse({ status: 404, description: "Supplier not found" })
  @ApiResponse({ status: 400, description: "Bad request" })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Param("supplierId") supplierId: string,
    @Body() createDto: CreateSupplierTransactionDto,
    @Req() req: any,
  ) {
    const userId = req.user?.id;
    return this.transactionsService.create(
      tenantClient,
      supplierId,
      createDto,
      userId,
    );
  }

  @Get()
  @RequirePermission("suppliers.read")
  @ApiOperation({ summary: "Get all transactions for a supplier" })
  @ApiResponse({
    status: 200,
    description: "Transactions retrieved successfully",
  })
  @ApiResponse({ status: 404, description: "Supplier not found" })
  findAll(
    @TenantClient() tenantClient: PrismaClient,
    @Param("supplierId") supplierId: string,
  ) {
    return this.transactionsService.findAll(tenantClient, supplierId);
  }

  @Get(":id")
  @RequirePermission("suppliers.read")
  @ApiOperation({ summary: "Get a specific transaction" })
  @ApiResponse({
    status: 200,
    description: "Transaction retrieved successfully",
  })
  @ApiResponse({ status: 404, description: "Transaction not found" })
  findOne(
    @TenantClient() tenantClient: PrismaClient,
    @Param("supplierId") supplierId: string,
    @Param("id") id: string,
  ) {
    return this.transactionsService.findOne(tenantClient, supplierId, id);
  }

  @Patch(":id")
  @RequirePermission("suppliers.update")
  @ApiOperation({ summary: "Update a supplier transaction" })
  @ApiResponse({ status: 200, description: "Transaction updated successfully" })
  @ApiResponse({ status: 404, description: "Transaction not found" })
  @ApiResponse({ status: 400, description: "Bad request" })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param("supplierId") supplierId: string,
    @Param("id") id: string,
    @Body() updateDto: UpdateSupplierTransactionDto,
  ) {
    return this.transactionsService.update(
      tenantClient,
      supplierId,
      id,
      updateDto,
    );
  }

  @Delete(":id")
  @RequirePermission("suppliers.delete")
  @ApiOperation({ summary: "Delete a supplier transaction" })
  @ApiResponse({ status: 200, description: "Transaction deleted successfully" })
  @ApiResponse({ status: 404, description: "Transaction not found" })
  remove(
    @TenantClient() tenantClient: PrismaClient,
    @Param("supplierId") supplierId: string,
    @Param("id") id: string,
  ) {
    return this.transactionsService.remove(tenantClient, supplierId, id);
  }
}
