import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsDateString, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from "class-validator";

export class CreatePayrollRunDto {
  @ApiProperty({ description: "Payroll month (1-12)" })
  @IsInt()
  @Min(1)
  @Max(12)
  month: number;

  @ApiProperty({ description: "Payroll year" })
  @IsInt()
  @Min(1970)
  year: number;

  @ApiPropertyOptional({ description: "Department ID to limit payroll, optional" })
  @IsOptional()
  @IsString()
  departmentId?: string;
}

export class ListPayrollRunsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1970)
  year?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;
}

export class PayrollRunActionDto {
  @ApiPropertyOptional({ description: "Optional note or reason" })
  @IsOptional()
  @IsString()
  note?: string;
}

