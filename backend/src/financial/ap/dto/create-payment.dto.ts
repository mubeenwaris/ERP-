import { IsString, IsDate, IsNumber, IsArray, IsNotEmpty, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePaymentAllocationDto {
  @ApiProperty({ description: 'Bill ID' })
  @IsUUID()
  @IsNotEmpty()
  billId: string;

  @ApiProperty({ description: 'Allocation amount' })
  @IsNumber()
  @IsNotEmpty()
  amount: number;
}

export class CreatePaymentDto {
  @ApiProperty({ description: 'Vendor ID' })
  @IsUUID()
  @IsNotEmpty()
  vendorId: string;

  @ApiProperty({ description: 'Payment amount' })
  @IsNumber()
  @IsNotEmpty()
  amount: number;

  @ApiProperty({ description: 'Payment method' })
  @IsString()
  @IsNotEmpty()
  method: string;

  @ApiProperty({ description: 'Payment allocations', type: [CreatePaymentAllocationDto] })
  @IsArray()
  @IsNotEmpty()
  allocations: CreatePaymentAllocationDto[];
}
