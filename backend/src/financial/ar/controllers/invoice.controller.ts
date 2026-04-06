import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { CreateInvoiceDto } from "../dto/create-invoice.dto";
import { InvoiceService } from "../services/invoice.service";

@ApiTags("Accounts Receivable - Invoices")
@Controller(["financial/ar/invoices", "ar/invoices"])
export class ArInvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Post()
  @ApiOperation({ summary: "Create customer invoice" })
  @ApiResponse({ status: 201, description: "Invoice created successfully" })
  create(@Body() dto: CreateInvoiceDto) {
    return this.invoiceService.createInvoice(dto);
  }

  @Get()
  @ApiOperation({ summary: "List customer invoices" })
  findAll() {
    return this.invoiceService.findAll();
  }

  @Get(":id")
  @ApiOperation({ summary: "Get invoice by ID" })
  findOne(@Param("id") id: string) {
    return this.invoiceService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update invoice fields" })
  update(
    @Param("id") id: string,
    @Body()
    dto: Partial<{
      dueDate: Date;
      status: string;
    }>,
  ) {
    return this.invoiceService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete invoice (soft delete)" })
  remove(@Param("id") id: string) {
    return this.invoiceService.remove(id);
  }
}

