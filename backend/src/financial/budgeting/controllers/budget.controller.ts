import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  ParseIntPipe,
  Param,
  Patch,
  Delete,
} from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import { CreateBudgetDto } from "../dto/create-budget.dto";
import { BudgetService } from "../services/budget.service";

@ApiTags("Budgeting")
@Controller(["financial/budgets", "budgets"])
export class BudgetController {
  constructor(private readonly budgetService: BudgetService) {}

  @Post()
  @ApiOperation({ summary: "Create budget with lines" })
  @ApiResponse({ status: 201, description: "Budget created successfully" })
  create(@Body() dto: CreateBudgetDto) {
    return this.budgetService.createBudget(dto);
  }

  @Get()
  @ApiOperation({ summary: "List budgets" })
  findAll() {
    return this.budgetService.findAll();
  }

  @Get("variance")
  @ApiOperation({ summary: "Get budget variance (budgeted - actual)" })
  @ApiQuery({ name: "fiscalYear", required: true, type: Number })
  @ApiQuery({ name: "period", required: false, type: Number })
  @ApiResponse({ status: 200, description: "Variance calculated successfully" })
  getVariance(
    @Query("fiscalYear", ParseIntPipe) fiscalYear: number,
    @Query("period") period?: string,
  ) {
    const p = period ? Number(period) : undefined;
    return this.budgetService.getVariance(fiscalYear, p);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get budget by ID" })
  findOne(@Param("id") id: string) {
    return this.budgetService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update budget header" })
  update(
    @Param("id") id: string,
    @Body() dto: Partial<{ fiscalYear: number; totalBudget: number }>,
  ) {
    return this.budgetService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete budget (soft delete)" })
  remove(@Param("id") id: string) {
    return this.budgetService.remove(id);
  }
}

