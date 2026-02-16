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
import {
  PaymentMethod,
  PaymentStatus,
} from "../../../../prisma/generated/master-client";

export class CreatePaymentDto {
  @ApiProperty({ description: "Subscription ID" })
  @IsUUID()
  subscriptionId: string;

  @ApiProperty({ example: 99.99, description: "Payment amount" })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ example: "USD", default: "USD", required: false })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({ example: "2024-01-01T00:00:00Z", required: false })
  @IsOptional()
  @IsDateString()
  paymentDate?: string;

  @ApiProperty({
    enum: PaymentMethod,
    description: "Payment method",
  })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiProperty({
    example: "TXN123456",
    required: false,
    description: "Transaction ID or reference number",
  })
  @IsOptional()
  @IsString()
  referenceNumber?: string;

  @ApiProperty({
    enum: PaymentStatus,
    default: "PENDING",
    required: false,
  })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @ApiProperty({ example: "Payment notes", required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
