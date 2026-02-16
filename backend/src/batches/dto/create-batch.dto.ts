import { ApiProperty } from "@nestjs/swagger";
import {
  IsString,
  IsNumber,
  Min,
  IsUUID,
  IsOptional,
  IsDateString,
  IsEnum,
} from "class-validator";
import { Transform } from "class-transformer";
import { BatchStatus } from "@prisma/client";

export class CreateBatchDto {
  @ApiProperty({ example: "BATCH-2024-001", required: false })
  @IsOptional()
  @IsString()
  batchNumber?: string;

  @ApiProperty({ example: "uuid-of-product" })
  @IsString()
  @IsUUID()
  productId: string;

  @ApiProperty({ example: "uuid-of-warehouse", required: false })
  @IsOptional()
  @IsString()
  @IsUUID()
  warehouseId?: string;

  @ApiProperty({ example: "uuid-of-zone", required: false })
  @IsOptional()
  @IsString()
  @IsUUID()
  zoneId?: string;

  @ApiProperty({ example: 100 })
  @Transform(({ value }) => Number(value))
  @IsNumber({}, { message: "Quantity must be a number" })
  @Min(0, { message: "Quantity must be greater than or equal to 0" })
  quantity: number;

  @ApiProperty({ example: "2024-01-15T00:00:00Z", required: false })
  @IsOptional()
  @IsDateString()
  manufacturingDate?: string;

  @ApiProperty({ example: "2025-01-15T00:00:00Z", required: false })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @ApiProperty({ example: "2024-01-20T00:00:00Z", required: false })
  @IsOptional()
  @IsDateString()
  receivedDate?: string;

  @ApiProperty({ enum: BatchStatus, required: false, default: "ACTIVE" })
  @IsOptional()
  @IsEnum(BatchStatus)
  status?: BatchStatus;

  @ApiProperty({ example: "Batch notes", required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
