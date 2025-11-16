import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { UserRole } from '@prisma/client';

export class ChangeUserRoleDto {
  @ApiProperty({ 
    example: 'MANAGER', 
    enum: UserRole,
    description: 'New user role'
  })
  @IsEnum(UserRole)
  role: UserRole;
}

