import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export class ApproveLeaveDto {
  @ApiPropertyOptional({ description: "Remarks" })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  remarks?: string;
}

export class RejectLeaveDto {
  @ApiProperty({ description: "Remarks (required for rejection)" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  remarks: string;
}

export class ListApprovalsQueryDto {
  @ApiPropertyOptional({ description: "Approver employee ID (if omitted, server may use current user context)" })
  @IsOptional()
  @IsString()
  approverId?: string;
}

