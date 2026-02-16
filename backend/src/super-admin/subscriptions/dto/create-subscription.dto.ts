import { ApiProperty } from "@nestjs/swagger";
import {
  IsUUID,
  IsEnum,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from "class-validator";
import { SubscriptionType } from "../../../../prisma/generated/master-client";

export class CreateSubscriptionDto {
  @ApiProperty({ description: "Tenant ID" })
  @IsUUID()
  tenantId: string;

  @ApiProperty({
    enum: SubscriptionType,
    description: "Subscription type",
  })
  @IsEnum(SubscriptionType)
  type: SubscriptionType;

  @ApiProperty({ example: "2024-01-01T00:00:00Z" })
  @IsDateString()
  startDate: string;

  @ApiProperty({ example: "2024-12-31T23:59:59Z", required: false })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ example: 99.99, description: "Subscription amount" })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ example: "USD", default: "USD", required: false })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ example: "Monthly subscription plan", required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
