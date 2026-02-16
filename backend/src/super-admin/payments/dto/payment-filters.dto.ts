import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsEnum, IsUUID, IsDateString } from "class-validator";
import {
  PaymentMethod,
  PaymentStatus,
} from "../../../../prisma/generated/master-client";

export class PaymentFiltersDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  subscriptionId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiProperty({ enum: PaymentMethod, required: false })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @ApiProperty({ enum: PaymentStatus, required: false })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @ApiProperty({ example: "2024-01-01T00:00:00Z", required: false })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({ example: "2024-12-31T23:59:59Z", required: false })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}
