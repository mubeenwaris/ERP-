import { PartialType } from "@nestjs/swagger";
import {
  CreatePurchaseItemDto,
  CreatePurchaseOrderDto,
} from "./create-purchase-order.dto";
import { ApiProperty } from "@nestjs/swagger";
import {
  IsOptional,
  IsEnum,
  IsNumber,
  Min,
  IsArray,
  ValidateNested,
  IsUUID,
} from "class-validator";
import { Type } from "class-transformer";

export class UpdatePurchaseItemDto extends CreatePurchaseItemDto {
  @ApiProperty({ example: "uuid-of-purchase-item", required: false })
  @IsOptional()
  @IsUUID()
  id?: string;
}

export class UpdatePurchaseOrderDto extends PartialType(
  CreatePurchaseOrderDto,
) {
  @ApiProperty({ type: [UpdatePurchaseItemDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdatePurchaseItemDto)
  items?: UpdatePurchaseItemDto[];

  @ApiProperty({
    example: "PENDING",
    enum: ["PENDING", "RECEIVED", "PARTIAL", "CANCELLED"],
    required: false,
  })
  @IsOptional()
  @IsEnum(["PENDING", "RECEIVED", "PARTIAL", "CANCELLED"])
  status?: "PENDING" | "RECEIVED" | "PARTIAL" | "CANCELLED";

  @ApiProperty({ example: 500.0, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  amountPaid?: number;

  @ApiProperty({
    example: "PENDING",
    enum: ["PENDING", "PARTIAL", "PAID"],
    required: false,
  })
  @IsOptional()
  @IsEnum(["PENDING", "PARTIAL", "PAID"])
  paymentStatus?: "PENDING" | "PARTIAL" | "PAID";
}
