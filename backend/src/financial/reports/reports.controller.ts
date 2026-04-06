import {
  Controller,
  Get,
  Query,
  UseGuards,
  Param
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { ReportsService } from './reports.service';

@ApiTags('Financial Reports')
@Controller(['financial/reports', 'reports'])
// @UseGuards(JwtAuthGuard) // Disabled for development
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('trial-balance')
  @ApiOperation({ summary: 'Get trial balance report' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date filter' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date filter' })
  @ApiResponse({ status: 200, description: 'Trial balance generated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getTrialBalance(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    const result = this.reportsService.getTrialBalance(start, end);
    console.log('Controller - Returning result:', result);
    return result;
  }

  @Get('income-statement')
  @ApiOperation({ summary: 'Get income statement report' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date filter' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date filter' })
  @ApiResponse({ status: 200, description: 'Income statement generated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getIncomeStatement(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.reportsService.getIncomeStatement(start, end);
  }

  @Get('profit-loss')
  @ApiOperation({ summary: 'Get profit and loss report' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date filter' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date filter' })
  @ApiResponse({ status: 200, description: 'Profit and loss generated successfully' })
  getProfitLoss(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.reportsService.getIncomeStatement(start, end);
  }

  @Get('balance-sheet')
  @ApiOperation({ summary: 'Get balance sheet report' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date filter' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date filter' })
  @ApiResponse({ status: 200, description: 'Balance sheet generated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getBalanceSheet(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.reportsService.getBalanceSheet(start, end);
  }

  @Get('general-ledger')
  @ApiOperation({ summary: 'Get general ledger report' })
  @ApiQuery({ name: 'accountId', required: false, description: 'Filter by specific account' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date filter' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date filter' })
  @ApiResponse({ status: 200, description: 'General ledger generated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getGeneralLedger(
    @Query('accountId') accountId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.reportsService.getGeneralLedger(accountId, start, end);
  }

  @Get('general-ledger/:accountId')
  @ApiOperation({ summary: 'Get general ledger for specific account' })
  @ApiQuery({ name: 'startDate', required: false, description: 'Start date filter' })
  @ApiQuery({ name: 'endDate', required: false, description: 'End date filter' })
  @ApiResponse({ status: 200, description: 'Account general ledger generated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getAccountLedger(
    @Param('accountId') accountId: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.reportsService.getGeneralLedger(accountId, start, end);
  }

  @Get("cash-flow")
  @ApiOperation({ summary: "Get cash flow report (from bank transactions)" })
  @ApiQuery({ name: "startDate", required: false, description: "Start date filter" })
  @ApiQuery({ name: "endDate", required: false, description: "End date filter" })
  @ApiResponse({ status: 200, description: "Cash flow generated successfully" })
  getCashFlow(
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.reportsService.getCashFlow(start, end);
  }
}
