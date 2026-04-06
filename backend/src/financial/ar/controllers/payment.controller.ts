import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { CreatePaymentDto } from "../dto/create-payment.dto";
import { PaymentService } from "../services/payment.service";

@ApiTags("Accounts Receivable - Payments")
@Controller(["financial/ar/payments", "ar/payments"])
export class ArPaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  @ApiOperation({ summary: "Create customer payment" })
  @ApiResponse({ status: 201, description: "Payment created successfully" })
  create(@Body() dto: CreatePaymentDto) {
    return this.paymentService.createPayment(dto);
  }

  @Get()
  @ApiOperation({ summary: "List customer payments" })
  findAll() {
    return this.paymentService.findAll();
  }

  @Get(":id")
  @ApiOperation({ summary: "Get payment by ID" })
  findOne(@Param("id") id: string) {
    return this.paymentService.findOne(id);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete payment (soft delete)" })
  remove(@Param("id") id: string) {
    return this.paymentService.remove(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update payment fields" })
  update(
    @Param("id") id: string,
    @Body() dto: Partial<{ paymentDate: Date; method: string }>,
  ) {
    return this.paymentService.update(id, dto);
  }
}

