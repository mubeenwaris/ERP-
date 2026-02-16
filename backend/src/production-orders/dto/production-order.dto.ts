import { ApiProperty } from "@nestjs/swagger";
import {
  IsString,
  IsEnum,
  IsOptional,
  IsNumber,
  IsUUID,
  IsDateString,
  Min,
  IsArray,
  ValidateIf,
} from "class-validator";
import { Type, Transform } from "class-transformer";

export enum ProductionOrderStatus {
  PENDING = "PENDING",
  DRAFT = "DRAFT",
  APPROVED = "APPROVED",
  PLANNED = "PLANNED",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
  ON_HOLD = "ON_HOLD",
}

export enum ProductionPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

export class CreateProductionOrderDto {
  @ApiProperty({ example: "PO-2024-001", required: false })
  @IsOptional()
  @Transform(({ value }) => {
    // Convert number to string if provided as number
    if (typeof value === "number") {
      return String(value);
    }
    // Return as-is if string or undefined
    return value;
  })
  @ValidateIf((o) => o.orderNumber !== undefined && o.orderNumber !== null)
  @IsString()
  orderNumber?: string;

  @ApiProperty({ example: "Production of Widget A" })
  @IsString()
  title: string;

  @ApiProperty({ example: "Detailed description of production order" })
  @IsString()
  description: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 1000 })
  @IsNumber()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  plantId: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  productionLineId?: string;

  @ApiProperty({ enum: ProductionPriority, default: ProductionPriority.MEDIUM })
  @IsEnum(ProductionPriority)
  priority: ProductionPriority;

  @ApiProperty({ example: "2024-01-15T09:00:00Z" })
  @IsDateString()
  scheduledStartDate: string;

  @ApiProperty({ example: "2024-01-20T17:00:00Z" })
  @IsDateString()
  scheduledEndDate: string;

  @ApiProperty({ example: ["550e8400-e29b-41d4-a716-446655440000"] })
  @IsOptional()
  @IsArray()
  @IsUUID("all", { each: true })
  materialIds?: string[];

  @ApiProperty({
    example: [
      {
        materialId: "550e8400-e29b-41d4-a716-446655440000",
        requiredQuantity: 10,
      },
    ],
  })
  @IsOptional()
  @IsArray()
  materials?: {
    materialId: string;
    requiredQuantity: number;
    warehouseId?: string;
  }[];

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  sourceWarehouseId?: string;

  @ApiProperty({ example: "Additional notes" })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateProductionOrderDto {
  @ApiProperty({ example: "Updated description" })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ example: "Updated detailed description" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 1500 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  quantity?: number;

  @ApiProperty({ enum: ProductionOrderStatus })
  @IsOptional()
  @IsEnum(ProductionOrderStatus)
  status?: ProductionOrderStatus;

  @ApiProperty({ enum: ProductionPriority })
  @IsOptional()
  @IsEnum(ProductionPriority)
  priority?: ProductionPriority;

  @ApiProperty({ example: "2024-01-16T09:00:00Z" })
  @IsOptional()
  @IsDateString()
  scheduledStartDate?: string;

  @ApiProperty({ example: "2024-01-21T17:00:00Z" })
  @IsOptional()
  @IsDateString()
  scheduledEndDate?: string;

  @ApiProperty({ example: "Updated notes" })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ example: 0, required: false })
  @IsOptional()
  @IsNumber()
  completedQuantity?: number;
}

export class ProductionOrderQueryDto {
  @ApiProperty({ example: "DRAFT", required: false })
  @IsOptional()
  @IsEnum(ProductionOrderStatus)
  status?: ProductionOrderStatus;

  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    required: false,
  })
  @IsOptional()
  @IsUUID()
  plantId?: string;

  @ApiProperty({ example: "2024-01-01", required: false })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({ example: "2024-12-31", required: false })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ example: "1", required: false })
  @IsOptional()
  @IsString()
  page?: string;

  @ApiProperty({ example: "10", required: false })
  @IsOptional()
  @IsString()
  limit?: string;
}

export class UpdateProductionOrderMaterialDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty()
  @IsUUID()
  materialId: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  requiredQuantity: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  warehouseId?: string;
}

export class UpdateMaterialsListDto {
  @ApiProperty({ type: [UpdateProductionOrderMaterialDto] })
  @IsArray()
  @ValidateIf((o) => Array.isArray(o.materials))
  materials: UpdateProductionOrderMaterialDto[];
}
