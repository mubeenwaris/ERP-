import { Body, Controller, Delete, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { CreateBankAccountDto } from "../dto/create-bank-account.dto";
import { BankAccountService } from "../services/bank-account.service";

@ApiTags("Cash Management - Bank Accounts")
@Controller(["financial/cash/accounts", "cash/accounts"])
export class BankAccountController {
  constructor(private readonly bankAccountService: BankAccountService) {}

  @Post()
  @ApiOperation({ summary: "Create a bank account" })
  @ApiResponse({ status: 201, description: "Bank account created" })
  create(@Body() dto: CreateBankAccountDto) {
    return this.bankAccountService.createAccount(dto);
  }

  @Get()
  @ApiOperation({ summary: "List bank accounts" })
  findAll() {
    return this.bankAccountService.findAll();
  }

  @Get(":id")
  @ApiOperation({ summary: "Get bank account by ID" })
  findOne(@Param("id") id: string) {
    return this.bankAccountService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update bank account" })
  update(
    @Param("id") id: string,
    @Body() dto: Partial<{ accountName: string; currency: string }>,
  ) {
    return this.bankAccountService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete bank account (soft delete)" })
  remove(@Param("id") id: string) {
    return this.bankAccountService.remove(id);
  }
}

