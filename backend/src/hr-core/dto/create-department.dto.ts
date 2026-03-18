import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateDepartmentDto {
  @ApiProperty({ description: "Department name" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name: string;

  @ApiPropertyOptional({ description: "Department description" })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  description?: string;

  @ApiPropertyOptional({ description: "Parent department ID (for hierarchy)" })
  @IsOptional()
  @IsString()
  parentDepartmentId?: string;
}

