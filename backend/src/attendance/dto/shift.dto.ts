import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";

export class CreateShiftDto {
  @ApiProperty({ description: "Shift name" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name: string;

  @ApiProperty({ description: "Start time (HH:mm)" })
  @IsString()
  @IsNotEmpty()
  startTime: string;

  @ApiProperty({ description: "End time (HH:mm)" })
  @IsString()
  @IsNotEmpty()
  endTime: string;

  @ApiPropertyOptional({ description: "Grace period in minutes", default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  gracePeriodMinutes?: number;

  @ApiPropertyOptional({ description: "Break duration in minutes", default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  breakMinutes?: number;

  @ApiPropertyOptional({ description: "Is night shift", default: false })
  @IsOptional()
  @IsBoolean()
  isNightShift?: boolean;
}

export class UpdateShiftDto {
  @ApiPropertyOptional({ description: "Shift name" })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  name?: string;

  @ApiPropertyOptional({ description: "Start time (HH:mm)" })
  @IsOptional()
  @IsString()
  startTime?: string;

  @ApiPropertyOptional({ description: "End time (HH:mm)" })
  @IsOptional()
  @IsString()
  endTime?: string;

  @ApiPropertyOptional({ description: "Grace period in minutes" })
  @IsOptional()
  @IsInt()
  @Min(0)
  gracePeriodMinutes?: number;

  @ApiPropertyOptional({ description: "Break duration in minutes" })
  @IsOptional()
  @IsInt()
  @Min(0)
  breakMinutes?: number;

  @ApiPropertyOptional({ description: "Is night shift" })
  @IsOptional()
  @IsBoolean()
  isNightShift?: boolean;
}

