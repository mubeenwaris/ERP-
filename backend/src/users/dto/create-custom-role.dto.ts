import { ApiProperty } from "@nestjs/swagger";
import {
  IsString,
  MinLength,
  IsOptional,
  IsArray,
  IsUUID,
} from "class-validator";

export class CreateCustomRoleDto {
  @ApiProperty({ example: "Sales Manager" })
  @IsString()
  @MinLength(2)
  name: string;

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
  })
  @IsArray()
  @IsUUID(4, { each: true })
  permissionIds: string[];
}
