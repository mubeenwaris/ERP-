import { IsString, IsArray, IsOptional } from "class-validator";
import { Type } from "class-transformer";

export class AssignTerritoryDto {
  @IsOptional()
  @IsString()
  zoneId?: string;

  @IsString()
  areaName: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  region?: string;
}

export class AssignTerritoriesDto {
  @IsArray()
  @Type(() => AssignTerritoryDto)
  territories: AssignTerritoryDto[];
}
