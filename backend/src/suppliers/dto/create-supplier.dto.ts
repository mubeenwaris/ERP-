import { ApiProperty } from "@nestjs/swagger";
import {
  IsString,
  IsOptional,
  IsEmail,
  IsBoolean,
  ValidateIf,
  ValidateNested,
  IsNumber,
  Min,
  IsEnum,
  IsDateString,
} from "class-validator";
import { Type } from "class-transformer";
import { OpeningBalanceType } from "@prisma/client";

export class SupplierOpeningBalanceDto {
  @ApiProperty({
    example: 10000,
    description: "Opening balance amount",
    minimum: 0,
  })
  @IsNumber()
  @Min(0, {
    message: "Opening balance amount must be greater than or equal to 0",
  })
  amount: number;

  @ApiProperty({
    example: OpeningBalanceType.PAYABLE,
    enum: OpeningBalanceType,
  })
  @IsEnum(OpeningBalanceType, {
    message: "Opening balance type must be RECEIVABLE or PAYABLE",
  })
  type: OpeningBalanceType;

  @ApiProperty({ example: "2025-11-15", required: false })
  @IsOptional()
  @IsDateString(
    {},
    { message: "Opening balance date must be a valid date string" },
  )
  date?: string;

  @ApiProperty({ example: "Migrated from old ERP", required: false })
  @IsOptional()
  @IsString()
  @ValidateIf((o) => o.note && o.note.trim() !== "")
  note?: string;
}

export class CreateSupplierDto {
  @ApiProperty({ example: "Tech Supplier Inc." })
  @IsString()
  name: string;

  @ApiProperty({ example: "John Doe", required: false })
  @IsOptional()
  @ValidateIf((o) => o.contactPerson && o.contactPerson.trim() !== "")
  @IsString()
  contactPerson?: string;

  @ApiProperty({ example: "contact@techsupplier.com", required: false })
  @IsOptional()
  @ValidateIf((o) => o.email && o.email.trim() !== "")
  @IsEmail({}, { message: "Please provide a valid email address" })
  email?: string;

  @ApiProperty({ example: "+1-555-0123", required: false })
  @IsOptional()
  @ValidateIf((o) => o.phone && o.phone.trim() !== "")
  @IsString()
  phone?: string;

  @ApiProperty({
    example: "123 Business St, City, State 12345",
    required: false,
  })
  @IsOptional()
  @ValidateIf((o) => o.address && o.address.trim() !== "")
  @IsString()
  address?: string;

  @ApiProperty({ example: true, default: true })
  @IsBoolean()
  isActive: boolean = true;

  @ApiProperty({
    required: false,
    description: "Opening balance details if supplier already has a balance",
    type: () => SupplierOpeningBalanceDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => SupplierOpeningBalanceDto)
  openingBalance?: SupplierOpeningBalanceDto;
}
