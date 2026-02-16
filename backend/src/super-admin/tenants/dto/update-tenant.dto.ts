import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsString,
  IsOptional,
  IsBoolean,
  IsEnum,
  IsDateString,
  MinLength,
} from "class-validator";
import { SubscriptionType } from "../../../../prisma/generated/master-client";

export class UpdateTenantDto {
  @ApiProperty({ example: "Acme Corporation", required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ example: "admin@acme.com", required: false })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({ example: "+1234567890", required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: "123 Main St, City, Country", required: false })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({ example: "acme", required: false })
  @IsOptional()
  @IsString()
  subdomain?: string;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isSuspended?: boolean;

  @IsOptional()
  @IsString()
  suspensionReason?: string;

  @ApiProperty({ enum: SubscriptionType, required: false })
  @IsOptional()
  @IsEnum(SubscriptionType)
  subscriptionType?: SubscriptionType;

  @ApiProperty({ example: "2024-01-01T00:00:00Z", required: false })
  @IsOptional()
  @IsDateString()
  subscriptionStartDate?: string;

  @ApiProperty({ example: "2024-12-31T23:59:59Z", required: false })
  @IsOptional()
  @IsDateString()
  subscriptionEndDate?: string;

  @ApiProperty({
    example: "postgresql://user:pass@host:5432/db?schema=public",
    required: false,
  })
  @IsOptional()
  @IsString()
  databaseUrl?: string;

  @ApiProperty({ example: "new-admin@tenant.com", required: false })
  @IsOptional()
  @IsEmail()
  adminEmail?: string;

  @ApiProperty({ example: "NewStrongPassword123", required: false })
  @IsOptional()
  @IsString()
  @MinLength(6)
  adminPassword?: string;

  @ApiProperty({ example: "Acme Retail", required: false })
  @IsOptional()
  @IsString()
  brandingName?: string;
}
