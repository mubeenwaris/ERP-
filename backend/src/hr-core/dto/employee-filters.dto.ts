import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsInt, IsOptional, IsString, Min } from "class-validator";
import { EmployeeStatus } from "@prisma/client";

export class EmployeeFiltersDto {
  @ApiPropertyOptional({ description: "Free text search across name, code, email, phone" })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: "Filter by department ID" })
  @IsOptional()
  @IsString()
  departmentId?: string;

  @ApiPropertyOptional({ description: "Filter by position ID" })
  @IsOptional()
  @IsString()
  positionId?: string;

  @ApiPropertyOptional({ description: "Filter by grade ID" })
  @IsOptional()
  @IsString()
  gradeId?: string;

  @ApiPropertyOptional({ description: "Filter by org unit ID" })
  @IsOptional()
  @IsString()
  orgUnitId?: string;

  @ApiPropertyOptional({ description: "Filter by manager (employee) ID" })
  @IsOptional()
  @IsString()
  managerId?: string;

  @ApiPropertyOptional({ enum: EmployeeStatus, description: "Filter by employee status" })
  @IsOptional()
  @IsEnum(EmployeeStatus)
  status?: EmployeeStatus;

  @ApiPropertyOptional({ description: "Page number (for pagination)", default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: "Page size (for pagination)", default: 20 })
  @IsOptional()
  @IsInt()
  @Min(1)
  limit?: number = 20;
}

