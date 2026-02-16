import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  BadRequestException,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { CreateProductVariantDto } from "./dto/create-product-variant.dto";
import { UpdateProductVariantDto } from "./dto/update-product-variant.dto";

@Injectable()
export class ProductVariantsService {
  private readonly logger = new Logger(ProductVariantsService.name);

  private getPrisma(tenantClient?: PrismaClient | Prisma.TransactionClient) {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for product variants",
      );
    }

    return tenantClient;
  }

  async create(
    tenantClient: PrismaClient,
    productId: string,
    createVariantDto: CreateProductVariantDto,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Creating variant for product: ${productId}`);

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      this.logger.warn(`Product not found: ${productId}`);
      throw new NotFoundException("Product not found");
    }

    // Check if SKU already exists
    const existingVariant = await prisma.productVariant.findUnique({
      where: { sku: createVariantDto.sku },
    });

    if (existingVariant) {
      this.logger.warn(
        `Variant with SKU ${createVariantDto.sku} already exists`,
      );
      throw new ConflictException("Variant with this SKU already exists");
    }

    // Check if barcode already exists (if provided)
    if (createVariantDto.barcode) {
      const existingBarcode = await prisma.productVariant.findUnique({
        where: { barcode: createVariantDto.barcode },
      });

      if (existingBarcode) {
        this.logger.warn(
          `Variant with barcode ${createVariantDto.barcode} already exists`,
        );
        throw new ConflictException("Variant with this barcode already exists");
      }
    }

    const variant = await prisma.productVariant.create({
      data: {
        ...createVariantDto,
        productId,
      },
    });

    this.logger.log(`Variant created successfully: ${variant.id}`);
    return variant;
  }

  async findAll(tenantClient: PrismaClient, productId: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Fetching variants for product: ${productId}`);

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      this.logger.warn(`Product not found: ${productId}`);
      throw new NotFoundException("Product not found");
    }

    const variants = await prisma.productVariant.findMany({
      where: { productId },
      orderBy: { createdAt: "desc" },
    });

    this.logger.log(
      `Found ${variants.length} variants for product ${productId}`,
    );
    return variants;
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Fetching variant: ${id}`);

    const variant = await prisma.productVariant.findUnique({
      where: { id },
      include: { product: true },
    });

    if (!variant) {
      this.logger.warn(`Variant not found: ${id}`);
      throw new NotFoundException("Variant not found");
    }

    this.logger.log(`Variant found: ${variant.id}`);
    return variant;
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateVariantDto: UpdateProductVariantDto,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Updating variant: ${id}`);

    // Check if variant exists
    await this.findOne(tenantClient, id);

    // Check if SKU is being changed and if new SKU already exists
    if (updateVariantDto.sku) {
      const existingVariant = await prisma.productVariant.findFirst({
        where: {
          sku: updateVariantDto.sku,
          id: { not: id },
        },
      });

      if (existingVariant) {
        this.logger.warn(
          `Variant with SKU ${updateVariantDto.sku} already exists`,
        );
        throw new ConflictException("Variant with this SKU already exists");
      }
    }

    // Check if barcode is being changed and if new barcode already exists
    if (updateVariantDto.barcode) {
      const existingBarcode = await prisma.productVariant.findFirst({
        where: {
          barcode: updateVariantDto.barcode,
          id: { not: id },
        },
      });

      if (existingBarcode) {
        this.logger.warn(
          `Variant with barcode ${updateVariantDto.barcode} already exists`,
        );
        throw new ConflictException("Variant with this barcode already exists");
      }
    }

    const updatedVariant = await prisma.productVariant.update({
      where: { id },
      data: updateVariantDto,
    });

    this.logger.log(`Variant updated successfully: ${updatedVariant.id}`);
    return updatedVariant;
  }

  async remove(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Deleting variant: ${id}`);

    // Check if variant exists
    await this.findOne(tenantClient, id);

    await prisma.productVariant.delete({
      where: { id },
    });

    this.logger.log(`Variant deleted successfully: ${id}`);
    return { message: "Variant deleted successfully" };
  }

  async toggleActive(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Toggling active status for variant: ${id}`);

    const variant = await this.findOne(tenantClient, id);

    const updatedVariant = await prisma.productVariant.update({
      where: { id },
      data: { isActive: !variant.isActive },
    });

    this.logger.log(
      `Variant ${id} is now ${updatedVariant.isActive ? "active" : "inactive"}`,
    );
    return updatedVariant;
  }
}
