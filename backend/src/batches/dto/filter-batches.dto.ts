import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, IsEnum, IsInt, Min, Max } from "class-validator";
import { Type } from "class-transformer";
import { BatchStatus } from "@prisma/client";

export class FilterBatchesDto {
  @ApiPropertyOptional({ description: "Filter by product ID" })
  @IsOptional()
  @IsString()
  productId?: string;

  @ApiPropertyOptional({ description: "Filter by warehouse ID" })
  @IsOptional()
  @IsString()
  warehouseId?: string;

  @ApiPropertyOptional({ description: "Filter by zone ID" })
  @IsOptional()
  @IsString()
  zoneId?: string;

  @ApiPropertyOptional({
    enum: BatchStatus,
    description: "Filter by batch status",
  })
  @IsOptional()
  @IsEnum(BatchStatus)
  status?: BatchStatus;

  @ApiPropertyOptional({
    description: "Filter batches expiring within X days",
    minimum: 1,
    maximum: 365,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  expiringDays?: number;

  @ApiPropertyOptional({
    description: "Search by batch number or product name",
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: "Page number", minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: "Items per page",
    minimum: 1,
    maximum: 100,
    default: 50,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 50;

  @ApiPropertyOptional({
    enum: [
      "expiryDate",
      "batchNumber",
      "product",
      "manufacturingDate",
      "receivedDate",
    ],
    description: "Sort by field",
  })
  @IsOptional()
  @IsString()
  sortBy?:
    | "expiryDate"
    | "batchNumber"
    | "product"
    | "manufacturingDate"
    | "receivedDate";

  @ApiPropertyOptional({
    enum: ["asc", "desc"],
    description: "Sort order",
    default: "asc",
  })
  @IsOptional()
  @IsString()
  sortOrder?: "asc" | "desc" = "asc";
}
