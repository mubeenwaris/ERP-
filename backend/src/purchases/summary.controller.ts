import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { PurchaseSummaryService } from './summary.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SummaryQueryDto } from './dto/summary-query.dto';
import { TenantClient } from '../common/decorators/tenant-client.decorator';
import { PrismaClient } from '@prisma/client';

@ApiTags('Purchase Summary')
@Controller('purchases/summary')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PurchaseSummaryController {
  constructor(private readonly summaryService: PurchaseSummaryService) {}

  @Get()
  @ApiOperation({ summary: 'Get purchase summary and analytics' })
  @ApiResponse({ status: 200, description: 'Purchase summary retrieved successfully' })
  getSummary(@TenantClient() tenantClient: PrismaClient, @Query() queryDto: SummaryQueryDto) {
    return this.summaryService.getSummary(tenantClient, queryDto);
  }

  @Get('monthly-trends')
  @ApiOperation({ summary: 'Get monthly purchase trends' })
  @ApiResponse({ status: 200, description: 'Monthly trends retrieved successfully' })
  getMonthlyTrends(@TenantClient() tenantClient: PrismaClient, @Query() queryDto: SummaryQueryDto) {
    return this.summaryService.getMonthlyTrends(tenantClient, queryDto);
  }

  @Get('top-suppliers')
  @ApiOperation({ summary: 'Get top suppliers by purchase value' })
  @ApiResponse({ status: 200, description: 'Top suppliers retrieved successfully' })
  getTopSuppliers(@TenantClient() tenantClient: PrismaClient, @Query() queryDto: SummaryQueryDto) {
    return this.summaryService.getTopSuppliers(tenantClient, queryDto);
  }
}
