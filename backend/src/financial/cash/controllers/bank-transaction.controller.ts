import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { CreateBankTransactionDto } from "../dto/create-bank-transaction.dto";
import { BankTransactionService } from "../services/bank-transaction.service";

@ApiTags("Cash Management - Transactions")
@Controller(["financial/cash/transactions", "cash/transactions"])
export class BankTransactionController {
  constructor(
    private readonly bankTransactionService: BankTransactionService,
  ) {}

  @Post()
  @ApiOperation({ summary: "Create cash deposit/withdraw transaction" })
  @ApiResponse({ status: 201, description: "Transaction created" })
  create(@Body() dto: CreateBankTransactionDto) {
    return this.bankTransactionService.createTransaction(dto);
  }

  @Get()
  @ApiOperation({ summary: "List bank transactions" })
  findAll() {
    return this.bankTransactionService.findAll();
  }

  @Get(":id")
  @ApiOperation({ summary: "Get bank transaction by ID" })
  findOne(@Param("id") id: string) {
    return this.bankTransactionService.findOne(id);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete bank transaction (soft delete)" })
  remove(@Param("id") id: string) {
    return this.bankTransactionService.remove(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update bank transaction fields" })
  update(
    @Param("id") id: string,
    @Body() dto: Partial<{ transactionDate: Date; description: string }>,
  ) {
    return this.bankTransactionService.update(id, dto);
  }
}

