import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class CreateLeavePolicyDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name: string;

  @ApiProperty({
    description: "Code of the leave type this policy is for",
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  leaveTypeCode: string;

  @ApiPropertyOptional({
    description: "Optional grade code this policy applies to",
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  applicableGrade?: string | null;

  @ApiProperty({
    description: "Number of days per year",
  })
  @IsInt()
  @Min(0)
  daysPerYear: number;

  @ApiProperty({
    description: "Maximum carry forward days",
  })
  @IsInt()
  @Min(0)
  maxCarryForward: number;

  @ApiPropertyOptional({
    description: "Optional rule for encashment behaviour",
  })
  @IsOptional()
  @IsString()
  encashmentRule?: string | null;

  @ApiPropertyOptional({
    description: "Whether employees in probation are eligible",
  })
  @IsOptional()
  @IsBoolean()
  probationEligible?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty()
  @IsDateString()
  effectiveFrom: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  effectiveTo?: string | null;
}

