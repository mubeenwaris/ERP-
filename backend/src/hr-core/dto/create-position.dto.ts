import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export class CreatePositionDto {
  @ApiProperty({ description: "Position title" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  title: string;

  @ApiPropertyOptional({ description: "Position description" })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  description?: string;
}

