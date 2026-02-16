import { ApiProperty } from "@nestjs/swagger";
import {
  IsString,
  IsEnum,
  IsOptional,
  IsUUID,
  IsNumber,
  Min,
} from "class-validator";
import { WasteType, WasteSourceType } from "@prisma/client";

export class CreateWasteManagementDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  wasteNumber?: string;

  @ApiProperty({ enum: WasteType })
  @IsEnum(WasteType)
  wasteType: WasteType;

  @ApiProperty()
  @IsUUID()
  productId: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  batchId?: string;

  @ApiProperty()
  @IsNumber()
  @Min(0.01)
  quantity: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @ApiProperty()
  @IsString()
  reason: string;

  @ApiProperty({ enum: WasteSourceType })
  @IsEnum(WasteSourceType)
  sourceType: WasteSourceType;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  sourceId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  plantId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  warehouseId?: string;
}

export class UpdateWasteManagementDto {
  @ApiProperty({ enum: WasteType, required: false })
  @IsOptional()
  @IsEnum(WasteType)
  wasteType?: WasteType;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(0.01)
  quantity?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  cost?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  reason?: string;
}
