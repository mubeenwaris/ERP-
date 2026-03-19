import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class AssignManagerDto {
  @ApiProperty({ description: "Manager employee ID" })
  @IsString()
  @IsNotEmpty()
  managerId: string;
}

