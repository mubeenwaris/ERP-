import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { Prisma, PrismaClient, SaleReturnStatus, RefundStatus } from '@prisma/client';
import { StockTransactionsService } from '../stock-transactions/stock-transactions.service';
import { AuditService } from '../audit/audit.service';
import { CashInHandService } from '../cash-in-hand/cash-in-hand.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { AddPaymentDto } from './dto/add-payment.dto';
import { RefundSaleDto } from './dto/refund-sale.dto';
import { SaleFiltersDto } from './dto/sale-filters.dto';
import { UpdateSaleStatusDto } from './dto/update-sale-status.dto';
import { HoldInvoiceDto } from './dto/hold-invoice.dto';
import { createPaginatedResponse } from '../common/utils/pagination.helper';
import { SaleStatus, PaymentStatus, SaleType, ItemType, DiscountType, PaymentMethod } from '@prisma/client';
import PDFDocument from 'pdfkit';
import {
  CreateSaleReturnDto,
  SaleReturnFiltersDto,
  ProcessSaleReturnDto,
  CancelSaleReturnDto,
} from './dto/create-sale-return.dto';
import { MasterPrismaService } from '../master-prisma/master-prisma.service';

const DEFAULT_TRANSACTION_TIMEOUT_MS = 20000;

@Injectable()
export class PosService {
  constructor(
    private stockTransactionsService: StockTransactionsService,
    private auditService: AuditService,
    private cashInHandService: CashInHandService,
    private masterPrisma: MasterPrismaService,
  ) {}

  private async getBrandingName(tenantId: string): Promise<string> {
    try {
      const tenant = await this.masterPrisma.tenant.findUnique({
        where: { id: tenantId },
        select: { brandingName: true, name: true },
      });
      return tenant?.brandingName?.trim() || tenant?.name || 'Malind Tech';
    } catch (error) {
      return 'Malind Tech';
    }
  }

  private getPrisma(tenantClient?: PrismaClient | Prisma.TransactionClient): PrismaClient | Prisma.TransactionClient {
    if (!tenantClient) {
      throw new BadRequestException('Tenant context is required for POS operations');
    }

    return tenantClient;
  }

  async createSale(tenantClient: PrismaClient, createSaleDto: CreateSaleDto, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    const { items, payments, ...saleData } = createSaleDto;

    // Validate location exists
    const location = await prisma.location.findUnique({
      where: { id: saleData.locationId },
    });
    if (!location) {
      throw new NotFoundException('Location not found');
    }

    // Validate customer if provided
    if (saleData.customerId) {
      const customer = await prisma.customer.findUnique({
        where: { id: saleData.customerId },
      });
      if (!customer) {
        throw new NotFoundException('Customer not found');
      }
    }

    // Validate products and stock for PRODUCT items
    await this.validateStock(prisma, items, saleData.locationId);

    // Build cost map for products to ensure sale items capture cost price
    const productCostMap = new Map<string, number>();
    const productIds = Array.from(
      new Set(
        items
          .map((item) => item.productId)
          .filter((productId): productId is string => typeof productId === 'string' && productId.length > 0),
      ),
    );

    if (productIds.length > 0) {
      const productCosts = await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, costPrice: true },
      });

      productCosts.forEach((product) => {
        productCostMap.set(product.id, Number(product.costPrice || 0));
      });
    }

    // Use the tax rate from frontend (default to 0 if not provided)
    const taxRate = saleData.taxRate !== undefined ? Number(saleData.taxRate) : 0;
    
    console.log('Backend received sale data:', {
      taxRate: taxRate,
      totalAmount: saleData.totalAmount,
      itemsCount: items.length
    });
    
    // Calculate totals using the tax rate from frontend
    const calculations = this.calculateTotals(
      items,
      taxRate,
      saleData.discountType,
      saleData.discountValue || 0,
    );

    // If frontend provided totalAmount, prefer it to ensure exact match
    // This fixes issues where frontend and backend calculations differ
    let finalTotalAmount = calculations.totalAmount;
    let finalTaxAmount = calculations.taxAmount;
    
    // If tax rate is explicitly 0, ensure tax amount is 0 regardless of calculations
    if (taxRate === 0 || taxRate === null || taxRate === undefined) {
      finalTaxAmount = 0;
      // Recalculate total without tax
      finalTotalAmount = calculations.subtotal - calculations.discountAmount;
      console.log('Tax rate is 0, setting tax amount to 0 and recalculating total:', {
        subtotal: calculations.subtotal,
        discount: calculations.discountAmount,
        finalTotal: finalTotalAmount
      });
    }
    
    // Check if frontend provided totalAmount (meaning it was calculated on frontend)
    if (saleData.totalAmount !== undefined) {
      const frontendTotal = Number(saleData.totalAmount);
      const backendTotal = finalTotalAmount;
      const difference = Math.abs(frontendTotal - backendTotal);
      
      // If tax rate is 0 and frontend provided total, trust the frontend total
      // (frontend calculated with taxRate=0, so we should match it)
      if (taxRate === 0 || taxRate === null || taxRate === undefined) {
        finalTotalAmount = frontendTotal;
        finalTaxAmount = 0;
        console.log('Tax rate is 0, using frontend total and setting tax to 0:', {
          frontendTotal,
          finalTotal: finalTotalAmount,
          finalTax: finalTaxAmount
        });
      } else if (difference < 0.01) {
        // If difference is small (likely due to rounding), use frontend value
        // This ensures frontend and backend match exactly
        finalTotalAmount = frontendTotal;
        
        // Calculate tax amount from frontend total
        const subtotalAfterDiscount = calculations.subtotal - calculations.discountAmount;
        finalTaxAmount = frontendTotal - subtotalAfterDiscount;
        // Ensure tax amount is not negative
        if (finalTaxAmount < 0) {
          finalTaxAmount = 0;
        }
      } else {
        // If difference is large, log warning but use backend calculation
        console.warn('Frontend and backend totals differ significantly:', {
          frontendTotal,
          backendTotal,
          difference,
          taxRate
        });
      }
    }
    
    // Log for debugging
    console.log('Sale calculation:', {
      taxRate,
      frontendTotal: saleData.totalAmount,
      backendTotal: calculations.totalAmount,
      finalTotal: finalTotalAmount,
      backendTax: calculations.taxAmount,
      finalTax: finalTaxAmount,
      subtotal: calculations.subtotal,
      discount: calculations.discountAmount
    });

    // Create sale in transaction with retry for unique constraint on saleNumber
    let lastError: any;
    for (let attempt = 0; attempt < 3; attempt++) {
      // Generate sale number per attempt
      const saleNumber = await this.generateSaleNumber(prisma);

      try {
        const result = await tenantClient.$transaction(async (tx) => {
      // Create sale record - filter out non-database fields
      if (saleData.isCreditSale && !saleData.customerId) {
        throw new BadRequestException('Credit sales require a customer');
      }
      const { discountValue, isCreditSale: creditSaleFlag, amountPaid: paidAmount, totalAmount: saleTotal, ...saleDataWithoutExtra } = saleData;
      const sale = await tx.sale.create({
        data: {
          ...saleDataWithoutExtra,
          saleNumber,
          subtotal: calculations.subtotal,
          taxAmount: finalTaxAmount,
          discountRate: discountValue, // Map discountValue to discountRate
          discountAmount: calculations.discountAmount,
          totalAmount: finalTotalAmount,
          amountPaid: 0,
          changeGiven: 0,
          paymentStatus: PaymentStatus.PENDING,
          status: SaleStatus.DRAFT,
          createdBy: userId,
        },
      });

      // Create sale items
      const saleItems = await Promise.all(
        items.map(async (item) => {
          const itemCalculations = this.calculateItemTotals(item);
          const inferredCost =
            (typeof item.productId === 'string' && productCostMap.get(item.productId)) ||
            Number((item as any).costPrice || 0) ||
            0;
          return tx.saleItem.create({
            data: {
              ...item,
              ...itemCalculations,
              saleId: sale.id,
              costPrice: inferredCost,
            },
          });
        }),
      );

      // Create stock transactions for PRODUCT items
      await this.createStockTransactions(tenantClient, sale, items, saleData.locationId, userId, tx);

      // Create payments if provided
      let totalPaid = 0;
      if (payments && payments.length > 0) {
        const paymentRecords = await Promise.all(
          payments.map((payment) =>
            tx.payment.create({
              data: {
                ...payment,
                saleId: sale.id,
                processedBy: userId,
              },
            }),
          ),
        );
        totalPaid = paymentRecords.reduce((sum, payment) => sum + Number(payment.amount), 0);
      }

      // Determine sale status based on payment and credit sale flag
      const isCreditSale = creditSaleFlag || false;
      // Use small tolerance (0.01) for floating point comparison to handle rounding differences
      const totalAmountNum = Number(sale.totalAmount);
      const isFullyPaid = totalPaid >= totalAmountNum - 0.01; // Allow 1 cent tolerance for rounding
      const isPartiallyPaid = totalPaid > 0 && totalPaid < totalAmountNum - 0.01;
      
      let finalStatus: SaleStatus;
      let finalPaymentStatus: PaymentStatus;
      
      if (isCreditSale) {
        // Credit sale - customer will pay later
        finalStatus = SaleStatus.CREDIT;
        finalPaymentStatus = isFullyPaid ? PaymentStatus.PAID : 
                           isPartiallyPaid ? PaymentStatus.PARTIAL : PaymentStatus.PENDING;
      } else if (isFullyPaid) {
        // Fully paid
        finalStatus = SaleStatus.COMPLETED;
        finalPaymentStatus = PaymentStatus.PAID;
      } else if (isPartiallyPaid) {
        // Partially paid
        finalStatus = SaleStatus.PARTIAL;
        finalPaymentStatus = PaymentStatus.PARTIAL;
      } else {
        // No payment
        finalStatus = SaleStatus.DRAFT;
        finalPaymentStatus = PaymentStatus.PENDING;
      }

      // Calculate amount paid (capped at total amount to prevent change from affecting customer balance)
      const actualAmountPaid = Math.min(totalPaid, Number(sale.totalAmount));
      const changeGiven = Math.max(0, totalPaid - Number(sale.totalAmount));

      // Update sale with payment info
      const updatedSale = await tx.sale.update({
        where: { id: sale.id },
        data: {
          amountPaid: actualAmountPaid, // Cap at total amount - change doesn't affect customer balance
          changeGiven: changeGiven,
          paymentStatus: finalPaymentStatus,
          status: finalStatus,
          completedAt: (finalStatus === SaleStatus.COMPLETED || finalStatus === SaleStatus.CREDIT) ? new Date() : null,
        },
      });

      // Note: Customer balance update moved outside transaction to prevent timeout

          return { sale, updatedSale, finalStatus, totalPaid, actualAmountPaid };
        }, {
          maxWait: 10000, // Maximum time to wait for a transaction slot (10 seconds)
          timeout: 30000, // Maximum time the transaction can run (30 seconds)
        });

        // Success: proceed with post-transaction updates and return
        // Update customer balance after transaction completes to avoid timeout
        if (saleData.customerId) {
          try {
            const remainingBalance = Number(result.updatedSale.totalAmount) - result.actualAmountPaid;
            
            if (remainingBalance > 0) {
              await prisma.customer.update({
                where: { id: saleData.customerId },
                data: {
                  balance: { increment: remainingBalance },
                  totalPurchases: { increment: Number(result.updatedSale.totalAmount) },
                  lastPurchaseDate: new Date()
                }
              });
            } else if (remainingBalance < 0) {
              await prisma.customer.update({
                where: { id: saleData.customerId },
                data: {
                  balance: { increment: remainingBalance },
                  totalPurchases: { increment: Number(result.updatedSale.totalAmount) },
                  lastPurchaseDate: new Date()
                }
              });
            } else {
              await prisma.customer.update({
                where: { id: saleData.customerId },
                data: {
                  totalPurchases: { increment: Number(result.updatedSale.totalAmount) },
                  lastPurchaseDate: new Date()
                }
              });
            }
          } catch (error) {
            console.error('Error updating customer balance:', error);
            // Don't fail the sale if customer balance update fails
          }
        }

        // Create cash transactions for cash payments
        if (payments && payments.length > 0 && result.actualAmountPaid > 0) {
          try {
            // Filter cash payments
            const cashPayments = payments.filter(p => p.paymentMethod === PaymentMethod.CASH);
            
            if (cashPayments.length > 0) {
              // Calculate total cash paid (proportional to actual amount paid)
              const totalCashPaid = cashPayments.reduce((sum, p) => sum + Number(p.amount), 0);
              const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount), 0);
              
              // Calculate cash portion of actual amount paid (proportionally)
              // This handles cases where there are multiple payment methods
              const cashPortion = totalPaid > 0 
                ? (totalCashPaid / totalPaid) * result.actualAmountPaid 
                : result.actualAmountPaid;
              
              // Create a single cash transaction for the cash portion of the sale
              // Only record actual amount paid (not change given)
              if (cashPortion > 0) {
                await this.cashInHandService.createTransaction(
                  tenantClient,
                  {
                    locationId: saleData.locationId,
                    type: 'CASH_SALE',
                    amount: cashPortion,
                    description: `Cash sale - ${result.sale.saleNumber}`,
                    reference: result.sale.saleNumber,
                    referenceType: 'SALE',
                    transactionDate: new Date().toISOString(),
                  },
                  userId,
                );
              }
            }
          } catch (cashError) {
            console.error('Error creating cash transaction:', cashError);
            // Don't fail the sale if cash transaction creation fails
          }
        }

        // Log audit trail after transaction completes to avoid timeout
        try {
          await this.auditService.log(
            prisma,
            userId,
            'Sale',
            result.sale.id,
            'CREATE',
            null,
            {
              saleNumber: result.sale.saleNumber,
              customerId: saleData.customerId,
              locationId: saleData.locationId,
              totalAmount: result.sale.totalAmount,
              status: result.updatedSale.status,
            },
          );
        } catch (auditError) {
          console.warn(`Failed to log audit trail for sale: ${auditError.message}`);
        }

        return result.updatedSale;
      } catch (e: any) {
        lastError = e;
        // Retry on unique constraint violation for saleNumber
        if (e && e.code === 'P2002') {
          continue;
        }
        throw e;
      }
    }
    // If we exhaust retries
    throw lastError;
  }

  async getSales(tenantClient: PrismaClient, filters: SaleFiltersDto) {
    const prisma = this.getPrisma(tenantClient);
    const { page = 1, limit = 10, ...filterParams } = filters;
    const pageNumber = Number(page) || 1;
    const limitNumber = Number(limit) || 10;
    const skip = (pageNumber - 1) * limitNumber;

    const where: any = {};

    // Apply filters
    if (filterParams.startDate || filterParams.endDate) {
      where.saleDate = {};
      if (filterParams.startDate) {
        where.saleDate.gte = new Date(filterParams.startDate);
      }
      if (filterParams.endDate) {
        where.saleDate.lte = new Date(filterParams.endDate);
      }
    }

    if (filterParams.locationId) where.locationId = filterParams.locationId;
    if (filterParams.customerId) where.customerId = filterParams.customerId;
    if (filterParams.createdBy) where.createdBy = filterParams.createdBy;
    
    // Handle single status or multiple statuses
    if (filterParams.status) {
      where.status = filterParams.status;
    } else if (filterParams.statuses) {
      const statusArray = filterParams.statuses.split(',').map(s => s.trim());
      where.status = { in: statusArray };
    }
    
    if (filterParams.paymentStatus) where.paymentStatus = filterParams.paymentStatus;
    if (filterParams.saleType) where.saleType = filterParams.saleType;
    if (filterParams.saleNumber) where.saleNumber = { contains: filterParams.saleNumber };

    const [sales, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        skip,
        take: limitNumber,
        orderBy: { saleDate: 'desc' },
        include: {
          customer: { select: { id: true, name: true, email: true, balance: true } },
          location: { select: { id: true, name: true } },
          creator: { select: { id: true, name: true, email: true } },
          payments: {
            select: {
              id: true,
              amount: true,
              paymentMethod: true,
              referenceNumber: true,
              paymentDate: true,
              notes: true,
            },
            orderBy: { paymentDate: 'desc' }
          },
          _count: { select: { saleItems: true, payments: true } },
        },
      }),
      prisma.sale.count({ where }),
    ]);

    return createPaginatedResponse(sales, total, pageNumber, limitNumber);
  }

  async getSalesStats(tenantClient: PrismaClient, filters: SaleFiltersDto) {
    const prisma = this.getPrisma(tenantClient);
    const where: any = {};

    // Apply same filters as getSales
    if (filters.startDate || filters.endDate) {
      where.saleDate = {};
      if (filters.startDate) {
        where.saleDate.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.saleDate.lte = new Date(filters.endDate);
      }
    }

    if (filters.locationId) where.locationId = filters.locationId;
    if (filters.customerId) where.customerId = filters.customerId;
    if (filters.createdBy) where.createdBy = filters.createdBy;
    if (filters.status) where.status = filters.status;
    if (filters.paymentStatus) where.paymentStatus = filters.paymentStatus;
    if (filters.saleType) where.saleType = filters.saleType;
    if (filters.saleNumber) where.saleNumber = { contains: filters.saleNumber };

    // Get aggregated statistics
    const [totalSales, totalAmount, pendingPayments] = await Promise.all([
      prisma.sale.count({ where }),
      prisma.sale.aggregate({
        where,
        _sum: { totalAmount: true },
      }),
      prisma.sale.count({
        where: { ...where, paymentStatus: 'PENDING' },
      }),
    ]);

    const totalAmountValue = Number(totalAmount._sum.totalAmount || 0);
    const averageValue = totalSales > 0 ? totalAmountValue / totalSales : 0;

    return {
      totalSales,
      totalAmount: totalAmountValue,
      averageValue,
      pendingPayments,
    };
  }

  async getSaleById(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        customer: true,
        location: true,
        creator: { select: { id: true, name: true, email: true } },
        canceller: { select: { id: true, name: true, email: true } },
        saleItems: {
          include: { product: true },
        },
        payments: {
          include: { processor: { select: { id: true, name: true, email: true } } },
        },
        receipts: {
          include: { generator: { select: { id: true, name: true, email: true } } },
        },
        stockTransactions: true,
        refunds: {
          include: {
            processor: { select: { id: true, name: true, email: true } },
            approver: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    if (!sale) {
      throw new NotFoundException('Sale not found');
    }

    return sale;
  }

  async updateSaleStatus(tenantClient: PrismaClient, id: string, updateSaleStatusDto: UpdateSaleStatusDto, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    const sale = await this.getSaleById(tenantClient, id);

    // Validate status transitions
    this.validateStatusTransition(sale.status, updateSaleStatusDto.status);

    return tenantClient.$transaction(async (tx) => {
      const updatedSale = await tx.sale.update({
        where: { id },
        data: {
          status: updateSaleStatusDto.status,
          cancelledAt: updateSaleStatusDto.status === SaleStatus.CANCELLED ? new Date() : null,
          cancelledBy: updateSaleStatusDto.status === SaleStatus.CANCELLED ? userId : null,
          cancellationReason: updateSaleStatusDto.reason,
          completedAt: updateSaleStatusDto.status === SaleStatus.COMPLETED ? new Date() : sale.completedAt,
        },
        include: {
          customer: true,
          location: true,
          creator: { select: { id: true, name: true, email: true } },
          saleItems: { include: { product: true } },
          payments: true,
        },
      });

      // If cancelling a completed sale, reverse stock transactions
      if (sale.status === SaleStatus.COMPLETED && updateSaleStatusDto.status === SaleStatus.CANCELLED) {
        await this.reverseStockTransactions(tenantClient, id, userId, tx);
      }

      // Log audit trail
      await this.auditService.log(
        tx,
        userId,
        'Sale',
        id,
        'UPDATE',
        { status: sale.status },
        { status: updateSaleStatusDto.status, reason: updateSaleStatusDto.reason },
      );

      return updatedSale;
    });
  }

  async addPayment(tenantClient: PrismaClient, saleId: string, addPaymentDto: AddPaymentDto, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    const sale = await this.getSaleById(tenantClient, saleId);

    if (sale.status === SaleStatus.CANCELLED || sale.status === SaleStatus.REFUNDED) {
      throw new BadRequestException('Cannot add payment to cancelled or refunded sale');
    }

    return tenantClient.$transaction(async (tx) => {
      // Create payment
      const payment = await tx.payment.create({
        data: {
          ...addPaymentDto,
          saleId,
          processedBy: userId,
        },
      });

      // Create customer payment record for ledger tracking
      if (sale.customerId) {
        await tx.customerPayment.create({
          data: {
            saleId,
            amount: addPaymentDto.amount,
            paymentMethod: addPaymentDto.paymentMethod,
            referenceNumber: addPaymentDto.referenceNumber,
            notes: addPaymentDto.notes,
            processedBy: userId,
          },
        });
      }

      // Calculate new totals
      const allPayments = await tx.payment.findMany({
        where: { saleId },
      });
      const totalPaid = allPayments.reduce((sum, p) => sum + Number(p.amount), 0);

      // Determine new sale status
      const isFullyPaid = totalPaid >= Number(sale.totalAmount);
      const isPartiallyPaid = totalPaid > 0 && totalPaid < Number(sale.totalAmount);
      
      let newStatus: SaleStatus;
      let newPaymentStatus: PaymentStatus;
      
      if (isFullyPaid) {
        newStatus = SaleStatus.COMPLETED;
        newPaymentStatus = PaymentStatus.PAID;
      } else if (isPartiallyPaid) {
        newStatus = SaleStatus.PARTIAL;
        newPaymentStatus = PaymentStatus.PARTIAL;
      } else {
        newStatus = sale.status;
        newPaymentStatus = PaymentStatus.PENDING;
      }

      // Calculate amount paid (capped at total amount to prevent change from affecting customer balance)
      const actualAmountPaid = Math.min(totalPaid, Number(sale.totalAmount));
      const changeGiven = Math.max(0, totalPaid - Number(sale.totalAmount));

      // Update sale
      const updatedSale = await tx.sale.update({
        where: { id: saleId },
        data: {
          amountPaid: actualAmountPaid, // Cap at total amount - change doesn't affect customer balance
          changeGiven: changeGiven,
          paymentStatus: newPaymentStatus,
          status: newStatus,
          completedAt: isFullyPaid ? new Date() : sale.completedAt,
        },
        include: {
          customer: true,
          location: true,
          creator: { select: { id: true, name: true, email: true } },
          saleItems: { include: { product: true } },
          payments: true,
        },
      });

      // Update customer balance
      if (sale.customerId) {
        const previousAmountPaid = Number(sale.amountPaid);
        const paymentAmount = Number(addPaymentDto.amount);
        
        // Calculate the effective payment amount (capped at remaining balance)
        const remainingBalance = Number(sale.totalAmount) - previousAmountPaid;
        const effectivePaymentAmount = Math.min(paymentAmount, remainingBalance);
        
        // Reduce customer balance by the effective payment amount only
        await tx.customer.update({
          where: { id: sale.customerId },
          data: {
            balance: {
              decrement: effectivePaymentAmount
            }
          }
        });

        // Update customer stats if fully paid
        if (isFullyPaid && sale.status !== SaleStatus.COMPLETED) {
          await this.updateCustomerStats(sale.customerId, Number(sale.totalAmount), tx);
        }
      }

      // Log audit trail
      await this.auditService.log(
        tx,
        userId,
        'Payment',
        payment.id,
        'CREATE',
        null,
        {
          saleId,
          amount: payment.amount,
          method: payment.paymentMethod,
          totalPaid,
        },
      );

      return updatedSale;
    }).then(async (updatedSale) => {
      // Create cash transaction for cash payments (outside transaction to avoid timeout)
      if (addPaymentDto.paymentMethod === PaymentMethod.CASH) {
        try {
          // Only record actual amount paid (capped at remaining balance)
          const previousAmountPaid = Number(sale.amountPaid);
          const remainingBalance = Number(sale.totalAmount) - previousAmountPaid;
          const cashAmount = Math.min(Number(addPaymentDto.amount), remainingBalance);
          
          await this.cashInHandService.createTransaction(
            tenantClient,
            {
              locationId: sale.locationId,
              type: 'CASH_SALE',
              amount: cashAmount,
              description: `Cash payment - ${sale.saleNumber}`,
              reference: sale.saleNumber,
              referenceType: 'SALE',
              transactionDate: new Date().toISOString(),
            },
            userId,
          );
        } catch (cashError) {
          console.error('Error creating cash transaction:', cashError);
          // Don't fail the payment if cash transaction creation fails
        }
      }

      return updatedSale;
    });
  }

  async processRefund(
    tenantClient: PrismaClient,
    saleId: string,
    refundSaleDto: RefundSaleDto,
    userId: string,
    userRole: string,
  ) {
    // Check if user has ADMIN role
    if (userRole !== 'ADMIN') {
      throw new ForbiddenException('Only administrators can process refunds');
    }

    const prisma = this.getPrisma(tenantClient);
    const sale = await this.getSaleById(tenantClient, saleId);

    // Check if sale can be refunded - validate status and payment status first
    if (sale.status === SaleStatus.CANCELLED) {
      throw new BadRequestException('Cannot refund a cancelled sale');
    }

    if (sale.status === SaleStatus.REFUNDED || sale.paymentStatus === PaymentStatus.REFUNDED) {
      throw new BadRequestException('This sale has already been refunded');
    }

    if (sale.status !== SaleStatus.COMPLETED) {
      throw new BadRequestException('Can only refund completed sales');
    }

    const refundAmount = refundSaleDto.refundType === 'FULL' 
      ? Number(sale.totalAmount) 
      : refundSaleDto.refundAmount!;

    if (refundAmount <= 0) {
      throw new BadRequestException('Refund amount must be greater than 0');
    }

    if (refundAmount > Number(sale.totalAmount)) {
      throw new BadRequestException('Refund amount cannot exceed sale total');
    }

    // For partial refunds, check that we're not refunding more than was paid
    if (refundSaleDto.refundType === 'PARTIAL' && refundAmount > Number(sale.amountPaid)) {
      throw new BadRequestException('Partial refund amount cannot exceed amount paid');
    }

    // Generate refund number
    const refundNumber = await this.generateRefundNumber(prisma);

    return tenantClient.$transaction(async (tx) => {
      // Create refund record
      const refund = await tx.saleRefund.create({
        data: {
          originalSaleId: saleId,
          refundNumber,
          refundType: refundSaleDto.refundType,
          refundAmount,
          refundMethod: refundSaleDto.refundMethod,
          reason: refundSaleDto.reason,
          processedBy: userId,
          approvedBy: userId, // Auto-approve for now
          notes: refundSaleDto.notes,
        },
      });

      // Update original sale
      // For full refunds, mark as REFUNDED. For partial refunds, keep as COMPLETED but update amountPaid
      const newAmountPaid = Math.max(0, Number(sale.amountPaid) - refundAmount);
      const isFullRefund = refundSaleDto.refundType === 'FULL' || refundAmount >= Number(sale.totalAmount);
      
      await tx.sale.update({
        where: { id: saleId },
        data: {
          status: isFullRefund ? SaleStatus.REFUNDED : SaleStatus.COMPLETED,
          paymentStatus: isFullRefund ? PaymentStatus.REFUNDED : PaymentStatus.PARTIAL,
          amountPaid: newAmountPaid, // Update amount paid after refund
        },
      });

      // Create reverse stock transactions (restore inventory)
      // Only reverse stock if sale has product items
      try {
        await this.reverseStockTransactions(tenantClient, saleId, userId, tx);
      } catch (error) {
        // Log error but don't fail the refund if stock reversal fails
        console.error('Error reversing stock transactions:', error);
        // Re-throw if it's a validation error
        if (error instanceof NotFoundException || error instanceof BadRequestException) {
          throw error;
        }
        // For other errors, continue with refund but log it
      }

      // Create refund payment record (negative amount)
      await tx.payment.create({
        data: {
          saleId,
          paymentMethod: refundSaleDto.refundMethod,
          amount: -refundAmount,
          referenceNumber: refundNumber,
          processedBy: userId,
          notes: `Refund: ${refundSaleDto.reason}`,
        },
      });

      // Update customer balance if sale had a customer
      // Refunding reduces the amount they owe (or increases their credit if they paid)
      if (sale.customerId) {
        try {
          // If customer paid, refund reduces their balance (they get money back)
          // If customer had credit sale, refund reduces what they owe
          await tx.customer.update({
            where: { id: sale.customerId },
            data: {
              balance: {
                decrement: refundAmount, // Reduce what they owe (or give them credit back)
              },
            },
          });
        } catch (customerError) {
          console.error('Error updating customer balance:', customerError);
          // Don't fail the refund if customer update fails, but log it
        }
      }

      // Log audit trail
      try {
        await this.auditService.log(
          tx,
          userId,
          'SaleRefund',
          refund.id,
          'CREATE',
          null,
          {
            originalSaleId: saleId,
            refundAmount,
            reason: refundSaleDto.reason,
          },
        );
      } catch (auditError) {
        console.error('Error logging audit trail:', auditError);
        // Don't fail the refund if audit log fails
      }

      return refund;
    }).then(async (refund) => {
      // Create cash transaction for cash refunds (outside transaction to avoid timeout)
      if (refundSaleDto.refundMethod === PaymentMethod.CASH) {
        try {
          await this.cashInHandService.createTransaction(
            tenantClient,
            {
              locationId: sale.locationId,
              type: 'REFUND',
              amount: refundAmount, // Positive amount for cash going out
              description: `Cash refund - ${sale.saleNumber}`,
              reference: refundNumber,
              referenceType: 'REFUND',
              transactionDate: new Date().toISOString(),
            },
            userId,
          );
        } catch (cashError) {
          console.error('Error creating cash refund transaction:', cashError);
          // Don't fail the refund if cash transaction creation fails
        }
      }

      return refund;
    });
  }

  async createSaleReturn(
    tenantClient: PrismaClient,
    saleId: string,
    createSaleReturnDto: CreateSaleReturnDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    const { items, refundMethod } = createSaleReturnDto;

    if (!items || items.length === 0) {
      throw new BadRequestException('At least one item must be selected for return');
    }

    const trimmedReason = createSaleReturnDto.reason?.trim();
    if (!trimmedReason) {
      throw new BadRequestException('Reason for return is required');
    }

    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        saleItems: true,
        customer: true,
      },
    });

    if (!sale) {
      throw new NotFoundException('Sale not found');
    }

    const allowedSaleStatuses: SaleStatus[] = [SaleStatus.COMPLETED, SaleStatus.PARTIAL, SaleStatus.REFUNDED];
    if (!allowedSaleStatuses.includes(sale.status)) {
      throw new BadRequestException('Only completed sales can be returned');
    }

    const locationId = createSaleReturnDto.locationId || sale.locationId;
    if (locationId !== sale.locationId) {
      throw new BadRequestException('Sale returns must be processed at the original sale location');
    }

    const location = await prisma.location.findUnique({
      where: { id: locationId },
    });

    if (!location) {
      throw new NotFoundException('Location not found');
    }

    const saleItemsMap = new Map(sale.saleItems.map((item) => [item.id, item]));
    const duplicateGuard = new Set<string>();

    for (const item of items) {
      if (duplicateGuard.has(item.originalSaleItemId)) {
        throw new BadRequestException('Duplicate sale items are not allowed in a single return');
      }
      duplicateGuard.add(item.originalSaleItemId);
    }

    const returnableMap = await this.getReturnableQuantityMap(prisma, saleId, sale.saleItems);

    const returnItemsData: Prisma.SaleReturnItemUncheckedCreateWithoutSaleReturnInput[] = [];
    const totals = {
      subtotal: 0,
      taxAmount: 0,
      discountAmount: 0,
      totalAmount: 0,
    };

    for (const item of items) {
      const saleItem = saleItemsMap.get(item.originalSaleItemId);
      if (!saleItem) {
        throw new BadRequestException('Sale item not found for return');
      }

      if (item.quantityReturned <= 0) {
        throw new BadRequestException('Return quantity must be greater than 0');
      }

      const returnableInfo = returnableMap.get(item.originalSaleItemId);
      const availableQuantity = returnableInfo ? returnableInfo.remainingQuantity : Number(saleItem.quantity);

      if (availableQuantity <= 0) {
        throw new BadRequestException(`Item "${saleItem.itemName}" has already been fully returned`);
      }

      if (item.quantityReturned > availableQuantity + 1e-6) {
        throw new BadRequestException(
          `Cannot return more than remaining quantity for item "${saleItem.itemName}". Remaining: ${availableQuantity}`,
        );
      }

      const calculations = this.calculateReturnItemBreakdown(saleItem, item.quantityReturned);

      totals.subtotal += calculations.lineSubtotal;
      totals.taxAmount += calculations.itemTaxAmount;
      totals.discountAmount += calculations.itemDiscountAmount;
      totals.totalAmount += calculations.lineTotal;

      returnItemsData.push({
        originalSaleItemId: saleItem.id,
        productId: saleItem.productId,
        itemType: saleItem.itemType,
        itemName: saleItem.itemName,
        sku: saleItem.sku,
        quantityReturned: item.quantityReturned,
        originalQuantity: Number(saleItem.quantity),
        unitPrice: Number(saleItem.unitPrice),
        lineSubtotal: calculations.lineSubtotal,
        itemTaxAmount: calculations.itemTaxAmount,
        itemDiscountAmount: calculations.itemDiscountAmount,
        lineTotal: calculations.lineTotal,
      });
    }

    if (totals.totalAmount <= 0) {
      throw new BadRequestException('Calculated refund amount must be greater than 0');
    }

    const trimmedNotes = createSaleReturnDto.notes?.trim();

    let lastError: any;
    for (let attempt = 0; attempt < 3; attempt++) {
      const returnNumber = await this.generateSaleReturnNumber(prisma);
      try {
        const saleReturn = await tenantClient.$transaction(
          async (tx) => {
          const createdReturn = await tx.saleReturn.create({
            data: {
              returnNumber,
              originalSaleId: saleId,
              locationId,
              subtotal: totals.subtotal,
              taxAmount: totals.taxAmount,
              discountAmount: totals.discountAmount,
              totalAmount: totals.totalAmount,
              refundMethod,
              refundStatus: RefundStatus.PENDING,
              reason: trimmedReason,
              notes: trimmedNotes,
              processedBy: userId,
              status: SaleReturnStatus.PENDING,
              returnItems: {
                create: returnItemsData,
              },
            },
            include: {
              returnItems: true,
            },
          });

          await this.auditService.log(
            tx,
            userId,
            'SaleReturn',
            createdReturn.id,
            'CREATE',
            null,
            {
              saleId,
              returnNumber,
              totalAmount: createdReturn.totalAmount,
            },
          );

            return createdReturn;
          },
          { timeout: DEFAULT_TRANSACTION_TIMEOUT_MS, maxWait: DEFAULT_TRANSACTION_TIMEOUT_MS },
        );

        return saleReturn;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          lastError = error;
          continue;
        }
        throw error;
      }
    }

    throw lastError || new BadRequestException('Failed to create sale return');
  }

  async getSaleReturns(tenantClient: PrismaClient, filters: SaleReturnFiltersDto) {
    const prisma = this.getPrisma(tenantClient);
    const {
      page = 1,
      limit = 10,
      status,
      search,
      locationId,
      startDate,
      endDate,
    } = filters;
    const pageNumber = Number(page) || 1;
    const limitNumber = Number(limit) || 10;
    const skip = (pageNumber - 1) * limitNumber;

    const whereClauses: Prisma.SaleReturnWhereInput[] = [];

    if (status) {
      whereClauses.push({ status });
    }

    if (locationId) {
      whereClauses.push({ locationId });
    }

    if (startDate || endDate) {
      const dateFilter: Prisma.DateTimeFilter = {};
      if (startDate) {
        dateFilter.gte = new Date(startDate);
      }
      if (endDate) {
        dateFilter.lte = new Date(endDate);
      }
      whereClauses.push({ returnDate: dateFilter });
    }

    if (search) {
      whereClauses.push({
        OR: [
          { returnNumber: { contains: search, mode: 'insensitive' } },
          { originalSale: { saleNumber: { contains: search, mode: 'insensitive' } } },
        ],
      });
    }

    const where: Prisma.SaleReturnWhereInput = whereClauses.length > 0 ? { AND: whereClauses } : {};

    const [saleReturns, total] = await tenantClient.$transaction([
      tenantClient.saleReturn.findMany({
        where,
        skip,
        take: limitNumber,
        orderBy: { returnDate: 'desc' },
        include: {
          originalSale: {
            select: {
              id: true,
              saleNumber: true,
              totalAmount: true,
              customer: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          location: {
            select: {
              id: true,
              name: true,
            },
          },
          processor: {
            select: {
              id: true,
              name: true,
            },
          },
          approver: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      tenantClient.saleReturn.count({ where }),
    ]);

    return createPaginatedResponse(saleReturns, total, pageNumber, limitNumber);
  }

  async getSaleReturnById(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);

    const saleReturn = await tenantClient.saleReturn.findUnique({
      where: { id },
      include: {
        originalSale: {
          include: {
            customer: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            location: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        returnItems: {
          include: {
            originalSaleItem: true,
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
          },
        },
        processor: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        approver: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!saleReturn) {
      throw new NotFoundException('Sale return not found');
    }

    return saleReturn;
  }

  async approveSaleReturn(tenantClient: PrismaClient, id: string, userId: string) {
    const prisma = this.getPrisma(tenantClient);

    const saleReturn = await tenantClient.saleReturn.findUnique({
      where: { id },
    });

    if (!saleReturn) {
      throw new NotFoundException('Sale return not found');
    }

    if (saleReturn.status !== SaleReturnStatus.PENDING) {
      throw new BadRequestException('Only pending sale returns can be approved');
    }

    const updatedReturn = await tenantClient.saleReturn.update({
      where: { id },
      data: {
        status: SaleReturnStatus.APPROVED,
        approvedBy: userId,
      },
    });

    await this.auditService.log(
      prisma,
      userId,
      'SaleReturn',
      updatedReturn.id,
      'UPDATE',
      { status: saleReturn.status },
      { status: updatedReturn.status },
    );

    return updatedReturn;
  }

  async processSaleReturn(
    tenantClient: PrismaClient,
    id: string,
    processSaleReturnDto: ProcessSaleReturnDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    const saleReturn = await tenantClient.saleReturn.findUnique({
      where: { id },
      include: {
        returnItems: true,
        originalSale: true,
      },
    });

    if (!saleReturn) {
      throw new NotFoundException('Sale return not found');
    }

    const nonProcessableStatuses: SaleReturnStatus[] = [SaleReturnStatus.CANCELLED, SaleReturnStatus.REJECTED];
    if (nonProcessableStatuses.includes(saleReturn.status)) {
      throw new BadRequestException('Cancelled or rejected sale returns cannot be processed');
    }

    if (saleReturn.status === SaleReturnStatus.PROCESSED) {
      throw new BadRequestException('Sale return has already been processed');
    }

    const finalRefundMethod = processSaleReturnDto.refundMethod || saleReturn.refundMethod;
    const refundAmount = Number(saleReturn.totalAmount);
    if (refundAmount <= 0) {
      throw new BadRequestException('Refund amount must be greater than 0');
    }

    const sale = saleReturn.originalSale;
    if (!sale) {
      throw new NotFoundException('Original sale not found');
    }

    const updatedReturn = await tenantClient.$transaction(
      async (tx) => {
        for (const item of saleReturn.returnItems) {
          if (item.productId) {
            await this.stockTransactionsService.create(
              tenantClient,
              {
                productId: item.productId,
                toLocationId: saleReturn.locationId,
                type: 'RECEIPT',
                quantity: Number(item.quantityReturned),
                referenceNo: `RET-${saleReturn.returnNumber}`,
                remarks: `Sale return ${saleReturn.returnNumber} for sale ${sale.saleNumber}`,
                saleId: sale.id,
                saleReturnId: saleReturn.id,
              },
              userId,
              tx,
            );
          }
        }

        const saleReturnUpdate = await tx.saleReturn.update({
          where: { id },
          data: {
            status: SaleReturnStatus.PROCESSED,
            refundStatus: RefundStatus.PROCESSED,
            refundMethod: finalRefundMethod,
            refundedAt: new Date(),
            notes: processSaleReturnDto.notes
              ? [saleReturn.notes, processSaleReturnDto.notes].filter(Boolean).join('\n')
              : saleReturn.notes,
          },
          include: {
            returnItems: true,
          },
        });

        await tx.payment.create({
          data: {
            saleId: sale.id,
            paymentMethod: finalRefundMethod,
            amount: -refundAmount,
            referenceNumber: saleReturn.returnNumber,
            processedBy: userId,
            notes: `Sale return refund - ${saleReturn.returnNumber}`,
          },
        });

        const processedAggregate = await tx.saleReturn.aggregate({
          _sum: { totalAmount: true },
          where: {
            originalSaleId: sale.id,
            status: SaleReturnStatus.PROCESSED,
          },
        });

        const totalRefunded = Number(processedAggregate._sum.totalAmount || 0);
        const isFullyRefunded = totalRefunded >= Number(sale.totalAmount) - 0.01;
        const newAmountPaid = Math.max(0, Number(sale.amountPaid) - refundAmount);

        await tx.sale.update({
          where: { id: sale.id },
          data: {
            amountPaid: newAmountPaid,
            paymentStatus: isFullyRefunded ? PaymentStatus.REFUNDED : PaymentStatus.PARTIAL,
            status: isFullyRefunded ? SaleStatus.REFUNDED : sale.status,
          },
        });

        if (sale.customerId) {
          await tx.customer.update({
            where: { id: sale.customerId },
            data: {
              balance: {
                decrement: refundAmount,
              },
            },
          });
        }

        await this.auditService.log(
          tx,
          userId,
          'SaleReturn',
          saleReturnUpdate.id,
          'UPDATE',
          { status: saleReturn.status },
          { status: saleReturnUpdate.status },
        );

        return saleReturnUpdate;
      },
      { timeout: DEFAULT_TRANSACTION_TIMEOUT_MS, maxWait: DEFAULT_TRANSACTION_TIMEOUT_MS },
    );

    if (finalRefundMethod === PaymentMethod.CASH) {
      try {
        await this.cashInHandService.createTransaction(
          tenantClient,
          {
            locationId: saleReturn.locationId,
            type: 'REFUND',
            amount: refundAmount,
            description: `Cash sale return refund - ${sale.saleNumber}`,
            reference: saleReturn.returnNumber,
            referenceType: 'SALE_RETURN',
            transactionDate: new Date().toISOString(),
          },
          userId,
        );
      } catch (cashError) {
        console.error('Error creating cash transaction for sale return:', cashError);
      }
    }

    return updatedReturn;
  }

  async cancelSaleReturn(
    tenantClient: PrismaClient,
    id: string,
    cancelSaleReturnDto: CancelSaleReturnDto,
    userId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    const saleReturn = await prisma.saleReturn.findUnique({
      where: { id },
    });

    if (!saleReturn) {
      throw new NotFoundException('Sale return not found');
    }

    if (saleReturn.status === SaleReturnStatus.PROCESSED) {
      throw new BadRequestException('Processed sale returns cannot be cancelled');
    }

    if (saleReturn.status === SaleReturnStatus.CANCELLED) {
      return saleReturn;
    }

    const reason = cancelSaleReturnDto.reason?.trim();

    const updatedReturn = await prisma.saleReturn.update({
      where: { id },
      data: {
        status: SaleReturnStatus.CANCELLED,
        refundStatus: RefundStatus.FAILED,
        notes: reason ? [saleReturn.notes, `Cancelled: ${reason}`].filter(Boolean).join('\n') : saleReturn.notes,
      },
    });

    await this.auditService.log(
      prisma,
      userId,
      'SaleReturn',
      updatedReturn.id,
      'UPDATE',
      { status: saleReturn.status },
      { status: updatedReturn.status },
    );

    return updatedReturn;
  }

  async getReturnableItems(tenantClient: PrismaClient, saleId: string) {
    const prisma = this.getPrisma(tenantClient);

    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        saleItems: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
          },
        },
      },
    });

    if (!sale) {
      throw new NotFoundException('Sale not found');
    }

    const allowedStatuses: SaleStatus[] = [SaleStatus.COMPLETED, SaleStatus.PARTIAL, SaleStatus.REFUNDED];
    if (!allowedStatuses.includes(sale.status)) {
      throw new BadRequestException('Only completed sales can be returned');
    }

    const returnableMap = await this.getReturnableQuantityMap(prisma, saleId, sale.saleItems);

    return sale.saleItems
      .map((item) => {
        const info = returnableMap.get(item.id);
        return {
          saleItemId: item.id,
          itemName: item.itemName,
          itemType: item.itemType,
          productId: item.productId,
          sku: item.sku,
          originalQuantity: Number(item.quantity),
          returnableQuantity: info ? info.remainingQuantity : Number(item.quantity),
          returnedQuantity: info ? info.returnedQuantity : 0,
        };
      })
      .filter((item) => item.returnableQuantity > 0);
  }

  async getDailySummary(tenantClient: PrismaClient, locationId?: string, date?: string) {
    const prisma = this.getPrisma(tenantClient);
    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const where: any = {
      saleDate: { gte: startOfDay, lte: endOfDay },
      status: SaleStatus.COMPLETED,
    };

    if (locationId) {
      where.locationId = locationId;
    }

    const saleReturnWhere: Prisma.SaleReturnWhereInput = {
      returnDate: { gte: startOfDay, lte: endOfDay },
      status: { not: SaleReturnStatus.CANCELLED },
    };

    if (locationId) {
      saleReturnWhere.locationId = locationId;
    }

    const [
      totalSales,
      transactionCount,
      paymentMethods,
      topProducts,
      salesByUser,
      uniqueCustomers,
      grossProfitData,
      saleReturns,
      refundMethodGroups,
      processedReturnSums,
      processedReturnCostItems,
    ] = await Promise.all([
      prisma.sale.aggregate({
        where,
        _sum: { totalAmount: true, subtotal: true },
        _avg: { totalAmount: true },
      }),
      prisma.sale.count({ where }),
      prisma.payment.groupBy({
        by: ['paymentMethod'],
        where: { sale: where },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.saleItem.groupBy({
        by: ['itemName'],
        where: { sale: where },
        _sum: { quantity: true, lineTotal: true },
        _count: { id: true },
        orderBy: { _sum: { lineTotal: 'desc' } },
        take: 10,
      }),
      prisma.sale.groupBy({
        by: ['createdBy'],
        where,
        _sum: { totalAmount: true },
        _count: { id: true },
        _avg: { totalAmount: true },
      }),
      prisma.sale.findMany({
        where,
        select: { customerId: true },
        distinct: ['customerId'],
      }),
      prisma.saleItem.findMany({
        where: {
          sale: where,
          costPrice: { not: null },
        },
        select: {
          costPrice: true,
          quantity: true,
        },
      }),
      prisma.saleReturn.findMany({
        where: saleReturnWhere,
        select: {
          id: true,
          status: true,
          totalAmount: true,
        },
      }),
      prisma.saleReturn.groupBy({
        by: ['refundMethod'],
        where: {
          returnDate: { gte: startOfDay, lte: endOfDay },
          status: SaleReturnStatus.PROCESSED,
          ...(locationId ? { locationId } : {}),
        },
        _sum: { totalAmount: true },
        _count: { id: true },
      }),
      prisma.saleReturnItem.aggregate({
        _sum: {
          lineTotal: true,
          lineSubtotal: true,
        },
        where: {
          saleReturn: {
            returnDate: { gte: startOfDay, lte: endOfDay },
            status: SaleReturnStatus.PROCESSED,
            ...(locationId ? { locationId } : {}),
          },
        },
      }),
      prisma.saleReturnItem.findMany({
        where: {
          saleReturn: {
            returnDate: { gte: startOfDay, lte: endOfDay },
            status: SaleReturnStatus.PROCESSED,
            ...(locationId ? { locationId } : {}),
          },
        },
        select: {
          quantityReturned: true,
          originalSaleItem: {
            select: {
              costPrice: true,
            },
          },
        },
      }),
    ]);

    // Calculate gross profit
    const totalRevenue = Number(totalSales._sum.subtotal || 0);
    
    // Calculate total cost: sum of (quantity * costPrice) for all items
    const totalCost = grossProfitData.reduce((sum, item) => {
      return sum + (Number(item.quantity || 0) * Number(item.costPrice || 0));
    }, 0);
    
    const processedReturnAmount = Number(processedReturnSums._sum.lineTotal || 0);
    const processedReturnSubtotal = Number(processedReturnSums._sum.lineSubtotal || 0);
    const grossSalesAmount = Number(totalSales._sum.totalAmount || 0);

    const netSalesAmount = Math.max(0, grossSalesAmount - processedReturnAmount);
    const netRevenue = Math.max(0, totalRevenue - processedReturnSubtotal);

    const processedReturns = saleReturns.filter((r) => r.status === SaleReturnStatus.PROCESSED);
    const pendingStatuses: SaleReturnStatus[] = [SaleReturnStatus.PENDING, SaleReturnStatus.APPROVED];
    const pendingReturns = saleReturns.filter((r) => pendingStatuses.includes(r.status));
    const cancelledReturns = saleReturns.filter((r) => r.status === SaleReturnStatus.CANCELLED);

    const pendingReturnAmount = pendingReturns.reduce((sum, ret) => sum + Number(ret.totalAmount || 0), 0);

    const processedReturnCost = processedReturnCostItems.reduce((sum, item) => {
      const unitCost = Number(item.originalSaleItem?.costPrice || 0);
      return sum + Number(item.quantityReturned || 0) * unitCost;
    }, 0);

    const netCost = Math.max(0, totalCost - processedReturnCost);

    const grossProfit = netRevenue - netCost;
    const grossProfitMargin = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;

    const netProfit = parseFloat((netRevenue - netCost).toFixed(2));

    const refundMethodAmountMap = new Map<string, number>();
    const refundMethodCountMap = new Map<string, number>();
    refundMethodGroups.forEach((group) => {
      refundMethodAmountMap.set(group.refundMethod, Number(group._sum.totalAmount || 0));
      refundMethodCountMap.set(group.refundMethod, group._count.id);
    });

    return {
      date: targetDate.toISOString().split('T')[0],
      grossSales: grossSalesAmount,
      totalSales: netSalesAmount,
      transactionCount: Math.max(0, transactionCount - processedReturns.length),
      grossTransactionCount: transactionCount,
      averageTransactionValue:
        Math.max(0, transactionCount - processedReturns.length) > 0
          ? netSalesAmount / Math.max(0, transactionCount - processedReturns.length)
          : 0,
      uniqueCustomers: uniqueCustomers.length,
      grossProfit,
      grossProfitMargin: parseFloat(grossProfitMargin.toFixed(2)),
      netProfit: parseFloat(netProfit.toFixed(2)),
      paymentMethods: paymentMethods.map((method) => {
        const grossAmount = Number(method._sum.amount || 0);
        const refundAmount = refundMethodAmountMap.get(method.paymentMethod) || 0;
        return {
          method: method.paymentMethod,
          totalAmount: grossAmount,
          refundAmount,
          netAmount: Math.max(0, grossAmount - refundAmount),
          count: method._count.id,
        };
      }),
      topProducts: topProducts.map(product => ({
        name: product.itemName,
        quantity: Number(product._sum.quantity || 0),
        revenue: Number(product._sum.lineTotal || 0),
        salesCount: product._count.id,
      })),
      salesByUser: salesByUser.map(user => ({
        userId: user.createdBy,
        totalSales: Number(user._sum.totalAmount || 0),
        transactionCount: user._count.id,
        averageValue: Number(user._avg.totalAmount || 0),
      })),
      returnSummary: {
        totalReturns: saleReturns.length,
        processedReturns: processedReturns.length,
        pendingReturns: pendingReturns.length,
        cancelledReturns: cancelledReturns.length,
        processedAmount: processedReturnAmount,
        pendingAmount: pendingReturnAmount,
        netSales: netSalesAmount,
        netTransactions: Math.max(0, transactionCount - processedReturns.length),
        netCost,
        refundsByMethod: refundMethodGroups.map((group) => ({
          method: group.refundMethod,
          amount: Number(group._sum.totalAmount || 0),
          count: group._count.id,
        })),
      },
    };
  }

  async getHourlySalesReport(tenantClient: PrismaClient, date?: string, locationId?: string) {
    const prisma = this.getPrisma(tenantClient);
    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const where: any = {
      saleDate: { gte: startOfDay, lte: endOfDay },
      status: SaleStatus.COMPLETED,
    };

    if (locationId) {
      where.locationId = locationId;
    }

    // Get all sales for the day
    const sales = await prisma.sale.findMany({
      where,
      select: {
        id: true,
        saleDate: true,
        totalAmount: true,
      },
    });

    // Initialize hourly data structure (0-23 hours)
    const hourlyData = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      label: `${hour.toString().padStart(2, '0')}:00`,
      totalSales: 0,
      transactionCount: 0,
      averageTransactionValue: 0,
    }));

    // Aggregate data by hour
    sales.forEach(sale => {
      const hour = new Date(sale.saleDate).getHours();
      hourlyData[hour].totalSales += Number(sale.totalAmount);
      hourlyData[hour].transactionCount += 1;
    });

    // Calculate averages
    hourlyData.forEach(hour => {
      hour.averageTransactionValue = hour.transactionCount > 0
        ? hour.totalSales / hour.transactionCount
        : 0;
    });

    return hourlyData;
  }

  async getSalesByUserReport(tenantClient: PrismaClient, startDate?: string, endDate?: string, locationId?: string) {
    const prisma = this.getPrisma(tenantClient);
    const start = startDate ? new Date(startDate) : new Date();
    start.setHours(0, 0, 0, 0);
    
    const end = endDate ? new Date(endDate) : new Date();
    end.setHours(23, 59, 59, 999);

    const where: any = {
      saleDate: { gte: start, lte: end },
      status: SaleStatus.COMPLETED,
    };

    if (locationId) {
      where.locationId = locationId;
    }

    // Group sales by user
    const salesByUser = await prisma.sale.groupBy({
      by: ['createdBy'],
      where,
      _sum: { totalAmount: true, subtotal: true },
      _count: { id: true },
      _avg: { totalAmount: true },
    });

    // Get user details
    const userIds = salesByUser.map(s => s.createdBy);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true },
    });

    // Combine user data with sales data
    return salesByUser.map(sale => {
      const user = users.find(u => u.id === sale.createdBy);
      return {
        userId: sale.createdBy,
        userName: user?.name || 'Unknown',
        userEmail: user?.email || '',
        totalSales: Number(sale._sum.totalAmount || 0),
        totalSubtotal: Number(sale._sum.subtotal || 0),
        transactionCount: sale._count.id,
        averageTransactionValue: Number(sale._avg.totalAmount || 0),
      };
    }).sort((a, b) => b.totalSales - a.totalSales); // Sort by total sales descending
  }

  async getTopProductsReport(tenantClient: PrismaClient, startDate?: string, endDate?: string, limit: number = 10) {
    const prisma = this.getPrisma(tenantClient);
    const start = startDate ? new Date(startDate) : new Date();
    start.setHours(0, 0, 0, 0);
    
    const end = endDate ? new Date(endDate) : new Date();
    end.setHours(23, 59, 59, 999);

    const where: any = {
      sale: {
        saleDate: { gte: start, lte: end },
        status: SaleStatus.COMPLETED,
      },
    };

    // Group sale items by product name
    const topProducts = await prisma.saleItem.groupBy({
      by: ['itemName', 'productId', 'sku'],
      where,
      _sum: {
        quantity: true,
        lineTotal: true,
        lineSubtotal: true,
      },
      _count: { id: true },
      _avg: {
        unitPrice: true,
      },
      orderBy: { _sum: { lineTotal: 'desc' } },
      take: limit,
    });

    // Get product details for products that exist
    const productIds = topProducts
      .filter(p => p.productId)
      .map(p => p.productId as string);
    
    let products: any[] = [];
    if (productIds.length > 0) {
      products = await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: {
          id: true,
          name: true,
          sku: true,
          category: {
            select: {
              name: true,
            },
          },
          uom: {
            select: {
              symbol: true,
            },
          },
        },
      });
    }

    // Format the response
    return topProducts.map(item => {
      const product = products.find(p => p.id === item.productId);
      return {
        productId: item.productId,
        name: item.itemName,
        sku: item.sku,
        category: product?.category?.name || 'N/A',
        uom: product?.uom?.symbol || 'N/A',
        totalQuantity: Number(item._sum.quantity || 0),
        totalRevenue: Number(item._sum.lineTotal || 0),
        totalSubtotal: Number(item._sum.lineSubtotal || 0),
        averagePrice: Number(item._avg.unitPrice || 0),
        saleCount: item._count.id,
      };
    });
  }

  async getParkedSales(tenantClient: PrismaClient, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    return prisma.sale.findMany({
      where: {
        status: SaleStatus.DRAFT,
        createdBy: userId,
      },
      include: {
        customer: { select: { id: true, name: true } },
        location: { select: { id: true, name: true } },
        _count: { select: { saleItems: true, payments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async parkSale(tenantClient: PrismaClient, saleId: string, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    const sale = await this.getSaleById(tenantClient, saleId);

    if (sale.createdBy !== userId) {
      throw new ForbiddenException('You can only park your own sales');
    }

    if (sale.status !== SaleStatus.DRAFT) {
      throw new BadRequestException('Can only park draft sales');
    }

    return prisma.sale.update({
      where: { id: saleId },
      data: { status: SaleStatus.DRAFT },
    });
  }

  async resumeSale(tenantClient: PrismaClient, saleId: string, userId: string) {
    const sale = await this.getSaleById(tenantClient, saleId);

    if (sale.createdBy !== userId) {
      throw new ForbiddenException('You can only resume your own sales');
    }

    if (sale.status !== SaleStatus.DRAFT) {
      throw new BadRequestException('Can only resume draft sales');
    }

    return sale;
  }

  // Helper methods
  private async validateStock(
    prisma: PrismaClient | Prisma.TransactionClient,
    items: any[],
    locationId: string,
  ) {
    for (const item of items) {
      if (item.itemType === ItemType.PRODUCT && item.productId) {
        const stockBalance = await prisma.stockBalance.findUnique({
          where: {
            productId_locationId: {
              productId: item.productId,
              locationId,
            },
          },
        });

        if (!stockBalance || stockBalance.quantity < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for product ${item.itemName}. Available: ${stockBalance?.quantity || 0}, Required: ${item.quantity}`,
          );
        }
      }
    }
  }

  private calculateTotals(items: any[], taxRate: number, discountType?: DiscountType, discountValue?: number) {
    const subtotal = items.reduce((sum, item) => {
      const itemSubtotal = item.quantity * item.unitPrice;
      const itemDiscount = this.calculateItemDiscount(itemSubtotal, item.itemDiscountType, item.itemDiscountRate);
      return sum + itemSubtotal - itemDiscount;
    }, 0);

    const saleDiscount = this.calculateSaleDiscount(subtotal, discountType, discountValue);
    const subtotalAfterDiscount = subtotal - saleDiscount;
    const taxAmount = subtotalAfterDiscount * (taxRate / 100);
    const totalAmount = subtotalAfterDiscount + taxAmount;

    return {
      subtotal,
      discountAmount: saleDiscount,
      taxAmount,
      totalAmount,
    };
  }

  private calculateItemTotals(item: any) {
    const lineSubtotal = item.quantity * item.unitPrice;
    const itemDiscount = this.calculateItemDiscount(lineSubtotal, item.itemDiscountType, item.itemDiscountRate);
    const itemTaxAmount = (lineSubtotal - itemDiscount) * ((item.itemTaxRate || 0) / 100);
    const lineTotal = lineSubtotal - itemDiscount + itemTaxAmount;

    return {
      lineSubtotal,
      itemDiscountAmount: itemDiscount,
      itemTaxAmount,
      lineTotal,
    };
  }

  private calculateItemDiscount(subtotal: number, discountType?: DiscountType, discountRate?: number) {
    if (!discountType || !discountRate) return 0;
    
    if (discountType === DiscountType.PERCENTAGE) {
      return subtotal * (discountRate / 100);
    } else {
      return Math.min(discountRate, subtotal);
    }
  }

  private calculateSaleDiscount(subtotal: number, discountType?: DiscountType, discountValue?: number) {
    if (!discountType || !discountValue) return 0;
    
    if (discountType === DiscountType.PERCENTAGE) {
      return subtotal * (discountValue / 100);
    } else {
      return Math.min(discountValue, subtotal);
    }
  }

  private async createStockTransactions(
    tenantClient: PrismaClient,
    sale: any,
    items: any[],
    locationId: string,
    userId: string,
    tx: Prisma.TransactionClient,
  ) {
    for (const item of items) {
      if (item.itemType === ItemType.PRODUCT && item.productId) {
        await this.stockTransactionsService.create(
          tenantClient,
          {
            productId: item.productId,
            fromLocationId: locationId,
            type: 'ISSUE',
            quantity: Number(item.quantity),
            referenceNo: `SALE-${sale.saleNumber}`,
            remarks: `POS Sale ${sale.saleNumber}`,
            saleId: sale.id,
          },
          userId,
          tx,
        );
      }
    }
  }

  private async reverseStockTransactions(
    tenantClient: PrismaClient,
    saleId: string,
    userId: string,
    tx: Prisma.TransactionClient,
  ) {
    // Get the sale with items to properly reverse stock
    const sale = await tx.sale.findUnique({
      where: { id: saleId },
      include: {
        saleItems: {
          where: {
            itemType: ItemType.PRODUCT,
            productId: { not: null },
          },
        },
        location: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!sale) {
      throw new NotFoundException('Sale not found');
    }

    const locationId = sale.locationId || sale.location?.id;
    if (!locationId) {
      throw new BadRequestException('Sale location is required for refund');
    }

    // Reverse stock for each product item
    for (const item of sale.saleItems) {
      if (item.productId && item.itemType === ItemType.PRODUCT) {
        await this.stockTransactionsService.create(
          tenantClient,
          {
            productId: item.productId,
            toLocationId: locationId,
            type: 'RECEIPT',
            quantity: Number(item.quantity),
            referenceNo: `REFUND-${sale.saleNumber}`,
            remarks: `Stock return for refund - Sale ${sale.saleNumber}`,
            saleId: sale.id,
          },
          userId,
          tx,
        );
      }
    }
  }

  private async updateCustomerStats(customerId: string, amount: number, tx: any) {
    await tx.customer.update({
      where: { id: customerId },
      data: {
        totalPurchases: { increment: amount },
        lastPurchaseDate: new Date(),
      },
    });
  }

  private validateStatusTransition(currentStatus: SaleStatus, newStatus: SaleStatus) {
    const validTransitions: Record<SaleStatus, SaleStatus[]> = {
      [SaleStatus.DRAFT]: [SaleStatus.COMPLETED, SaleStatus.PARTIAL, SaleStatus.CREDIT, SaleStatus.CANCELLED],
      [SaleStatus.COMPLETED]: [SaleStatus.CANCELLED, SaleStatus.REFUNDED],
      [SaleStatus.PARTIAL]: [SaleStatus.COMPLETED, SaleStatus.CANCELLED],
      [SaleStatus.CREDIT]: [SaleStatus.COMPLETED, SaleStatus.CANCELLED],
      [SaleStatus.CANCELLED]: [],
      [SaleStatus.REFUNDED]: [],
    };

    if (!validTransitions[currentStatus].includes(newStatus)) {
      throw new BadRequestException(
        `Invalid status transition from ${currentStatus} to ${newStatus}`,
      );
    }
  }

  private async generateSaleNumber(prisma: PrismaClient | Prisma.TransactionClient): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    
    const lastSale = await prisma.sale.findFirst({
      where: {
        saleNumber: {
          startsWith: `POS-${dateStr}`,
        },
      },
      orderBy: { saleNumber: 'desc' },
    });

    let sequence = 1;
    if (lastSale) {
      const lastSequence = parseInt(lastSale.saleNumber.split('-')[2]);
      sequence = lastSequence + 1;
    }

    return `POS-${dateStr}-${sequence.toString().padStart(4, '0')}`;
  }

  private async generateSaleReturnNumber(prisma: PrismaClient | Prisma.TransactionClient): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');

    const lastReturn = await prisma.saleReturn.findFirst({
      where: {
        returnNumber: {
          startsWith: `SR-${dateStr}`,
        },
      },
      orderBy: { returnNumber: 'desc' },
    });

    let sequence = 1;
    if (lastReturn) {
      const lastSequence = parseInt(lastReturn.returnNumber.split('-')[2]);
      sequence = lastSequence + 1;
    }

    return `SR-${dateStr}-${sequence.toString().padStart(4, '0')}`;
  }

  private async getReturnableQuantityMap(
    prisma: PrismaClient | Prisma.TransactionClient,
    saleId: string,
    saleItemsInput?: { id: string; quantity: Prisma.Decimal }[],
  ) {
    const saleItems =
      saleItemsInput ??
      (await prisma.saleItem.findMany({
        where: { saleId },
        select: {
          id: true,
          quantity: true,
        },
      }));

    const map = new Map<
      string,
      { originalQuantity: number; returnedQuantity: number; remainingQuantity: number }
    >();

    saleItems.forEach((item) => {
      const quantity = Number(item.quantity);
      map.set(item.id, {
        originalQuantity: quantity,
        returnedQuantity: 0,
        remainingQuantity: quantity,
      });
    });

    const returnItems = await prisma.saleReturnItem.groupBy({
      by: ['originalSaleItemId'],
      where: {
        originalSaleItem: {
          saleId,
        },
        saleReturn: {
          status: {
            notIn: [SaleReturnStatus.CANCELLED, SaleReturnStatus.REJECTED],
          },
        },
      },
      _sum: {
        quantityReturned: true,
      },
    });

    returnItems.forEach((item) => {
      const entry = map.get(item.originalSaleItemId);
      if (entry) {
        const returned = Number(item._sum.quantityReturned || 0);
        entry.returnedQuantity = returned;
        entry.remainingQuantity = Math.max(entry.originalQuantity - returned, 0);
      }
    });

    return map;
  }

  private calculateReturnItemBreakdown(saleItem: any, quantityReturned: number) {
    const originalQuantity = Number(saleItem.quantity);
    if (originalQuantity <= 0) {
      throw new BadRequestException('Invalid sale item quantity');
    }

    const ratio = quantityReturned / originalQuantity;

    const lineSubtotal = Number(saleItem.lineSubtotal) * ratio;
    const itemTaxAmount = Number(saleItem.itemTaxAmount) * ratio;
    const itemDiscountAmount = Number(saleItem.itemDiscountAmount) * ratio;
    const lineTotal = Number(saleItem.lineTotal) * ratio;

    return {
      lineSubtotal,
      itemTaxAmount,
      itemDiscountAmount,
      lineTotal,
    };
  }

  private async generateHeldInvoiceReferenceNumber(prisma: PrismaClient | Prisma.TransactionClient): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    
    const lastHeld = await prisma.heldInvoice.findFirst({
      where: {
        referenceNumber: {
          startsWith: `HOLD-${dateStr}`,
        },
      },
      orderBy: { referenceNumber: 'desc' },
    });

    let sequence = 1;
    if (lastHeld) {
      const lastSequence = parseInt(lastHeld.referenceNumber.split('-')[2]);
      sequence = lastSequence + 1;
    }

    return `HOLD-${dateStr}-${sequence.toString().padStart(4, '0')}`;
  }

  async holdInvoice(tenantClient: PrismaClient, holdInvoiceDto: HoldInvoiceDto, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    // Validate location exists
    const location = await prisma.location.findUnique({
      where: { id: holdInvoiceDto.locationId },
    });

    if (!location) {
      throw new NotFoundException(`Location with ID ${holdInvoiceDto.locationId} not found`);
    }

    // Validate customer if provided
    if (holdInvoiceDto.customerId) {
      const customer = await prisma.customer.findUnique({
        where: { id: holdInvoiceDto.customerId },
      });

      if (!customer) {
        throw new NotFoundException(`Customer with ID ${holdInvoiceDto.customerId} not found`);
      }
    }

    // Validate items
    if (!holdInvoiceDto.items || holdInvoiceDto.items.length === 0) {
      throw new BadRequestException('Cannot hold invoice with no items');
    }

    // Generate reference number
    const referenceNumber = await this.generateHeldInvoiceReferenceNumber(prisma);

    // Round monetary values to 2 decimal places
    const roundToTwoDecimals = (num: number) => Math.round(num * 100) / 100;

    // Create held invoice
    const heldInvoice = await prisma.heldInvoice.create({
      data: {
        referenceNumber,
        locationId: holdInvoiceDto.locationId,
        customerId: holdInvoiceDto.customerId || null,
        name: holdInvoiceDto.name || null,
        items: holdInvoiceDto.items as any, // Store as JSON
        subtotal: roundToTwoDecimals(holdInvoiceDto.subtotal),
        taxRate: roundToTwoDecimals(holdInvoiceDto.taxRate || 0),
        taxAmount: roundToTwoDecimals(holdInvoiceDto.taxAmount || 0),
        discountType: holdInvoiceDto.discountType || null,
        discountValue: holdInvoiceDto.discountValue ? roundToTwoDecimals(holdInvoiceDto.discountValue) : null,
        discountAmount: roundToTwoDecimals(holdInvoiceDto.discountAmount || 0),
        totalAmount: roundToTwoDecimals(holdInvoiceDto.totalAmount),
        biltyAddress: holdInvoiceDto.biltyAddress || null,
        biltyContact: holdInvoiceDto.biltyContact || null,
        labourExpense: holdInvoiceDto.labourExpense ? roundToTwoDecimals(holdInvoiceDto.labourExpense) : null,
        freightCharges: holdInvoiceDto.freightCharges ? roundToTwoDecimals(holdInvoiceDto.freightCharges) : null,
        notes: holdInvoiceDto.notes || null,
        heldBy: userId,
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        holder: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return heldInvoice;
  }

  async getHeldInvoices(tenantClient: PrismaClient, locationId?: string) {
    const prisma = this.getPrisma(tenantClient);
    const where: any = {};

    if (locationId) {
      where.locationId = locationId;
    }

    const heldInvoices = await prisma.heldInvoice.findMany({
      where,
      orderBy: [
        {
          restoredAt: 'asc',
        },
        {
          heldAt: 'desc',
        },
      ],
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        holder: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        restorer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return heldInvoices;
  }

  async getHeldInvoiceById(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    const heldInvoice = await prisma.heldInvoice.findUnique({
      where: { id },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            address: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            address: true,
          },
        },
        holder: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!heldInvoice) {
      throw new NotFoundException(`Held invoice with ID ${id} not found`);
    }

    return heldInvoice;
  }

  async deleteHeldInvoice(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    const heldInvoice = await prisma.heldInvoice.findUnique({
      where: { id },
    });

    if (!heldInvoice) {
      throw new NotFoundException(`Held invoice with ID ${id} not found`);
    }

    await prisma.heldInvoice.delete({
      where: { id },
    });

    return { message: 'Held invoice deleted successfully' };
  }

  async restoreHeldInvoice(tenantClient: PrismaClient, heldInvoiceId: string, userId: string) {
    const prisma = this.getPrisma(tenantClient);
    const heldInvoice = await prisma.heldInvoice.findUnique({
      where: { id: heldInvoiceId },
    });

    if (!heldInvoice) {
      throw new NotFoundException(`Held invoice with ID ${heldInvoiceId} not found`);
    }

    const updatedHeldInvoice = await prisma.heldInvoice.update({
      where: { id: heldInvoiceId },
      data: {
        restoredAt: new Date(),
        restoredBy: userId,
      },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        holder: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        restorer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return updatedHeldInvoice;
  }

  private async generateRefundNumber(prisma: PrismaClient | Prisma.TransactionClient): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    
    const lastRefund = await prisma.saleRefund.findFirst({
      where: {
        refundNumber: {
          startsWith: `RFN-${dateStr}`,
        },
      },
      orderBy: { refundNumber: 'desc' },
    });

    let sequence = 1;
    if (lastRefund) {
      const lastSequence = parseInt(lastRefund.refundNumber.split('-')[2]);
      sequence = lastSequence + 1;
    }

    return `RFN-${dateStr}-${sequence.toString().padStart(4, '0')}`;
  }

  async exportDailySalesToCsv(tenantClient: PrismaClient, date?: string, locationId?: string): Promise<string> {
    const prisma = this.getPrisma(tenantClient);
    const summary = await this.getDailySummary(tenantClient, locationId, date);
    const hourlyData = await this.getHourlySalesReport(tenantClient, date, locationId);
    const salesByUser = await this.getSalesByUserReport(tenantClient, date, date, locationId);
    const topProducts = await this.getTopProductsReport(tenantClient, date, date, 20);
    
    // Build CSV content
    let csv = 'DAILY SALES REPORT\n';
    csv += `Date: ${summary.date}\n`;
    if (locationId) {
      const location = await prisma.location.findUnique({ where: { id: locationId } });
      csv += `Location: ${location?.name || 'Unknown'}\n`;
    }
    csv += '\n';
    
    // Summary Section
    csv += 'SUMMARY\n';
    csv += 'Metric,Value\n';
    csv += `Gross Sales,${(summary.grossSales ?? summary.totalSales).toFixed(2)}\n`;
    csv += `Processed Returns,${(summary.returnSummary?.processedAmount ?? 0).toFixed(2)}\n`;
    csv += `Net Sales,${summary.totalSales.toFixed(2)}\n`;
    csv += `Transaction Count,${summary.transactionCount}\n`;
    csv += `Average Transaction Value,${summary.averageTransactionValue.toFixed(2)}\n`;
    csv += `Unique Customers,${summary.uniqueCustomers}\n`;
    csv += `Gross Profit,${summary.grossProfit.toFixed(2)}\n`;
    csv += `Gross Profit Margin,${summary.grossProfitMargin.toFixed(2)}%\n`;
    csv += `Net Profit,${summary.netProfit.toFixed(2)}\n`;
    csv += '\n';
    
    // Payment Methods Section
    csv += 'PAYMENT METHODS\n';
    csv += 'Method,Gross Amount,Refunds,Net Amount,Count\n';
    summary.paymentMethods.forEach(pm => {
      csv += `"${pm.method}",${pm.totalAmount.toFixed(2)},${(pm.refundAmount ?? 0).toFixed(2)},${(pm.netAmount ?? pm.totalAmount).toFixed(2)},${pm.count}\n`;
    });
    csv += '\n';

    // Returns Section
    csv += 'SALE RETURNS\n';
    csv += 'Metric,Value\n';
    csv += `Processed Returns,${summary.returnSummary?.processedReturns ?? 0}\n`;
    csv += `Processed Amount,${(summary.returnSummary?.processedAmount ?? 0).toFixed(2)}\n`;
    csv += `Pending Returns,${summary.returnSummary?.pendingReturns ?? 0}\n`;
    csv += `Pending Amount,${(summary.returnSummary?.pendingAmount ?? 0).toFixed(2)}\n`;
    csv += `Cancelled Returns,${summary.returnSummary?.cancelledReturns ?? 0}\n`;
    csv += '\n';
    
    // Hourly Sales Section
    csv += 'HOURLY BREAKDOWN\n';
    csv += 'Hour,Total Sales,Transaction Count,Average Value\n';
    hourlyData.forEach(hour => {
      if (hour.transactionCount > 0) {
        csv += `"${hour.label}",${hour.totalSales.toFixed(2)},${hour.transactionCount},${hour.averageTransactionValue.toFixed(2)}\n`;
      }
    });
    csv += '\n';
    
    // Top Products Section
    csv += 'TOP PRODUCTS\n';
    csv += 'Product Name,Category,UOM,Quantity,Revenue,Avg Price,Sales Count\n';
    topProducts.forEach(product => {
      csv += `"${product.name}","${product.category}","${product.uom}",${product.totalQuantity.toFixed(2)},${product.totalRevenue.toFixed(2)},${product.averagePrice.toFixed(2)},${product.saleCount}\n`;
    });
    csv += '\n';
    
    // Sales by User Section
    csv += 'SALES BY USER\n';
    csv += 'User Name,Email,Total Sales,Transaction Count,Average Value\n';
    salesByUser.forEach(user => {
      csv += `"${user.userName}","${user.userEmail}",${user.totalSales.toFixed(2)},${user.transactionCount},${user.averageTransactionValue.toFixed(2)}\n`;
    });
    csv += '\n';
    
    return csv;
  }

  async exportDailySalesToPdf(tenantClient: PrismaClient, tenantId: string, date?: string, locationId?: string): Promise<Buffer> {
    const prisma = this.getPrisma(tenantClient);
    const summary = await this.getDailySummary(tenantClient, locationId, date);
    const hourlyData = await this.getHourlySalesReport(tenantClient, date, locationId);
    const salesByUser = await this.getSalesByUserReport(tenantClient, date, date, locationId);
    const topProducts = await this.getTopProductsReport(tenantClient, date, date, 20);
    const brandingName = await this.getBrandingName(tenantId);
    
    // Create PDF document
    const doc = new PDFDocument({ 
      size: 'A4', 
      margin: 50,
      info: {
        Title: 'Daily Sales Report',
        Author: brandingName,
        Subject: 'Daily Sales Report',
      }
    });

    const pageWidth = 595.28;
    const pageHeight = 841.89;
    const margin = 50;
    const contentWidth = pageWidth - (margin * 2);
    let currentY = margin;

    // Header
    doc.rect(margin, currentY, contentWidth, 70)
      .fill('#1e40af')
      .fillColor('#ffffff');

    doc.fontSize(28)
      .font('Helvetica-Bold')
      .text('DAILY SALES REPORT', margin + 20, currentY + 15, {
        width: contentWidth - 40,
        align: 'center',
      });

    doc.fontSize(12)
      .font('Helvetica')
      .fillColor('#e0e7ff')
      .text(`${brandingName} - Inventory Management System`, margin + 20, currentY + 45, {
        width: contentWidth - 40,
        align: 'center',
      });

    currentY += 90;

    // Date and Location Info
    doc.fillColor('#1f2937')
      .fontSize(12)
      .font('Helvetica-Bold')
      .text(`Date: ${summary.date}`, margin, currentY);
    
    currentY += 20;
    
    if (locationId) {
      const location = await prisma.location.findUnique({ where: { id: locationId } });
      doc.fontSize(11)
        .font('Helvetica')
        .text(`Location: ${location?.name || 'Unknown'}`, margin, currentY);
      currentY += 20;
    }

    currentY += 10;

    // Summary Section
    doc.fontSize(14)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text('SUMMARY', margin, currentY);

    currentY += 25;

    const summaryBoxHeight = 230;
    doc.rect(margin, currentY, contentWidth, summaryBoxHeight)
      .stroke('#e5e7eb')
      .fill('#f9fafb');

    const summaryY = currentY + 15;
    const colWidth = contentWidth / 2 - 20;
    
    // Left column
    doc.fontSize(10)
      .font('Helvetica')
      .fillColor('#6b7280')
      .text('Gross Sales:', margin + 10, summaryY)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text(`Rs. ${(summary.grossSales ?? summary.totalSales).toFixed(2)}`, margin + 10, summaryY + 15);

    doc.font('Helvetica')
      .fillColor('#6b7280')
      .text('Net Sales:', margin + 10, summaryY + 40)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text(`Rs. ${summary.totalSales.toFixed(2)}`, margin + 10, summaryY + 55);

    doc.font('Helvetica')
      .fillColor('#6b7280')
      .text('Processed Returns:', margin + 10, summaryY + 80)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text(`Rs. ${(summary.returnSummary?.processedAmount ?? 0).toFixed(2)}`, margin + 10, summaryY + 95);

    doc.font('Helvetica')
      .fillColor('#6b7280')
      .text('Pending Returns:', margin + 10, summaryY + 120)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text(`Rs. ${(summary.returnSummary?.pendingAmount ?? 0).toFixed(2)}`, margin + 10, summaryY + 135);

    doc.font('Helvetica')
      .fillColor('#6b7280')
      .text('Unique Customers:', margin + 10, summaryY + 160)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text(summary.uniqueCustomers.toString(), margin + 10, summaryY + 175);

    // Right column
    doc.font('Helvetica')
      .fillColor('#6b7280')
      .text('Net Transactions:', margin + colWidth + 30, summaryY)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text(summary.transactionCount.toString(), margin + colWidth + 30, summaryY + 15);

    doc.font('Helvetica')
      .fillColor('#6b7280')
      .text('Avg Transaction:', margin + colWidth + 30, summaryY + 40)
      .font('Helvetica-Bold')
      .fillColor('#1f2937')
      .text(`Rs. ${summary.averageTransactionValue.toFixed(2)}`, margin + colWidth + 30, summaryY + 55);

    doc.font('Helvetica')
      .fillColor('#6b7280')
      .text('Gross Profit:', margin + colWidth + 30, summaryY + 80)
      .font('Helvetica-Bold')
      .fillColor('#059669')
      .text(`Rs. ${summary.grossProfit.toFixed(2)}`, margin + colWidth + 30, summaryY + 95);

    doc.font('Helvetica')
      .fillColor('#6b7280')
      .text('Profit Margin:', margin + colWidth + 30, summaryY + 120)
      .font('Helvetica-Bold')
      .fillColor('#059669')
      .text(`${summary.grossProfitMargin.toFixed(2)}%`, margin + colWidth + 30, summaryY + 135);

    doc.font('Helvetica')
      .fillColor('#6b7280')
      .text('Net Profit:', margin + colWidth + 30, summaryY + 160)
      .font('Helvetica-Bold')
      .fillColor('#059669')
      .text(`Rs. ${summary.netProfit.toFixed(2)}`, margin + colWidth + 30, summaryY + 175);

    currentY += summaryBoxHeight + 20;

    // Payment Methods Section
    if (summary.paymentMethods.length > 0) {
      doc.fontSize(14)
        .font('Helvetica-Bold')
        .fillColor('#1f2937')
        .text('PAYMENT METHODS', margin, currentY);

      currentY += 25;

      const tableStartY = currentY;
      const headerHeight = 25;
      const rowHeight = 20;

      // Header
      doc.rect(margin, currentY, contentWidth, headerHeight)
        .fill('#1e40af')
        .fillColor('#ffffff')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('Method', margin + 10, currentY + 7)
        .text('Gross', margin + contentWidth - 220, currentY + 7, { width: 60, align: 'right' })
        .text('Refunds', margin + contentWidth - 150, currentY + 7, { width: 60, align: 'right' })
        .text('Net', margin + contentWidth - 90, currentY + 7, { width: 50, align: 'right' })
        .text('Count', margin + contentWidth - 40, currentY + 7, { width: 30, align: 'right' });

      currentY += headerHeight;

      // Rows
      doc.fillColor('#1f2937');
      summary.paymentMethods.forEach((pm, index) => {
        if (index % 2 === 0) {
          doc.rect(margin, currentY, contentWidth, rowHeight).fill('#f9fafb');
        }

        doc.fontSize(9)
          .font('Helvetica')
          .fillColor('#1f2937')
          .text(pm.method, margin + 10, currentY + 5)
          .text(`Rs. ${pm.totalAmount.toFixed(2)}`, margin + contentWidth - 220, currentY + 5, { width: 60, align: 'right' })
          .text(`Rs. ${(pm.refundAmount ?? 0).toFixed(2)}`, margin + contentWidth - 150, currentY + 5, { width: 60, align: 'right' })
          .text(`Rs. ${(pm.netAmount ?? pm.totalAmount).toFixed(2)}`, margin + contentWidth - 90, currentY + 5, { width: 50, align: 'right' })
          .text(pm.count.toString(), margin + contentWidth - 40, currentY + 5, { width: 30, align: 'right' });

        currentY += rowHeight;
      });

      doc.strokeColor('#e5e7eb')
        .lineWidth(0.5)
        .moveTo(margin, currentY)
        .lineTo(margin + contentWidth, currentY)
        .stroke();

      currentY += 20;
    }

    if ((summary.returnSummary?.processedReturns ?? 0) > 0 || (summary.returnSummary?.pendingReturns ?? 0) > 0) {
      if (currentY > pageHeight - 150) {
        doc.addPage();
        currentY = margin + 50;
      }

      doc.fontSize(14)
        .font('Helvetica-Bold')
        .fillColor('#1f2937')
        .text('SALE RETURNS', margin, currentY);

      currentY += 20;

      doc.fontSize(10)
        .font('Helvetica')
        .fillColor('#6b7280')
        .text('Processed Returns:', margin, currentY)
        .font('Helvetica-Bold')
        .fillColor('#1f2937')
        .text(
          `${summary.returnSummary?.processedReturns ?? 0} (Rs. ${(summary.returnSummary?.processedAmount ?? 0).toFixed(2)})`,
          margin + 160,
          currentY,
        );

      currentY += 18;

      doc.font('Helvetica')
        .fillColor('#6b7280')
        .text('Pending Returns:', margin, currentY)
        .font('Helvetica-Bold')
        .fillColor('#1f2937')
        .text(
          `${summary.returnSummary?.pendingReturns ?? 0} (Rs. ${(summary.returnSummary?.pendingAmount ?? 0).toFixed(2)})`,
          margin + 160,
          currentY,
        );

      currentY += 25;
    }

    // Top Products Section
    if (topProducts.length > 0 && currentY < pageHeight - 150) {
      if (currentY > pageHeight - 200) {
        doc.addPage();
        currentY = margin + 50;
      }

      doc.fontSize(14)
        .font('Helvetica-Bold')
        .fillColor('#1f2937')
        .text('TOP PRODUCTS', margin, currentY);

      currentY += 25;

      const tableStartY = currentY;
      const headerHeight = 25;
      const rowHeight = 18;

      // Header
      doc.rect(margin, currentY, contentWidth, headerHeight)
        .fill('#1e40af')
        .fillColor('#ffffff')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('#', margin + 10, currentY + 7)
        .text('Product Name', margin + 40, currentY + 7)
        .text('Quantity', margin + contentWidth - 120, currentY + 7, { width: 60, align: 'right' })
        .text('Revenue', margin + contentWidth - 50, currentY + 7, { width: 40, align: 'right' });

      currentY += headerHeight;

      // Rows
      doc.fillColor('#1f2937');
      topProducts.slice(0, 15).forEach((product, index) => {
        if (currentY > pageHeight - 100) {
          doc.addPage();
          currentY = margin + 50;
          // Re-draw header
          doc.rect(margin, currentY, contentWidth, headerHeight)
            .fill('#1e40af')
            .fillColor('#ffffff')
            .fontSize(10)
            .font('Helvetica-Bold')
            .text('#', margin + 10, currentY + 7)
            .text('Product Name', margin + 40, currentY + 7)
            .text('Quantity', margin + contentWidth - 120, currentY + 7, { width: 60, align: 'right' })
            .text('Revenue', margin + contentWidth - 50, currentY + 7, { width: 40, align: 'right' });
          currentY += headerHeight;
        }

        if (index % 2 === 0) {
          doc.rect(margin, currentY, contentWidth, rowHeight).fill('#f9fafb');
        }

        doc.fontSize(9)
          .font('Helvetica')
          .fillColor('#1f2937')
          .text((index + 1).toString(), margin + 10, currentY + 4)
          .text(product.name, margin + 40, currentY + 4, { width: contentWidth - 180 })
          .text(product.totalQuantity.toFixed(0), margin + contentWidth - 120, currentY + 4, { width: 60, align: 'right' })
          .text(`Rs. ${product.totalRevenue.toFixed(2)}`, margin + contentWidth - 50, currentY + 4, { width: 40, align: 'right' });

        currentY += rowHeight;
      });

      currentY += 20;
    }

    // Sales by User Section
    if (salesByUser.length > 0 && currentY < pageHeight - 100) {
      if (currentY > pageHeight - 150) {
        doc.addPage();
        currentY = margin + 50;
      }

      doc.fontSize(14)
        .font('Helvetica-Bold')
        .fillColor('#1f2937')
        .text('SALES BY USER', margin, currentY);

      currentY += 25;

      const headerHeight = 25;
      const rowHeight = 20;

      // Header
      doc.rect(margin, currentY, contentWidth, headerHeight)
        .fill('#1e40af')
        .fillColor('#ffffff')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text('User Name', margin + 10, currentY + 7)
        .text('Total Sales', margin + contentWidth - 150, currentY + 7, { width: 70, align: 'right' })
        .text('Transactions', margin + contentWidth - 70, currentY + 7, { width: 60, align: 'right' });

      currentY += headerHeight;

      // Rows
      doc.fillColor('#1f2937');
      salesByUser.forEach((user, index) => {
        if (currentY > pageHeight - 80) {
          doc.addPage();
          currentY = margin + 50;
        }

        if (index % 2 === 0) {
          doc.rect(margin, currentY, contentWidth, rowHeight).fill('#f9fafb');
        }

        doc.fontSize(9)
          .font('Helvetica')
          .fillColor('#1f2937')
          .text(user.userName, margin + 10, currentY + 5)
          .text(`Rs. ${user.totalSales.toFixed(2)}`, margin + contentWidth - 150, currentY + 5, { width: 70, align: 'right' })
          .text(user.transactionCount.toString(), margin + contentWidth - 70, currentY + 5, { width: 60, align: 'right' });

        currentY += rowHeight;
      });

      currentY += 20;
    }

    // Footer
    if (currentY > pageHeight - 80) {
      doc.addPage();
      currentY = margin + 50;
    }

    doc.strokeColor('#e5e7eb')
      .lineWidth(1)
      .moveTo(margin, currentY)
      .lineTo(margin + contentWidth, currentY)
      .stroke();

    currentY += 15;

    doc.fontSize(10)
      .font('Helvetica')
      .fillColor('#6b7280')
      .text('Generated by Malind Tech Inventory Management System', margin, currentY, {
        width: contentWidth,
        align: 'center',
      });

    currentY += 15;

    doc.fontSize(8)
      .font('Helvetica')
      .fillColor('#9ca3af')
      .text(`Generated on: ${new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })}`, margin, currentY, {
        width: contentWidth,
        align: 'center',
      });

    currentY += 15;

    // Developer credit
    doc.fontSize(8)
      .font('Helvetica')
      .fillColor('#9ca3af')
      .text('Developed by Malind Tech', margin, currentY, {
        width: contentWidth,
        align: 'center',
      });

    // Finalize PDF
    doc.end();

    // Collect PDF buffer
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    
    return new Promise((resolve, reject) => {
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(chunks);
        resolve(pdfBuffer);
      });
      doc.on('error', reject);
    });
  }
}
