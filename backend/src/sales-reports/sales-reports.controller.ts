import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { SalesReportsService } from "./sales-reports.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { TenantClient } from "../common/decorators/tenant-client.decorator";
import { PrismaClient } from "@prisma/client";

@ApiTags("Sales Reports")
@Controller("sales-reports")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SalesReportsController {
  constructor(private readonly salesReportsService: SalesReportsService) {}

  @Get("daily")
  @ApiOperation({ summary: "Get daily sales report" })
  @ApiQuery({ name: "date", required: false })
  @ApiQuery({ name: "locationId", required: false })
  @ApiQuery({ name: "plantId", required: false })
  @ApiResponse({
    status: 200,
    description: "Daily sales report retrieved successfully",
  })
  async getDailyReport(
    @TenantClient() tenantClient: PrismaClient,
    @Query("date") date?: string,
    @Query("locationId") locationId?: string,
    @Query("plantId") plantId?: string,
  ) {
    const targetDate = date || new Date().toISOString().split("T")[0];
    return this.salesReportsService.getDailyReport(
      tenantClient,
      targetDate,
      locationId,
      plantId,
    );
  }

  @Get("monthly")
  @ApiOperation({ summary: "Get monthly sales report" })
  @ApiQuery({ name: "year", required: false })
  @ApiQuery({ name: "month", required: false })
  @ApiQuery({ name: "locationId", required: false })
  @ApiQuery({ name: "plantId", required: false })
  @ApiResponse({
    status: 200,
    description: "Monthly sales report retrieved successfully",
  })
  async getMonthlyReport(
    @TenantClient() tenantClient: PrismaClient,
    @Query("year") year?: string,
    @Query("month") month?: string,
    @Query("locationId") locationId?: string,
    @Query("plantId") plantId?: string,
  ) {
    const currentDate = new Date();
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    return this.salesReportsService.getMonthlyReport(
      tenantClient,
      targetYear,
      targetMonth,
      locationId,
      plantId,
    );
  }

  @Get("hourly")
  @ApiOperation({ summary: "Get hourly sales report" })
  @ApiQuery({ name: "date", required: false })
  @ApiQuery({ name: "locationId", required: false })
  @ApiResponse({
    status: 200,
    description: "Hourly sales report retrieved successfully",
  })
  async getHourlyReport(
    @TenantClient() tenantClient: PrismaClient,
    @Query("date") date?: string,
    @Query("locationId") locationId?: string,
  ) {
    const targetDate = date || new Date().toISOString().split("T")[0];
    return this.salesReportsService.getHourlyReport(
      tenantClient,
      targetDate,
      locationId,
    );
  }

  @Get("product")
  @ApiOperation({ summary: "Get sales report by product" })
  @ApiQuery({ name: "startDate", required: false })
  @ApiQuery({ name: "endDate", required: false })
  @ApiQuery({ name: "productId", required: false })
  @ApiQuery({ name: "locationId", required: false })
  @ApiQuery({ name: "plantId", required: false })
  @ApiResponse({
    status: 200,
    description: "Sales report by product retrieved successfully",
  })
  async getByProduct(
    @TenantClient() tenantClient: PrismaClient,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
    @Query("productId") productId?: string,
    @Query("locationId") locationId?: string,
    @Query("plantId") plantId?: string,
  ) {
    return this.salesReportsService.getByProduct(
      tenantClient,
      startDate,
      endDate,
      productId,
      locationId,
      plantId,
    );
  }

  @Get("location")
  @ApiOperation({ summary: "Get sales report by location" })
  @ApiQuery({ name: "startDate", required: false })
  @ApiQuery({ name: "endDate", required: false })
  @ApiQuery({ name: "locationId", required: false })
  @ApiResponse({
    status: 200,
    description: "Sales report by location retrieved successfully",
  })
  async getByLocation(
    @TenantClient() tenantClient: PrismaClient,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
    @Query("locationId") locationId?: string,
  ) {
    return this.salesReportsService.getByLocation(
      tenantClient,
      startDate,
      endDate,
      locationId,
    );
  }

  @Get("plant")
  @ApiOperation({ summary: "Get sales report by plant" })
  @ApiQuery({ name: "startDate", required: false })
  @ApiQuery({ name: "endDate", required: false })
  @ApiQuery({ name: "plantId", required: false })
  @ApiResponse({
    status: 200,
    description: "Sales report by plant retrieved successfully",
  })
  async getByPlant(
    @TenantClient() tenantClient: PrismaClient,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
    @Query("plantId") plantId?: string,
  ) {
    return this.salesReportsService.getByPlant(
      tenantClient,
      startDate,
      endDate,
      plantId,
    );
  }
}
