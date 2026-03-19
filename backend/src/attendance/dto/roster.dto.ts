import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsNotEmpty, IsOptional, IsString } from "class-validator";

export class CreateRosterDto {
  @ApiProperty({ description: "Employee ID" })
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @ApiProperty({ description: "Shift ID" })
  @IsString()
  @IsNotEmpty()
  shiftId: string;

  @ApiProperty({ description: "Roster date (YYYY-MM-DD)" })
  @IsDateString()
  date: string;
}

export class UpdateRosterDto {
  @ApiPropertyOptional({ description: "Employee ID" })
  @IsOptional()
  @IsString()
  employeeId?: string;

  @ApiPropertyOptional({ description: "Shift ID" })
  @IsOptional()
  @IsString()
  shiftId?: string;

  @ApiPropertyOptional({ description: "Roster date (YYYY-MM-DD)" })
  @IsOptional()
  @IsDateString()
  date?: string;
}

export type RosterAssignmentInput = {
  employeeId: string;
  shiftId: string;
  date: string; // YYYY-MM-DD
};

export class GenerateRosterDto {
  @ApiProperty({ description: "Start date (YYYY-MM-DD)" })
  @IsDateString()
  startDate: string;

  @ApiProperty({ description: "End date (YYYY-MM-DD)" })
  @IsDateString()
  endDate: string;

  @ApiProperty({
    description: "Roster assignments",
    type: "array",
    items: {
      type: "object",
      properties: {
        employeeId: { type: "string" },
        shiftId: { type: "string" },
        date: { type: "string", format: "date" },
      },
      required: ["employeeId", "shiftId", "date"],
    },
  })
  assignments: RosterAssignmentInput[];
}

