import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsOptional, IsString, MaxLength } from "class-validator";

export class TerminateEmployeeDto {
  @ApiPropertyOptional({
    description: "Effective termination date (defaults to now if omitted)",
  })
  @IsOptional()
  @IsDateString()
  effectiveDate?: string;

  @ApiPropertyOptional({ description: "Reason for termination" })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  reason?: string;
}

