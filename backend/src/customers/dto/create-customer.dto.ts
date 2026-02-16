import { ApiProperty } from "@nestjs/swagger";
import {
  IsString,
  IsEmail,
  IsOptional,
  MinLength,
  MaxLength,
  IsBoolean,
  ValidateNested,
  IsNumber,
  Min,
  IsEnum,
  IsDateString,
} from "class-validator";
import { Type } from "class-transformer";
import { OpeningBalanceType } from "@prisma/client";

export class CustomerOpeningBalanceDto {
  @ApiProperty({
    example: 5000,
    description: "Opening balance amount",
    minimum: 0,
  })
  @IsNumber()
  @Min(0, {
    message: "Opening balance amount must be greater than or equal to 0",
  })
  amount: number;

  @ApiProperty({
    example: OpeningBalanceType.RECEIVABLE,
    enum: OpeningBalanceType,
    description: "Opening balance type",
  })
  @IsEnum(OpeningBalanceType, {
    message: "Opening balance type must be RECEIVABLE or PAYABLE",
  })
  type: OpeningBalanceType;

  @ApiProperty({
    example: "2025-11-15",
    required: false,
    description: "Date when this balance was valid",
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: "Opening balance date must be a valid date string" },
  )
  date?: string;

  @ApiProperty({ example: "Imported from legacy system", required: false })
  @IsOptional()
  @IsString()
  @MaxLength(200, {
    message: "Opening balance note must not exceed 200 characters",
  })
  note?: string;
}

export class CreateCustomerDto {
  @ApiProperty({ example: "John Doe", description: "Customer full name" })
  @IsString()
  @MinLength(2, { message: "Name must be at least 2 characters long" })
  @MaxLength(100, { message: "Name must not exceed 100 characters" })
  name: string;

  @ApiProperty({
    example: "john.doe@example.com",
    description: "Customer email address",
    required: false,
  })
  @IsOptional()
  @IsEmail({}, { message: "Please provide a valid email address" })
  email?: string;

  @ApiProperty({
    example: "+1234567890",
    description: "Customer phone number",
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20, { message: "Phone number must not exceed 20 characters" })
  phone?: string;

  @ApiProperty({
    example: "123 Main Street",
    description: "Customer address",
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: "Address must not exceed 200 characters" })
  address?: string;

  @ApiProperty({
    example: "New York",
    description: "Customer city",
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50, { message: "City must not exceed 50 characters" })
  city?: string;

  @ApiProperty({
    example: "10001",
    description: "Postal/ZIP code",
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20, { message: "Postal code must not exceed 20 characters" })
  postalCode?: string;

  @ApiProperty({
    example: "VIP customer, prefers morning deliveries",
    description: "Additional notes about customer",
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: "Notes must not exceed 500 characters" })
  notes?: string;

  @ApiProperty({
    example: "broker-uuid",
    description: "Assigned default broker ID",
    required: false,
  })
  @IsOptional()
  @IsString()
  defaultBrokerId?: string;

  @ApiProperty({
    example: "North Zone",
    description: "Customer territory or area",
    required: false,
  })
  @IsOptional()
  @IsString()
  territory?: string;

  @ApiProperty({
    example: true,
    description: "Whether the customer is active",
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({
    required: false,
    description: "Opening balance details if customer already has a balance",
    type: () => CustomerOpeningBalanceDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => CustomerOpeningBalanceDto)
  openingBalance?: CustomerOpeningBalanceDto;
}
