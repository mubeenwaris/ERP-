import { ApiProperty } from "@nestjs/swagger";
import {
  IsEnum,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from "class-validator";
import {
  SubscriptionType,
  SubscriptionStatus,
} from "../../../../prisma/generated/master-client";

export class UpdateSubscriptionDto {
  @ApiProperty({ enum: SubscriptionType, required: false })
  @IsOptional()
  @IsEnum(SubscriptionType)
  type?: SubscriptionType;

  @ApiProperty({ example: "2024-01-01T00:00:00Z", required: false })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({ example: "2024-12-31T23:59:59Z", required: false })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ example: 99.99, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  amount?: number;

  @ApiProperty({ example: "USD", required: false })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ enum: SubscriptionStatus, required: false })
  @IsOptional()
  @IsEnum(SubscriptionStatus)
  status?: SubscriptionStatus;

  @ApiProperty({ example: "Monthly subscription plan", required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
