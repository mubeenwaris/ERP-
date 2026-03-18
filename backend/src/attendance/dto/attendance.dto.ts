import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";

export type AttendanceSource = "MANUAL" | "BIOMETRIC" | "API";
export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "HALF_DAY" | "LEAVE";

export class ManualAttendanceDto {
  @ApiProperty({ description: "Employee ID" })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiProperty({ description: "Date (YYYY-MM-DD)" })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ description: "Check-in time (ISO). Optional." })
  @IsOptional()
  @IsString()
  checkInTime?: string;

  @ApiPropertyOptional({ description: "Check-out time (ISO). Optional." })
  @IsOptional()
  @IsString()
  checkOutTime?: string;

  @ApiPropertyOptional({
    description: "Attendance source",
    enum: ["MANUAL", "BIOMETRIC", "API"],
  })
  @IsOptional()
  @IsEnum(["MANUAL", "BIOMETRIC", "API"])
  source?: AttendanceSource;

  @ApiPropertyOptional({
    description: "Attendance status",
    enum: ["PRESENT", "ABSENT", "LATE", "HALF_DAY", "LEAVE"],
  })
  @IsOptional()
  @IsEnum(["PRESENT", "ABSENT", "LATE", "HALF_DAY", "LEAVE"])
  status?: AttendanceStatus;
}

export class CheckInDto {
  @ApiProperty({ description: "Employee ID" })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiPropertyOptional({ description: "Check-in time (ISO). Defaults to now." })
  @IsOptional()
  @IsString()
  checkInTime?: string;

  @ApiPropertyOptional({
    description: "Attendance source",
    enum: ["MANUAL", "BIOMETRIC", "API"],
  })
  @IsOptional()
  @IsEnum(["MANUAL", "BIOMETRIC", "API"])
  source?: AttendanceSource;
}

export class CheckOutDto {
  @ApiProperty({ description: "Employee ID" })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiPropertyOptional({ description: "Check-out time (ISO). Defaults to now." })
  @IsOptional()
  @IsString()
  checkOutTime?: string;
}

export class AttendanceCorrectionDto extends ManualAttendanceDto {
  @ApiPropertyOptional({ description: "Reason for correction" })
  @IsOptional()
  @IsString()
  correctionReason?: string;
}

