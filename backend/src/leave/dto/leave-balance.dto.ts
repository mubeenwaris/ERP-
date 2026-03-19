import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";

export class GetLeaveBalanceQueryDto {
  @ApiProperty({ description: "Employee ID" })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiPropertyOptional({ description: "Year (defaults to current year)" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1970)
  year?: number;
}

export class InitYearlyBalancesDto {
  @ApiPropertyOptional({ description: "Year (defaults to current year)" })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1970)
  year?: number;
}

export class AdjustLeaveBalanceDto {
  @ApiProperty({ description: "Employee ID" })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiProperty({ description: "Leave type ID" })
  @IsString()
  @IsNotEmpty()
  leaveTypeId: string;

  @ApiProperty({ description: "Year" })
  @Type(() => Number)
  @IsInt()
  @Min(1970)
  year: number;

  @ApiProperty({ description: "New total days" })
  @IsInt()
  @Min(0)
  totalDays: number;

  @ApiPropertyOptional({ description: "New used days (optional)" })
  @IsOptional()
  @IsInt()
  @Min(0)
  usedDays?: number;
}

