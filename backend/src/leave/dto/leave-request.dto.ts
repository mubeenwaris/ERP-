import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export class ApplyLeaveRequestDto {
  @ApiProperty({ description: "Employee ID applying for leave" })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiProperty({ description: "Leave type ID" })
  @IsString()
  @IsNotEmpty()
  leaveTypeId: string;

  @ApiProperty({ description: "Start date (YYYY-MM-DD)" })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: "End date (YYYY-MM-DD)" })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({ description: "Reason" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;

  @ApiPropertyOptional({
    description: "Optional explicit approval chain (employee IDs). If omitted, managerId will be used when available.",
    type: [String],
  })
  @IsOptional()
  @IsArray()
  approverIds?: string[];
}

export class UpdateLeaveRequestDto {
  @ApiPropertyOptional({ description: "Reason" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

export class ListLeaveRequestsQueryDto {
  @ApiPropertyOptional({ description: "Employee ID filter" })
  @IsOptional()
  @IsString()
  employeeId?: string;

  @ApiPropertyOptional({ description: "Status filter (PENDING/APPROVED/REJECTED/CANCELLED)" })
  @IsOptional()
  @IsString()
  status?: string;
}

