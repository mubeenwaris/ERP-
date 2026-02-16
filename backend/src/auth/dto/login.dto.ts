import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsOptional, IsString, Length } from "class-validator";

export class LoginDto {
  @ApiProperty({ example: "john@example.com" })
  @IsEmail()
  email: string;

  @ApiProperty({ example: "password123" })
  @IsString()
  password: string;

  @ApiProperty({
    example: "8549",
    required: false,
    description:
      "Tenant identifier (UUID or 4-digit code). Required for multi-tenant login.",
  })
  @IsOptional()
  @IsString()
  @Length(1, 64)
  tenantId?: string;
}
