import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { UserStatus } from '@prisma/client';

export class ChangeUserStatusDto {
  @ApiProperty({ 
    example: 'ACTIVE', 
    enum: UserStatus,
    description: 'New user status'
  })
  @IsEnum(UserStatus)
  status: UserStatus;
}

