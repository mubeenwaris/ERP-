import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsUUID } from 'class-validator';

export class UpdateRolePermissionsDto {
  @ApiProperty({ 
    example: ['permission-id-1', 'permission-id-2'],
    description: 'Array of permission IDs to assign to the role',
    type: [String]
  })
  @IsArray()
  @IsUUID(4, { each: true })
  permissionIds: string[];
}

