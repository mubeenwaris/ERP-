import { Controller, Get, Post, Body, Param, Delete, Patch } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BillService } from '../services/bill.service';
import { CreateBillDto } from '../dto/create-bill.dto';

@ApiTags('Accounts Payable - Bills')
@Controller(['financial/ap/bills', 'ap/bills'])
export class BillController {
  constructor(private readonly billService: BillService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new bill' })
  @ApiResponse({ status: 201, description: 'Bill created successfully' })
  create(@Body() createBillDto: CreateBillDto) {
    return this.billService.createBill(createBillDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all bills' })
  @ApiResponse({ status: 200, description: 'Bills retrieved successfully' })
  findAll() {
    return this.billService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get bill by ID' })
  @ApiResponse({ status: 200, description: 'Bill retrieved successfully' })
  findOne(@Param('id') id: string) {
    return this.billService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete bill' })
  @ApiResponse({ status: 200, description: 'Bill deleted successfully' })
  remove(@Param('id') id: string) {
    return this.billService.delete(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update bill' })
  @ApiResponse({ status: 200, description: 'Bill updated successfully' })
  update(
    @Param('id') id: string,
    @Body() dto: Partial<{ dueDate: Date; status: string }>,
  ) {
    return this.billService.update(id, dto);
  }
}
