import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class SuperAdminLoginDto {
  @ApiProperty({ 
    example: 'superadmin@malindtech.com',
    description: 'Super admin email address'
  })
  @IsEmail()
  email: string;

  @ApiProperty({ 
    example: 'superadmin123',
    description: 'Super admin password',
    minLength: 6
  })
  @IsString()
  @MinLength(6)
  password: string;
}

