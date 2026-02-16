import { ApiProperty } from "@nestjs/swagger";
import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsDateString,
  IsUUID,
  Min,
} from "class-validator";
import { Type } from "class-transformer";

export enum SupplierTransactionType {
  PURCHASE = "PURCHASE",
  PAYMENT = "PAYMENT",
  RETURN = "RETURN",
  ADJUSTMENT = "ADJUSTMENT",
}

export class CreateSupplierTransactionDto {
  @ApiProperty({ example: "2024-01-15T10:00:00Z" })
  @IsDateString()
  date: string;

  @ApiProperty({ enum: SupplierTransactionType, example: "PURCHASE" })
  @IsEnum(SupplierTransactionType)
  type: SupplierTransactionType;

  @ApiProperty({ example: "TXN-001" })
  @IsString()
  reference: string;

  @ApiProperty({ example: "Manual transaction entry" })
  @IsString()
  description: string;

  @ApiProperty({ example: 0, description: "Debit amount (must be >= 0)" })
  @Type(() => Number)
  @IsNumber({}, { message: "Debit must be a number" })
  @Min(0, { message: "Debit must be >= 0" })
  debit: number;

  @ApiProperty({ example: 0, description: "Credit amount (must be >= 0)" })
  @Type(() => Number)
  @IsNumber({}, { message: "Credit must be a number" })
  @Min(0, { message: "Credit must be >= 0" })
  credit: number;

  @ApiProperty({ example: "Additional notes", required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
