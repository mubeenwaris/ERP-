import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateSalaryStructureComponentDto {
  @ApiProperty({ description: "Salary component ID" })
  @IsString()
  @IsNotEmpty()
  componentId: string;

  @ApiProperty({ description: "Component amount" })
  @IsNumber()
  @Min(0)
  amount: number;

  @ApiProperty({ enum: ["EARNING", "DEDUCTION"] })
  @IsEnum(["EARNING", "DEDUCTION"])
  type: "EARNING" | "DEDUCTION";
}

export class CreateSalaryStructureDto {
  @ApiProperty({ description: "Employee ID" })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiProperty({ description: "Structure name" })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: "Effective from date (ISO string)" })
  @IsDateString()
  effectiveFrom: string;

  @ApiPropertyOptional({ description: "Whether structure is active" })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ description: "Base salary amount. If omitted, sum of earning components is used." })
  @IsOptional()
  @IsNumber()
  @Min(0)
  baseSalary?: number;

  @ApiProperty({ type: [CreateSalaryStructureComponentDto] })
  @IsArray()
  components: CreateSalaryStructureComponentDto[];
}

export class UpdateSalaryStructureDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  effectiveFrom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  baseSalary?: number;

  @ApiPropertyOptional({ type: [CreateSalaryStructureComponentDto] })
  @IsOptional()
  @IsArray()
  components?: CreateSalaryStructureComponentDto[];
}

export class ListSalaryStructuresQueryDto {
  @ApiPropertyOptional({ description: "Employee ID" })
  @IsOptional()
  @IsString()
  employeeId?: string;
}

