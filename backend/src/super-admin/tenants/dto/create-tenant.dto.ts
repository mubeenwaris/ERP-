import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  MinLength,
} from "class-validator";
import { SubscriptionType } from "../../../../prisma/generated/master-client";

export class CreateTenantDto {
  @ApiProperty({ example: "Acme Corporation" })
  @IsString()
  name: string;

  @ApiProperty({ example: "admin@acme.com" })
  @IsEmail()
  email: string;

  @ApiProperty({ example: "+1234567890", required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: "123 Main St, City, Country", required: false })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiProperty({
    example: "acme",
    required: false,
    description: "Subdomain for tenant access",
  })
  @IsOptional()
  @IsString()
  subdomain?: string;

  @ApiProperty({
    example: "MONTHLY",
    enum: ["MONTHLY", "QUARTERLY", "ANNUALLY"],
    description: "Subscription type",
  })
  @IsEnum(SubscriptionType)
  subscriptionType: SubscriptionType;

  @ApiProperty({ example: "2024-01-01T00:00:00Z" })
  @IsDateString()
  subscriptionStartDate: string;

  @ApiProperty({ example: "2024-12-31T23:59:59Z", required: false })
  @IsOptional()
  @IsDateString()
  subscriptionEndDate?: string;

  @ApiProperty({
    example:
      "postgresql://user:password@localhost:5432/tenant_db?schema=public",
    description:
      "PostgreSQL admin/base connection string used to create and provision the tenant database automatically.",
  })
  @IsString()
  @MinLength(10)
  databaseUrl: string;

  @ApiProperty({
    example: "req_20260401_acme_001",
    required: false,
    description:
      "Optional idempotency key to prevent duplicate tenant provisioning on retries.",
  })
  @IsOptional()
  @IsString()
  requestId?: string;

  @ApiProperty({
    example: "admin@tenant.com",
    description:
      "Email for tenant admin user (will be created during provisioning)",
  })
  @IsEmail()
  adminEmail: string;

  @ApiProperty({
    example: "SecurePassword123!",
    description: "Password for tenant admin user (minimum 8 characters)",
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  adminPassword: string;
}
