import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from "@nestjs/common";
import { OpeningBalanceType, Prisma, PrismaClient } from "@prisma/client";
import {
  CreateSupplierDto,
  SupplierOpeningBalanceDto,
} from "./dto/create-supplier.dto";
import { UpdateSupplierDto } from "./dto/update-supplier.dto";
import { PaginationDto } from "../common/dto/pagination.dto";
import {
  createPaginatedResponse,
  getPaginationParams,
} from "../common/utils/pagination.helper";

@Injectable()
export class SuppliersService {
  private readonly logger = new Logger(SuppliersService.name);

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for supplier operations",
      );
    }

    return tenantClient;
  }

  async create(
    tenantClient: PrismaClient,
    createSupplierDto: CreateSupplierDto,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Creating supplier: ${createSupplierDto.name}`);

    // Check if supplier with same name already exists
    const existingSupplier = await prisma.supplier.findFirst({
      where: { name: createSupplierDto.name },
    });

    if (existingSupplier) {
      this.logger.warn(
        `Supplier with name ${createSupplierDto.name} already exists`,
      );
      throw new ConflictException("Supplier with this name already exists");
    }

    const { openingBalance, ...supplierData } = createSupplierDto as Omit<
      CreateSupplierDto,
      "openingBalance"
    > & {
      openingBalance?: SupplierOpeningBalanceDto;
    };

    const data: Prisma.SupplierCreateInput = {
      ...supplierData,
      createdById: userId || null,
      updatedById: userId || null,
    };

    if (
      openingBalance &&
      openingBalance.amount !== undefined &&
      openingBalance.amount !== null
    ) {
      const amountDecimal = new Prisma.Decimal(openingBalance.amount);
      data.openingBalanceAmount = amountDecimal;
      data.openingBalanceType = openingBalance.type;
      data.openingBalanceDate = openingBalance.date
        ? new Date(openingBalance.date)
        : new Date();
      data.openingBalanceNote = openingBalance.note;

      // Suppliers don't currently maintain a stored balance column; impact is handled in ledger calculations
    }

    const supplier = await prisma.supplier.create({
      data,
    });

    this.logger.log(`Supplier created successfully: ${supplier.id}`);
    return supplier;
  }

  async findAll(
    tenantClient: PrismaClient,
    paginationDto: PaginationDto,
    search?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    const { page = 1, limit = 10 } = paginationDto;
    const { skip, take } = getPaginationParams(page, limit);

    this.logger.log(`Fetching suppliers - search: ${search || "none"}`);

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { contactPerson: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    const [suppliers, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.supplier.count({ where }),
    ]);

    this.logger.log(
      `Found ${total} total suppliers, returning ${suppliers.length} for page ${page}`,
    );
    return createPaginatedResponse(suppliers, total, page, limit);
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Fetching supplier: ${id}`);

    const supplier = await prisma.supplier.findUnique({
      where: { id },
    });

    if (!supplier) {
      this.logger.warn(`Supplier not found: ${id}`);
      throw new NotFoundException("Supplier not found");
    }

    this.logger.log(`Supplier found: ${supplier.name}`);
    return supplier;
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateSupplierDto: UpdateSupplierDto,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Updating supplier: ${id}`);

    // Check if supplier exists
    await this.findOne(prisma, id);

    // Check if name is being changed and if new name already exists
    if (updateSupplierDto.name) {
      const existingSupplier = await prisma.supplier.findFirst({
        where: {
          name: updateSupplierDto.name,
          id: { not: id },
        },
      });

      if (existingSupplier) {
        this.logger.warn(
          `Supplier with name ${updateSupplierDto.name} already exists`,
        );
        throw new ConflictException("Supplier with this name already exists");
      }
    }

    const { openingBalance, ...supplierData } = updateSupplierDto as Omit<
      UpdateSupplierDto,
      "openingBalance"
    > & {
      openingBalance?: SupplierOpeningBalanceDto;
    };

    const data: Prisma.SupplierUpdateInput = {
      ...supplierData,
      updatedById: userId || null,
    };

    if (openingBalance) {
      const purchaseCount = await prisma.purchaseOrder.count({
        where: { supplierId: id },
      });
      if (purchaseCount > 0) {
        throw new BadRequestException(
          "Cannot modify opening balance after purchase orders exist.",
        );
      }

      if (
        openingBalance.amount === undefined ||
        openingBalance.amount === null
      ) {
        data.openingBalanceAmount = null;
        data.openingBalanceType = null;
        data.openingBalanceDate = null;
        data.openingBalanceNote = null;
        data.openingBalanceCreatedById = null;
      } else {
        const amountDecimal = new Prisma.Decimal(openingBalance.amount);
        data.openingBalanceAmount = amountDecimal;
        data.openingBalanceType = openingBalance.type;
        data.openingBalanceDate = openingBalance.date
          ? new Date(openingBalance.date)
          : new Date();
        data.openingBalanceNote = openingBalance.note;
        // openingBalanceCreatedBy left unchanged intentionally
      }
    }

    const updatedSupplier = await prisma.supplier.update({
      where: { id },
      data,
    });

    this.logger.log(`Supplier updated successfully: ${updatedSupplier.id}`);
    return updatedSupplier;
  }

  async remove(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Deleting supplier: ${id}`);

    // Check if supplier exists
    await this.findOne(prisma, id);

    // Check if supplier has products
    const products = await prisma.product.findMany({
      where: { supplierId: id },
    });

    if (products.length > 0) {
      this.logger.warn(`Cannot delete supplier ${id}: has associated products`);
      throw new ConflictException(
        "Cannot delete supplier with associated products",
      );
    }

    await prisma.supplier.delete({
      where: { id },
    });

    this.logger.log(`Supplier deleted successfully: ${id}`);
    return { message: "Supplier deleted successfully" };
  }

  async toggleActive(tenantClient: PrismaClient, id: string, userId?: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Toggling active status for supplier: ${id}`);

    const supplier = await this.findOne(prisma, id);

    const updatedSupplier = await prisma.supplier.update({
      where: { id },
      data: {
        isActive: !supplier.isActive,
        updatedById: userId || null,
      },
    });

    this.logger.log(
      `Supplier ${id} is now ${updatedSupplier.isActive ? "active" : "inactive"}`,
    );
    return updatedSupplier;
  }

  async bulkDelete(tenantClient: PrismaClient, ids: string[]) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Bulk deleting ${ids.length} suppliers`);

    // Check for suppliers with products
    const suppliersWithProducts = await prisma.supplier.findMany({
      where: {
        id: { in: ids },
        products: {
          some: {},
        },
      },
      select: { id: true, name: true },
    });

    if (suppliersWithProducts.length > 0) {
      const supplierNames = suppliersWithProducts.map((s) => s.name);
      throw new ConflictException(
        `Cannot delete suppliers with products: ${supplierNames.join(", ")}`,
      );
    }

    const deletedSuppliers = await prisma.supplier.deleteMany({
      where: { id: { in: ids } },
    });

    this.logger.log(`Bulk deleted ${deletedSuppliers.count} suppliers`);
    return {
      count: deletedSuppliers.count,
      message: "Suppliers deleted successfully",
    };
  }

  async getLedgerOverview(tenantClient: PrismaClient, search?: string) {
    const prisma = this.getPrisma(tenantClient);

    const where: Prisma.SupplierWhereInput = {
      isActive: true,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { contactPerson: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    const suppliers = await prisma.supplier.findMany({
      where,
      select: {
        id: true,
        name: true,
        contactPerson: true,
        email: true,
        phone: true,
        address: true,
        createdAt: true,
        openingBalanceAmount: true,
        openingBalanceType: true,
        openingBalanceDate: true,
        openingBalanceNote: true,
        purchaseOrders: {
          select: {
            id: true,
            totalAmount: true,
            amountPaid: true,
            orderDate: true,
            status: true,
            paymentStatus: true,
            payments: {
              select: {
                id: true,
                amount: true,
                paymentDate: true,
              },
            },
          },
        },
        purchaseReturns: {
          select: {
            id: true,
            totalAmount: true,
            returnDate: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return suppliers.map((supplier) => {
      const totalPurchases = supplier.purchaseOrders.reduce(
        (sum, order) => sum + Number(order.totalAmount),
        0,
      );

      const totalPaidFromPayments = supplier.purchaseOrders.reduce(
        (sum, order) => {
          return (
            sum +
            order.payments.reduce(
              (paymentSum, payment) => paymentSum + Number(payment.amount),
              0,
            )
          );
        },
        0,
      );

      const totalAmountPaid = supplier.purchaseOrders.reduce(
        (sum, order) => sum + Number(order.amountPaid),
        0,
      );

      const totalPaid = Math.max(totalPaidFromPayments, totalAmountPaid);

      const totalReturns = supplier.purchaseReturns.reduce(
        (sum, purchaseReturn) => sum + Number(purchaseReturn.totalAmount),
        0,
      );

      const openingAmount = supplier.openingBalanceAmount
        ? Number(supplier.openingBalanceAmount)
        : 0;
      const openingImpact =
        supplier.openingBalanceType === OpeningBalanceType.PAYABLE
          ? openingAmount
          : supplier.openingBalanceType === OpeningBalanceType.RECEIVABLE
            ? -openingAmount
            : 0;

      const currentBalance =
        openingImpact + totalPurchases - totalPaid - totalReturns;

      const totalPaymentCount = supplier.purchaseOrders.reduce(
        (sum, order) => sum + order.payments.length,
        0,
      );
      const transactionCount =
        supplier.purchaseOrders.length +
        supplier.purchaseReturns.length +
        totalPaymentCount +
        (supplier.openingBalanceAmount ? 1 : 0);

      const allDates: Date[] = [
        ...supplier.purchaseOrders.map((order) => order.orderDate),
        ...supplier.purchaseReturns.map(
          (purchaseReturn) => purchaseReturn.returnDate,
        ),
        ...supplier.purchaseOrders.flatMap((order) =>
          order.payments.map((payment) => payment.paymentDate),
        ),
      ].filter(Boolean) as Date[];

      if (supplier.openingBalanceDate) {
        allDates.push(supplier.openingBalanceDate);
      } else {
        allDates.push(supplier.createdAt);
      }

      const lastTransactionDate =
        allDates.length > 0
          ? new Date(
              Math.max(...allDates.map((date) => date.getTime())),
            ).toISOString()
          : null;

      return {
        id: supplier.id,
        name: supplier.name,
        contactPerson: supplier.contactPerson,
        email: supplier.email,
        phone: supplier.phone,
        address: supplier.address,
        balance: currentBalance,
        totalPurchases,
        totalPaid,
        totalReturns,
        transactionCount,
        lastTransactionDate,
        openingBalanceAmount: openingAmount,
        openingBalanceType: supplier.openingBalanceType,
        openingBalanceDate: supplier.openingBalanceDate,
        openingBalanceNote: supplier.openingBalanceNote,
      };
    });
  }
}
