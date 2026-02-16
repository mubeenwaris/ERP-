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
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from "@nestjs/swagger";
import { SuperAdminJwtAuthGuard } from "../auth/guards/super-admin-jwt-auth.guard";
import { PaymentsService } from "./payments.service";
import { CreatePaymentDto } from "./dto/create-payment.dto";
import { UpdatePaymentDto } from "./dto/update-payment.dto";
import { PaymentFiltersDto } from "./dto/payment-filters.dto";

@ApiTags("Super Admin - Payments")
@Controller("super-admin/payments")
@UseGuards(SuperAdminJwtAuthGuard)
@ApiBearerAuth()
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: "Create a new payment" })
  @ApiResponse({ status: 201, description: "Payment created successfully" })
  @ApiResponse({ status: 400, description: "Bad request" })
  @ApiResponse({ status: 404, description: "Subscription not found" })
  @ApiResponse({
    status: 409,
    description: "Payment with reference number already exists",
  })
  create(@Body() createPaymentDto: CreatePaymentDto) {
    return this.paymentsService.create(createPaymentDto);
  }

  @Get()
  @ApiOperation({ summary: "Get all payments" })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "limit", required: false, type: Number })
  @ApiQuery({ name: "subscriptionId", required: false, type: String })
  @ApiQuery({ name: "tenantId", required: false, type: String })
  @ApiQuery({
    name: "paymentMethod",
    required: false,
    enum: ["STRIPE", "BANK_TRANSFER", "CASH", "CHEQUE", "PAYPAL", "OTHER"],
  })
  @ApiQuery({
    name: "status",
    required: false,
    enum: ["PENDING", "COMPLETED", "FAILED", "REFUNDED", "CANCELLED"],
  })
  @ApiQuery({ name: "startDate", required: false, type: String })
  @ApiQuery({ name: "endDate", required: false, type: String })
  findAll(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("subscriptionId") subscriptionId?: string,
    @Query("tenantId") tenantId?: string,
    @Query("paymentMethod") paymentMethod?: string,
    @Query("status") status?: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    const pageNum = page && page.trim() !== "" ? Number(page) : undefined;
    const limitNum = limit && limit.trim() !== "" ? Number(limit) : undefined;

    return this.paymentsService.findAll({
      page: pageNum,
      limit: limitNum,
      subscriptionId:
        subscriptionId && subscriptionId.trim() !== ""
          ? subscriptionId
          : undefined,
      tenantId: tenantId && tenantId.trim() !== "" ? tenantId : undefined,
      paymentMethod:
        paymentMethod && paymentMethod.trim() !== ""
          ? (paymentMethod as any)
          : undefined,
      status: status && status.trim() !== "" ? (status as any) : undefined,
      startDate: startDate && startDate.trim() !== "" ? startDate : undefined,
      endDate: endDate && endDate.trim() !== "" ? endDate : undefined,
    });
  }

  @Get("stats")
  @ApiOperation({ summary: "Get payment statistics" })
  @ApiQuery({ name: "tenantId", required: false, type: String })
  @ApiResponse({
    status: 200,
    description: "Statistics retrieved successfully",
  })
  getStats(@Query("tenantId") tenantId?: string) {
    return this.paymentsService.getStats(tenantId);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get payment by ID" })
  @ApiParam({ name: "id", description: "Payment ID" })
  @ApiResponse({ status: 200, description: "Payment found" })
  @ApiResponse({ status: 404, description: "Payment not found" })
  findOne(@Param("id") id: string) {
    return this.paymentsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update payment" })
  @ApiParam({ name: "id", description: "Payment ID" })
  @ApiResponse({ status: 200, description: "Payment updated successfully" })
  @ApiResponse({ status: 404, description: "Payment not found" })
  @ApiResponse({
    status: 409,
    description: "Payment with reference number already exists",
  })
  update(@Param("id") id: string, @Body() updatePaymentDto: UpdatePaymentDto) {
    return this.paymentsService.update(id, updatePaymentDto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete payment (only pending payments)" })
  @ApiParam({ name: "id", description: "Payment ID" })
  @ApiResponse({ status: 200, description: "Payment deleted successfully" })
  @ApiResponse({ status: 400, description: "Can only delete pending payments" })
  @ApiResponse({ status: 404, description: "Payment not found" })
  remove(@Param("id") id: string) {
    return this.paymentsService.remove(id);
  }
}
