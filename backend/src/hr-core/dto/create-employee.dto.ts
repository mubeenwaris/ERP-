import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";
import { EmployeeStatus } from "@prisma/client";

export class CreateEmployeeDto {
  @ApiProperty({ description: "Unique employee code" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  employeeCode: string;

  @ApiProperty({ description: "First name" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  firstName: string;

  @ApiProperty({ description: "Last name" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  lastName: string;

  @ApiPropertyOptional({ description: "Primary email address" })
  @IsOptional()
  @IsEmail()
  @MaxLength(128)
  email?: string;

  @ApiPropertyOptional({ description: "Contact phone" })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @ApiProperty({ description: "Date of joining (ISO string)" })
  @IsDateString()
  dateOfJoining: string;

  @ApiPropertyOptional({ enum: EmployeeStatus, default: EmployeeStatus.ACTIVE })
  @IsOptional()
  @IsEnum(EmployeeStatus)
  status?: EmployeeStatus;

  @ApiPropertyOptional({ description: "Department ID" })
  @IsOptional()
  @IsString()
  departmentId?: string;

  @ApiPropertyOptional({ description: "Position ID" })
  @IsOptional()
  @IsString()
  positionId?: string;

  @ApiPropertyOptional({ description: "Grade ID" })
  @IsOptional()
  @IsString()
  gradeId?: string;

  @ApiPropertyOptional({ description: "Org unit ID" })
  @IsOptional()
  @IsString()
  orgUnitId?: string;

  @ApiPropertyOptional({ description: "Manager (employee) ID" })
  @IsOptional()
  @IsString()
  managerId?: string;

  @ApiPropertyOptional({
    description: "Optional link to existing User (system login account)",
  })
  @IsOptional()
  @IsString()
  userId?: string;
}

