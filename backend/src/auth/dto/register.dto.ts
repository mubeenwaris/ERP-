import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsString,
  MinLength,
  IsEnum,
  IsOptional,
} from "class-validator";

export class RegisterDto {
  @ApiProperty({ example: "John Doe" })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ example: "john@example.com" })
  @IsEmail()
  email: string;

  @ApiProperty({ example: "password123", minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({
    example: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    description:
      "Tenant identifier (UUID, short code, or subdomain). Required for multi-tenant registration.",
  })
  @IsString()
  tenantId: string;

  @ApiProperty({ example: "STAFF", enum: ["ADMIN", "STAFF"], required: false })
  @IsOptional()
  @IsEnum(["ADMIN", "STAFF"])
  role?: "ADMIN" | "STAFF";
}
