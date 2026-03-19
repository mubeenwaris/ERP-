import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export class CreateWorkingCalendarDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  name: string;

  @ApiProperty({
    description: "Unique code for the calendar",
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  code: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: "IANA timezone identifier, e.g. Asia/Karachi",
  })
  @IsString()
  @IsNotEmpty()
  timezone: string;

  @ApiProperty({
    description: "Weekly off days as integers (0=Sunday...6=Saturday)",
    type: [Number],
  })
  @IsArray()
  @IsInt({ each: true })
  weeklyOffDays: number[];

  @ApiPropertyOptional({
    description: "Holiday definitions as JSON object",
  })
  @IsOptional()
  holidaysJson?: Record<string, unknown>;

  @ApiProperty()
  @IsDateString()
  effectiveFrom: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  effectiveTo?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

