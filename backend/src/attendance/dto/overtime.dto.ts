import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from "class-validator";

export type OvertimeApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export class CreateOvertimeDto {
  @ApiProperty({ description: "Employee ID" })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiProperty({ description: "Date (YYYY-MM-DD)" })
  @IsDateString()
  date: string;

  @ApiProperty({ description: "Overtime minutes" })
  @IsInt()
  @Min(0)
  overtimeMinutes: number;
}

export class ApproveOvertimeDto {
  @ApiProperty({ description: "Approval status", enum: ["APPROVED", "REJECTED"] })
  @IsEnum(["APPROVED", "REJECTED"])
  status: "APPROVED" | "REJECTED";

  @ApiPropertyOptional({ description: "Optional note" })
  @IsOptional()
  @IsString()
  note?: string;
}

