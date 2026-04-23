import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaClient, Prisma } from "@prisma/client";
import { CreateSupplierTransactionDto } from "./dto/create-supplier-transaction.dto";
import { UpdateSupplierTransactionDto } from "./dto/update-supplier-transaction.dto";

@Injectable()
export class SupplierTransactionsService {
  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for supplier transaction operations",
      );
    }
    return tenantClient;
  }

  async create(
    tenantClient: PrismaClient,
    supplierId: string,
    createDto: CreateSupplierTransactionDto,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    // Verify supplier exists
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
    });

    if (!supplier) {
      throw new NotFoundException("Supplier not found");
    }

    // Validate that at least one of debit or credit is > 0
    if (createDto.debit === 0 && createDto.credit === 0) {
      throw new BadRequestException(
        "Either debit or credit must be greater than 0",
      );
    }

    // Validate that both are not > 0 at the same time
    if (createDto.debit > 0 && createDto.credit > 0) {
      throw new BadRequestException(
        "Debit and credit cannot both be greater than 0",
      );
    }

    const transaction = await prisma.supplierTransaction.create({
      data: {
        supplierId,
        date: new Date(createDto.date),
        type: createDto.type,
        reference: createDto.reference,
        description: createDto.description,
        debit: new Prisma.Decimal(createDto.debit),
        credit: new Prisma.Decimal(createDto.credit),
        notes: createDto.notes,
        createdById: userId || null,
      },
    });

    return transaction;
  }

  async findAll(tenantClient: PrismaClient, supplierId: string) {
    const prisma = this.getPrisma(tenantClient);

    // Verify supplier exists
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
    });

    if (!supplier) {
      throw new NotFoundException("Supplier not found");
    }

    const transactions = await prisma.supplierTransaction.findMany({
      where: { supplierId },
      orderBy: { date: "asc" },
    });

    return transactions;
  }

  async findOne(
    tenantClient: PrismaClient,
    supplierId: string,
    transactionId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    const transaction = await prisma.supplierTransaction.findFirst({
      where: {
        id: transactionId,
        supplierId,
      },
    });

    if (!transaction) {
      throw new NotFoundException("Transaction not found");
    }

    return transaction;
  }

  async update(
    tenantClient: PrismaClient,
    supplierId: string,
    transactionId: string,
    updateDto: UpdateSupplierTransactionDto,
  ) {
    const prisma = this.getPrisma(tenantClient);

    // Verify transaction exists and belongs to supplier
    const existingTransaction = await prisma.supplierTransaction.findFirst({
      where: {
        id: transactionId,
        supplierId,
      },
    });

    if (!existingTransaction) {
      throw new NotFoundException("Transaction not found");
    }

    // Validate debit/credit if provided
    if (updateDto.debit !== undefined || updateDto.credit !== undefined) {
      const debit = updateDto.debit ?? Number(existingTransaction.debit);
      const credit = updateDto.credit ?? Number(existingTransaction.credit);

      if (debit === 0 && credit === 0) {
        throw new BadRequestException(
          "Either debit or credit must be greater than 0",
        );
      }

      if (debit > 0 && credit > 0) {
        throw new BadRequestException(
          "Debit and credit cannot both be greater than 0",
        );
      }
    }

    const updateData: Prisma.SupplierTransactionUpdateInput = {};

    if (updateDto.date) {
      updateData.date = new Date(updateDto.date);
    }
    if (updateDto.type) {
      updateData.type = updateDto.type;
    }
    if (updateDto.reference) {
      updateData.reference = updateDto.reference;
    }
    if (updateDto.description) {
      updateData.description = updateDto.description;
    }
    if (updateDto.debit !== undefined) {
      updateData.debit = new Prisma.Decimal(updateDto.debit);
    }
    if (updateDto.credit !== undefined) {
      updateData.credit = new Prisma.Decimal(updateDto.credit);
    }
    if (updateDto.notes !== undefined) {
      updateData.notes = updateDto.notes;
    }

    const transaction = await prisma.supplierTransaction.update({
      where: { id: transactionId },
      data: updateData,
    });

    return transaction;
  }

  async remove(
    tenantClient: PrismaClient,
    supplierId: string,
    transactionId: string,
  ) {
    const prisma = this.getPrisma(tenantClient);

    // Verify transaction exists and belongs to supplier
    const transaction = await prisma.supplierTransaction.findFirst({
      where: {
        id: transactionId,
        supplierId,
      },
    });

    if (!transaction) {
      throw new NotFoundException("Transaction not found");
    }

    await prisma.supplierTransaction.delete({
      where: { id: transactionId },
    });

    return { message: "Transaction deleted successfully" };
  }
}
