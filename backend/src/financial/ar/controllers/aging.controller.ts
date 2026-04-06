import { Controller, Get, Query } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import { AgingService } from "../services/aging.service";

@ApiTags("Accounts Receivable - Aging")
@Controller(["financial/ar", "ar"])
export class ArAgingController {
  constructor(private readonly agingService: AgingService) {}

  @Get("aging")
  @ApiOperation({ summary: "Get customer invoice aging" })
  @ApiQuery({
    name: "asOfDate",
    required: false,
    description: "As-of date (ISO string). Defaults to now.",
  })
  @ApiResponse({ status: 200, description: "Aging generated successfully" })
  async getAging(@Query("asOfDate") asOfDate?: string) {
    const date = asOfDate ? new Date(asOfDate) : undefined;
    return this.agingService.getCustomerInvoiceAging(date);
  }
}

