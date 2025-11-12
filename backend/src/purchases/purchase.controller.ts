import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  Query, 
  UseGuards, 
  Request 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PurchaseService } from './purchase.service';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { UpdatePurchaseOrderDto } from './dto/update-purchase-order.dto';
import { CreatePurchaseReturnDto } from './dto/create-purchase-return.dto';
import { MarkReceivedDto } from './dto/mark-received.dto';
import { PurchaseQueryDto } from './dto/purchase-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TenantClient } from '../common/decorators/tenant-client.decorator';
import { PrismaClient } from '@prisma/client';

@ApiTags('Purchases')
@Controller('purchases')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PurchaseController {
  constructor(private readonly purchaseService: PurchaseService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new purchase order' })
  @ApiResponse({ status: 201, description: 'Purchase order created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Supplier or product not found' })
  create(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createPurchaseOrderDto: CreatePurchaseOrderDto,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    return this.purchaseService.createPurchaseOrder(tenantClient, createPurchaseOrderDto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all purchase orders' })
  @ApiResponse({ status: 200, description: 'Purchase orders retrieved successfully' })
  findAll(@TenantClient() tenantClient: PrismaClient, @Query() queryDto: PurchaseQueryDto) {
    return this.purchaseService.findAll(tenantClient, queryDto);
  }

  @Get('returns')
  @ApiOperation({ summary: 'Get all purchase returns' })
  @ApiResponse({ status: 200, description: 'Purchase returns retrieved successfully' })
  findAllReturns(@TenantClient() tenantClient: PrismaClient, @Query() queryDto: any) {
    return this.purchaseService.findAllReturns(tenantClient, queryDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get purchase order by ID' })
  @ApiResponse({ status: 200, description: 'Purchase order retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  findOne(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string) {
    return this.purchaseService.findOne(tenantClient, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update purchase order' })
  @ApiResponse({ status: 200, description: 'Purchase order updated successfully' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 400, description: 'Cannot update received order' })
  update(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string, 
    @Body() updatePurchaseOrderDto: UpdatePurchaseOrderDto,
    @Request() req: any
  ) {
    const userId = req.user?.id;
    return this.purchaseService.update(tenantClient, id, updatePurchaseOrderDto, userId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete purchase order' })
  @ApiResponse({ status: 200, description: 'Purchase order deleted successfully' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 400, description: 'Cannot delete received order' })
  remove(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string, @Request() req: any) {
    const userId = req.user?.id;
    return this.purchaseService.remove(tenantClient, id, userId);
  }

  @Post(':id/receive')
  @ApiOperation({ summary: 'Mark purchase order as received' })
  @ApiResponse({ status: 200, description: 'Purchase order marked as received' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 400, description: 'Order already received or no warehouse found' })
  markAsReceived(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Body() markReceivedDto: MarkReceivedDto,
    @Request() req: any
  ) {
    const userId = req.user?.id;
    return this.purchaseService.markAsReceived(tenantClient, id, markReceivedDto, userId);
  }

  @Post('returns')
  @ApiOperation({ summary: 'Create purchase return' })
  @ApiResponse({ status: 201, description: 'Purchase return created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  createReturn(
    @TenantClient() tenantClient: PrismaClient,
    @Body() createPurchaseReturnDto: CreatePurchaseReturnDto,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    return this.purchaseService.createPurchaseReturn(tenantClient, createPurchaseReturnDto, userId);
  }

  @Patch('returns/:id/approve')
  @ApiOperation({ summary: 'Approve a purchase return' })
  @ApiResponse({ status: 200, description: 'Purchase return approved successfully' })
  @ApiResponse({ status: 404, description: 'Purchase return not found' })
  @ApiResponse({ status: 400, description: 'Return cannot be approved' })
  approveReturn(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string, @Request() req: any) {
    const userId = req.user?.id;
    return this.purchaseService.approvePurchaseReturn(tenantClient, id, userId);
  }

  @Patch('returns/:id/reject')
  @ApiOperation({ summary: 'Reject a purchase return' })
  @ApiResponse({ status: 200, description: 'Purchase return rejected successfully' })
  @ApiResponse({ status: 404, description: 'Purchase return not found' })
  @ApiResponse({ status: 400, description: 'Return cannot be rejected' })
  rejectReturn(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string, @Request() req: any) {
    const userId = req.user?.id;
    return this.purchaseService.rejectPurchaseReturn(tenantClient, id, userId);
  }

  @Patch('returns/:id/complete')
  @ApiOperation({ summary: 'Mark a purchase return as completed' })
  @ApiResponse({ status: 200, description: 'Purchase return marked as completed successfully' })
  @ApiResponse({ status: 404, description: 'Purchase return not found' })
  @ApiResponse({ status: 400, description: 'Return cannot be completed' })
  completeReturn(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string, @Request() req: any) {
    const userId = req.user?.id;
    return this.purchaseService.completePurchaseReturn(tenantClient, id, userId);
  }

  @Patch(':id/payment')
  @ApiOperation({ summary: 'Update payment for a purchase order' })
  @ApiResponse({ status: 200, description: 'Payment updated successfully' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  @ApiResponse({ status: 400, description: 'Invalid payment amount' })
  async updatePayment(
    @TenantClient() tenantClient: PrismaClient,
    @Param('id') id: string,
    @Body() updatePaymentDto: any,
    @Request() req,
  ) {
    return this.purchaseService.updatePayment(tenantClient, id, updatePaymentDto, req.user.id);
  }

  @Get(':id/payment-history')
  @ApiOperation({ summary: 'Get payment history for a purchase order' })
  @ApiResponse({ status: 200, description: 'Payment history retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  async getPaymentHistory(@TenantClient() tenantClient: PrismaClient, @Param('id') id: string) {
    return this.purchaseService.getPaymentHistory(tenantClient, id);
  }
}
