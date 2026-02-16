import { ApiProperty } from "@nestjs/swagger";
import {
  IsString,
  MinLength,
  IsOptional,
  IsArray,
  IsUUID,
  IsBoolean,
} from "class-validator";

export class UpdateCustomRoleDto {
  @ApiProperty({ example: "Sales Manager", required: false })
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @ApiProperty({
    example: "Manages sales team and operations",
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: ["permission-id-1", "permission-id-2"],
    description: "Array of permission IDs to assign to this role",
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsUUID(4, { each: true })
  permissionIds?: string[];

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
