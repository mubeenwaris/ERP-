import {
  IsString,
  IsOptional,
  IsEmail,
  IsNumber,
  IsEnum,
  Min,
  Max,
  IsBoolean,
} from "class-validator";
import { Type } from "class-transformer";
import { BrokerStatus } from "@prisma/client";

export class CreateBrokerDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  contactPerson?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  zoneId?: string;

  @IsOptional()
  @IsString()
  areaId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  salesTarget?: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  commissionRate: number;

  @IsOptional()
  @IsEnum(BrokerStatus)
  status?: BrokerStatus;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
