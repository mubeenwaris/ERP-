import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateBrandingDto {
  @ApiPropertyOptional({
    description: 'Display name that appears in the tenant UI',
    example: 'Acme Retail',
    maxLength: 60,
  })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  brandingName?: string;
}

