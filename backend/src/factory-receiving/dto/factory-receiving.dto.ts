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
} from "class-validator";
import { Type } from "class-transformer";

export enum ReceivingStatus {
  PENDING = "PENDING",
  INSPECTING = "INSPECTING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  QUARANTINE = "QUARANTINE",
  COMPLETED = "COMPLETED",
}

export enum ReceivingType {
  PURCHASE_ORDER = "PURCHASE_ORDER",
  MATERIAL_TRANSFER = "MATERIAL_TRANSFER",
  RETURN = "RETURN",
  PRODUCTION_RETURN = "PRODUCTION_RETURN",
  OTHER = "OTHER",
}

export enum QualityStatus {
  PENDING = "PENDING",
  PASSED = "PASSED",
  FAILED = "FAILED",
  CONDITIONAL = "CONDITIONAL",
}

export enum InspectionType {
  VISUAL = "VISUAL",
  DIMENSIONAL = "DIMENSIONAL",
  FUNCTIONAL = "FUNCTIONAL",
  LAB_TEST = "LAB_TEST",
  DOCUMENTATION = "DOCUMENTATION",
}

export class CreateFactoryReceivingDto {
  @ApiProperty({ example: "FR-2024-001" })
  @IsString()
  receivingNumber: string;

  @ApiProperty({ example: "Receiving raw materials from supplier" })
  @IsString()
  title: string;

  @ApiProperty({ example: "Detailed description of receiving operation" })
  @IsString()
  description: string;

  @ApiProperty({ enum: ReceivingType })
  @IsEnum(ReceivingType)
  receivingType: ReceivingType;

  @ApiProperty({ example: "2024-01-15T09:00:00Z" })
  @IsDateString()
  receivedDate: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  warehouseId: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  purchaseOrderId?: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  materialTransferId?: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  supplierId?: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  receivedById?: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  inspectedById?: string;

  @ApiProperty({ example: "Additional notes" })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ example: "Delivery vehicle details" })
  @IsOptional()
  @IsString()
  vehicleDetails?: string;

  @ApiProperty({ example: "DRN123456" })
  @IsOptional()
  @IsString()
  deliveryNoteNumber?: string;

  @ApiProperty({
    example: [
      {
        materialId: "550e8400-e29b-41d4-a716-446655440000",
        expectedQuantity: 100,
        receivedQuantity: 98,
      },
    ],
  })
  @IsArray()
  items: Array<{
    materialId: string;
    expectedQuantity: number;
    receivedQuantity: number;
    batchNumber?: string;
    expiryDate?: string;
    specifications?: string;
  }>;
}

export class UpdateFactoryReceivingDto {
  @ApiProperty({ example: "Updated description" })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ example: "Updated detailed description" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: ReceivingStatus })
  @IsOptional()
  @IsEnum(ReceivingStatus)
  status?: ReceivingStatus;

  @ApiProperty({ example: "2024-01-16T09:00:00Z" })
  @IsOptional()
  @IsDateString()
  receivedDate?: string;

  @ApiProperty({ example: "Updated notes" })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  inspectedById?: string;

  @ApiProperty({ example: "Inspection comments" })
  @IsOptional()
  @IsString()
  inspectionComments?: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  approvedById?: string;

  @ApiProperty({ example: "Approval comments" })
  @IsOptional()
  @IsString()
  approvalComments?: string;
}

export class FactoryReceivingQueryDto {
  @ApiProperty({ example: "PENDING", required: false })
  @IsOptional()
  @IsEnum(ReceivingStatus)
  status?: ReceivingStatus;

  @ApiProperty({ example: "PURCHASE_ORDER", required: false })
  @IsOptional()
  @IsEnum(ReceivingType)
  receivingType?: ReceivingType;

  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    required: false,
  })
  @IsOptional()
  @IsUUID()
  warehouseId?: string;

  @ApiProperty({
    example: "550e8400-e29b-41d4-a716-446655440000",
    required: false,
  })
  @IsOptional()
  @IsUUID()
  supplierId?: string;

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

export class CreateReceivingItemDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  materialId: string;

  @ApiProperty({ example: 100 })
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  expectedQuantity: number;

  @ApiProperty({ example: 98 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  receivedQuantity: number;

  @ApiProperty({ example: "BATCH001" })
  @IsOptional()
  @IsString()
  batchNumber?: string;

  @ApiProperty({ example: "2025-12-31" })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @ApiProperty({ example: "Specific requirements" })
  @IsOptional()
  @IsString()
  specifications?: string;
}

export class UpdateReceivingItemDto {
  @ApiProperty({ example: 98 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  receivedQuantity?: number;

  @ApiProperty({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  rejectedQuantity?: number;

  @ApiProperty({ example: "BATCH001" })
  @IsOptional()
  @IsString()
  batchNumber?: string;

  @ApiProperty({ example: "2025-12-31" })
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @ApiProperty({ example: "Updated specifications" })
  @IsOptional()
  @IsString()
  specifications?: string;

  @ApiProperty({ example: "Receiving notes" })
  @IsOptional()
  @IsString()
  receivingNotes?: string;
}

export class CreateQualityInspectionDto {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID()
  receivingItemId: string;

  @ApiProperty({ enum: InspectionType })
  @IsEnum(InspectionType)
  inspectionType: InspectionType;

  @ApiProperty({ enum: QualityStatus })
  @IsEnum(QualityStatus)
  qualityStatus: QualityStatus;

  @ApiProperty({ example: "Inspection results" })
  @IsString()
  results: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsOptional()
  @IsUUID()
  inspectedById?: string;

  @ApiProperty({ example: "Additional notes" })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({
    example: ["Detailed observation 1", "Detailed observation 2"],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  observations?: string[];
}
