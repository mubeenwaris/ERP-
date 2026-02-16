import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { PrismaClient, Prisma } from "@prisma/client";
import { CreateProductDto } from "./dto/create-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { AuditService } from "../audit/audit.service";
import { PaginationDto } from "../common/dto/pagination.dto";
import {
  createPaginatedResponse,
  getPaginationParams,
} from "../common/utils/pagination.helper";

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(private auditService: AuditService) {}

  private getPrisma(tenantClient?: PrismaClient): PrismaClient {
    if (!tenantClient) {
      throw new BadRequestException(
        "Tenant context is required for product operations",
      );
    }

    return tenantClient;
  }

  async create(
    tenantClient: PrismaClient,
    createProductDto: CreateProductDto,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(
      `Creating product: ${createProductDto.name} (SKU: ${createProductDto.sku})`,
    );

    // Check if SKU already exists for this company (SKU is unique per company)
    const existingProduct = await prisma.product.findFirst({
      where: {
        sku: createProductDto.sku,
        companyId: createProductDto.companyId || null,
        deletedAt: null,
      },
    });

    if (existingProduct) {
      this.logger.warn(
        `SKU conflict: ${createProductDto.sku} already exists for company ${createProductDto.companyId || "null"}`,
      );
      throw new ConflictException(
        "Product with this SKU already exists for this company",
      );
    }

    // Validate UOM exists
    const uom = await prisma.uOM.findUnique({
      where: { id: createProductDto.uomId },
    });

    if (!uom) {
      this.logger.warn(`UOM not found: ${createProductDto.uomId}`);
      throw new BadRequestException("Invalid UOM ID provided");
    }

    // Validate supplier if provided and fetch supplier name
    let supplierName = createProductDto.supplierName || null;
    if (createProductDto.supplierId) {
      const supplier = await prisma.supplier.findUnique({
        where: { id: createProductDto.supplierId },
        select: { id: true, name: true },
      });

      if (!supplier) {
        this.logger.warn(`Supplier not found: ${createProductDto.supplierId}`);
        throw new BadRequestException("Invalid supplier ID provided");
      }

      // Use supplier name from database if not provided in DTO
      if (!supplierName) {
        supplierName = supplier.name;
      }
    }

    // Validate category if provided
    if (createProductDto.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: createProductDto.categoryId },
      });

      if (!category) {
        this.logger.warn(`Category not found: ${createProductDto.categoryId}`);
        throw new BadRequestException("Invalid category ID provided");
      }
    }

    // Validate company if provided
    const inputAsAny: any = createProductDto as any;
    if (inputAsAny.companyId) {
      const company = await prisma.company.findUnique({
        where: { id: inputAsAny.companyId },
      });
      if (!company) {
        this.logger.warn(`Company not found: ${inputAsAny.companyId}`);
        throw new BadRequestException("Invalid company ID provided");
      }
    }

    // Validate barcode uniqueness if provided and not empty
    if (createProductDto.barcode && createProductDto.barcode.trim() !== "") {
      const existingProduct = await prisma.product.findFirst({
        where: { barcode: createProductDto.barcode },
      });

      if (existingProduct) {
        this.logger.warn(`Barcode already exists: ${createProductDto.barcode}`);
        throw new ConflictException(
          "A product with this barcode already exists",
        );
      }
    }

    // Prepare data for creation, handling optional fields
    const productData = {
      name: createProductDto.name,
      sku: createProductDto.sku,
      categoryId: createProductDto.categoryId || null,
      companyId: (createProductDto as any).companyId || null,
      uomId: createProductDto.uomId,
      reorderLevel: createProductDto.reorderLevel,
      description: createProductDto.description || null,
      barcode:
        createProductDto.barcode && createProductDto.barcode.trim() !== ""
          ? createProductDto.barcode
          : null,
      supplierId: createProductDto.supplierId || null,
      supplierName: supplierName,
      costPrice: createProductDto.costPrice || null,
      sellingPrice: createProductDto.sellingPrice || null,
      minStock: createProductDto.minStock,
      maxStock: createProductDto.maxStock || null,
      isActive: createProductDto.isActive,
      images: createProductDto.images || [],
      createdBy: userId || null,
      updatedBy: userId || null,
    };

    const product = await prisma.product.create({
      data: productData,
      include: {
        uom: {
          select: {
            id: true,
            name: true,
            symbol: true,
          },
        },
        company: {
          select: { id: true, name: true },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    this.logger.log(`Product created successfully: ${product.id}`);

    // Log audit trail
    if (userId) {
      try {
        await this.auditService.log(
          tenantClient,
          userId,
          "USER",
          "Product",
          product.id,
          "CREATE",
          null,
          {
            name: product.name,
            sku: product.sku,
            categoryId: product.categoryId,
            uomId: product.uomId,
            supplierId: product.supplierId,
            costPrice: product.costPrice,
            sellingPrice: product.sellingPrice,
            reorderLevel: product.reorderLevel,
            minStock: product.minStock,
            maxStock: product.maxStock,
          },
        );
      } catch (auditError) {
        this.logger.warn(
          `Failed to log audit trail for product creation: ${auditError.message}`,
        );
      }
    }

    return product;
  }

  async findAll(
    tenantClient: PrismaClient,
    paginationDto: PaginationDto,
    search?: string,
    category?: string,
    status?: string,
    locationId?: string,
    companyId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    // If no page/limit specified, fetch all products (no pagination)
    // If only page is provided without limit, default limit to 100
    // If limit is provided, use it for pagination
    const { page, limit } = paginationDto || {};
    const shouldPaginate = page !== undefined || limit !== undefined;
    const finalPage = shouldPaginate ? (page ?? 1) : undefined;
    const finalLimit = shouldPaginate ? (limit ?? 100) : undefined;

    // Calculate skip/take - use helper if paginating, otherwise undefined
    let skip: number | undefined;
    let take: number | undefined;
    if (finalLimit !== undefined && finalPage !== undefined) {
      const pagination = getPaginationParams(finalPage, finalLimit);
      skip = pagination.skip;
      take = pagination.take;
    }

    this.logger.log(
      `Fetching products - search: ${search || "none"}, category: ${category || "all"}, status: ${status || "all"}, location: ${locationId || "all"}, company: ${companyId || "all"}`,
    );

    if (locationId) {
      this.logger.log(`ðŸ” Filtering products for location: ${locationId}`);
    }

    this.logger.log(
      `ðŸ“Š Status filter: ${status}, will apply filter: ${status === "active" ? "active only" : status === "inactive" ? "inactive only" : "all products"}`,
    );

    const where: any = {
      deletedAt: null, // Exclude soft-deleted products by default
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
      ];
    }

    if (category) {
      // If category is provided as a string (name), find the category ID
      if (typeof category === "string" && !category.includes("-")) {
        const categoryRecord = await prisma.category.findFirst({
          where: {
            name: {
              equals: category,
              mode: "insensitive",
            },
          },
          select: { id: true },
        });
        if (categoryRecord) {
          where.categoryId = categoryRecord.id;
        } else {
          // If category not found, return empty results
          where.categoryId = "non-existent-id";
        }
      } else {
        // If category is provided as ID
        where.categoryId = category;
      }
    }

    // Filter by status if specified
    if (status === "active") {
      where.isActive = true;
    } else if (status === "inactive") {
      where.isActive = false;
    } else if (status === "all") {
      // Explicitly show all products (both active and inactive)
      // No additional filter needed - just non-deleted products
    }
    // If status is not specified, show all non-deleted products

    // Filter by location if specified - only show products that have stock balances at this location
    if (locationId) {
      where.stockBalances = {
        some: {
          locationId: locationId,
        },
      };
    }

    if (companyId) {
      where.companyId = companyId;
    }

    // Log the final where clause for debugging
    this.logger.log(`ðŸ” Final where clause:`, JSON.stringify(where, null, 2));

    // Optimized query with minimal data fetching for POS
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          sku: true,
          barcode: true,
          sellingPrice: true,
          costPrice: true,
          isActive: true,
          createdAt: true,
          supplierId: true,
          supplierName: true,
          reorderLevel: true,
          minStock: true,
          maxStock: true,
          description: true,
          images: true,
          company: {
            select: { id: true, name: true },
          },
          uom: {
            select: {
              id: true,
              name: true,
              symbol: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          stockBalances: {
            where: locationId ? { locationId: locationId } : {},
            select: {
              quantity: true,
              locationId: true,
              location: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        ...(skip !== undefined && take !== undefined ? { skip, take } : {}),
      }),
      prisma.product.count({ where }),
    ]);

    this.logger.log(
      `Found ${total} total products, returning ${products.length}${finalPage ? ` for page ${finalPage}` : " (all products)"}`,
    );

    // Debug: Check if there are any products at all in the database
    if (total === 0) {
      this.logger.warn(
        `âš ï¸ No products found with current filters. Checking if any products exist in database...`,
      );
      const totalProductsInDb = await prisma.product.count();
      this.logger.log(`ðŸ“Š Total products in database: ${totalProductsInDb}`);

      if (totalProductsInDb > 0) {
        const sampleProducts = await prisma.product.findMany({
          take: 3,
          select: { id: true, name: true, isActive: true, deletedAt: true },
        });
        this.logger.log(`ðŸ“‹ Sample products:`, sampleProducts);
      }
    }

    if (locationId) {
      this.logger.log(
        `ðŸ“ Products found for location ${locationId}: ${products.length}`,
      );
      products.forEach((product) => {
        this.logger.log(
          `  - ${product.name}: ${product.stockBalances?.[0]?.quantity || 0} units`,
        );
      });
    }

    return createPaginatedResponse(products, total, page, limit);
  }

  async debugProducts(tenantClient: PrismaClient) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log("ðŸ” Debug: Checking products in database...");

    const totalProducts = await prisma.product.count();
    const activeProducts = await prisma.product.count({
      where: { isActive: true, deletedAt: null },
    });
    const inactiveProducts = await prisma.product.count({
      where: { isActive: false, deletedAt: null },
    });
    const deletedProducts = await prisma.product.count({
      where: { deletedAt: { not: null } },
    });

    const sampleProducts = await prisma.product.findMany({
      take: 5,
      select: {
        id: true,
        name: true,
        sku: true,
        isActive: true,
        deletedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return {
      totalProducts,
      activeProducts,
      inactiveProducts,
      deletedProducts,
      sampleProducts,
    };
  }

  // Optimized method specifically for POS - faster loading
  async findForPOS(
    tenantClient: PrismaClient,
    locationId: string,
    search?: string,
    limit: number = 50,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(
      `ðŸš€ Fast POS query for location: ${locationId}, search: ${search || "none"}`,
    );

    const where: any = {
      deletedAt: null,
      isActive: true, // Only active products for POS
    };

    // Search filter - optimized for POS
    if (search && search.length >= 2) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
        { barcode: { contains: search, mode: "insensitive" } },
      ];
    }

    // Filter by location
    if (locationId) {
      where.stockBalances = {
        some: {
          locationId: locationId,
        },
      };
    }

    const products = await prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        sku: true,
        barcode: true,
        sellingPrice: true,
        costPrice: true,
        isActive: true, // Include isActive field in response
        uom: {
          select: {
            id: true,
            name: true,
            symbol: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
        stockBalances: {
          where: { locationId: locationId },
          select: {
            quantity: true,
            locationId: true,
          },
        },
      },
      orderBy: { name: "asc" }, // Alphabetical order for POS
      take: limit,
    });

    this.logger.log(
      `âš¡ POS query returned ${products.length} products in optimized format`,
    );
    return products;
  }

  async findOne(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Fetching product: ${id}`);

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        uom: {
          select: {
            id: true,
            name: true,
            symbol: true,
          },
        },
        company: {
          select: { id: true, name: true },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!product) {
      this.logger.warn(`Product not found: ${id}`);
      throw new NotFoundException("Product not found");
    }

    this.logger.log(`Product found: ${product.name}`);
    return product;
  }

  async findBySku(tenantClient: PrismaClient, sku: string) {
    const prisma = this.getPrisma(tenantClient);
    return prisma.product.findFirst({
      where: { sku },
    });
  }

  async update(
    tenantClient: PrismaClient,
    id: string,
    updateProductDto: UpdateProductDto,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Updating product: ${id}`);
    this.logger.log(
      `Received update data: ${JSON.stringify(updateProductDto, null, 2)}`,
    );

    try {
      // Check if product exists and get current data for audit logging
      const existingProduct = await this.findOne(prisma, id);

      // Check if SKU is being changed and if new SKU already exists for this company
      if (updateProductDto.sku) {
        this.logger.log(`Checking SKU conflict for: ${updateProductDto.sku}`);
        const companyId =
          (updateProductDto as any).companyId ?? existingProduct.companyId;
        const skuConflict = await prisma.product.findFirst({
          where: {
            sku: updateProductDto.sku,
            companyId: companyId || null,
            id: { not: id },
            deletedAt: null,
          },
        });

        if (skuConflict) {
          this.logger.warn(
            `SKU conflict: ${updateProductDto.sku} already exists for company ${companyId || "null"}`,
          );
          throw new ConflictException(
            "Product with this SKU already exists for this company",
          );
        }
      }

      // Check if barcode is being changed and if new barcode already exists
      if (updateProductDto.barcode && updateProductDto.barcode.trim() !== "") {
        this.logger.log(
          `Checking barcode conflict for: ${updateProductDto.barcode}`,
        );
        const barcodeConflict = await prisma.product.findFirst({
          where: {
            barcode: updateProductDto.barcode,
            id: { not: id },
          },
        });

        if (barcodeConflict) {
          this.logger.warn(
            `Barcode conflict: ${updateProductDto.barcode} already exists`,
          );
          throw new ConflictException(
            "A product with this barcode already exists",
          );
        }
      }

      // Validate category if provided
      if (updateProductDto.categoryId) {
        const category = await prisma.category.findUnique({
          where: { id: updateProductDto.categoryId },
        });

        if (!category) {
          this.logger.warn(
            `Category not found: ${updateProductDto.categoryId}`,
          );
          throw new BadRequestException("Invalid category ID provided");
        }
      }

      // Prepare update data, handling uomId, supplierId, categoryId, companyId properly
      const { uomId, supplierId, categoryId, companyId, ...updateData } =
        updateProductDto as any;

      const updatePayload: any = { ...updateData };

      // Handle barcode - convert empty string to null
      if (updatePayload.barcode !== undefined) {
        updatePayload.barcode =
          updatePayload.barcode && updatePayload.barcode.trim() !== ""
            ? updatePayload.barcode
            : null;
      }

      // Handle UOM relation update
      if (uomId) {
        updatePayload.uom = {
          connect: { id: uomId },
        };
      }

      // Handle Supplier relation update
      if (supplierId) {
        // Fetch supplier to get the name
        const supplier = await prisma.supplier.findUnique({
          where: { id: supplierId },
          select: { id: true, name: true },
        });

        if (!supplier) {
          throw new BadRequestException("Invalid supplier ID provided");
        }

        // Use relation API - Prisma will handle supplierId automatically
        updatePayload.supplier = {
          connect: { id: supplierId },
        };
        // Set supplierName separately as it's not a relation field
        updatePayload.supplierName = supplier.name;
      } else if (
        supplierId === null ||
        supplierId === "" ||
        supplierId === undefined
      ) {
        // Disconnect supplier if empty string, null, or undefined
        // Only disconnect if the product currently has a supplier
        if (existingProduct.supplierId) {
          // Use relation API - Prisma will handle supplierId automatically
          updatePayload.supplier = {
            disconnect: true,
          };
        }
        // Set supplierName separately as it's not a relation field
        updatePayload.supplierName = null;
      }

      // Handle Category relation update
      if (categoryId) {
        updatePayload.category = {
          connect: { id: categoryId },
        };
      } else if (
        categoryId === null ||
        categoryId === "" ||
        categoryId === undefined
      ) {
        // Disconnect category if empty string, null, or undefined
        // Only disconnect if the product currently has a category
        if (existingProduct.categoryId) {
          updatePayload.category = {
            disconnect: true,
          };
        }
      }

      // Handle Company relation update
      if (companyId) {
        updatePayload.company = {
          connect: { id: companyId },
        };
      } else if (
        companyId === null ||
        companyId === "" ||
        companyId === undefined
      ) {
        // Disconnect company if empty string, null, or undefined
        // Only disconnect if the product currently has a company
        if (existingProduct.companyId) {
          updatePayload.company = {
            disconnect: true,
          };
        }
      }

      // Add auditing field
      updatePayload.updatedBy = userId || null;

      const updatedProduct = await prisma.product.update({
        where: { id },
        data: updatePayload,
        include: {
          uom: {
            select: {
              id: true,
              name: true,
              symbol: true,
            },
          },
          company: {
            select: { id: true, name: true },
          },
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          stockBalances: {
            select: {
              quantity: true,
              location: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      });

      // Refetch the product with updated stock balances
      const finalProduct = await prisma.product.findUnique({
        where: { id },
        include: {
          uom: {
            select: {
              id: true,
              name: true,
              symbol: true,
            },
          },
          company: {
            select: {
              id: true,
              name: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
            },
          },
          stockBalances: {
            select: {
              quantity: true,
              location: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      });

      this.logger.log(`Product updated successfully: ${updatedProduct.id}`);
      this.logger.log(
        `Final product stock balances: ${JSON.stringify(finalProduct?.stockBalances)}`,
      );

      // Log audit trail
      if (userId) {
        try {
          await this.auditService.log(
            tenantClient,
            userId,
            "USER",
            "Product",
            id,
            "UPDATE",
            {
              name: existingProduct.name,
              sku: existingProduct.sku,
              categoryId: existingProduct.categoryId,
              uomId: existingProduct.uomId,
              supplierId: existingProduct.supplierId,
              costPrice: existingProduct.costPrice,
              sellingPrice: existingProduct.sellingPrice,
              reorderLevel: existingProduct.reorderLevel,
              minStock: existingProduct.minStock,
              maxStock: existingProduct.maxStock,
            },
            {
              name: finalProduct.name,
              sku: finalProduct.sku,
              categoryId: finalProduct.categoryId,
              uomId: finalProduct.uomId,
              supplierId: finalProduct.supplierId,
              costPrice: finalProduct.costPrice,
              sellingPrice: finalProduct.sellingPrice,
              reorderLevel: finalProduct.reorderLevel,
              minStock: finalProduct.minStock,
              maxStock: finalProduct.maxStock,
            },
          );
        } catch (auditError) {
          this.logger.warn(
            `Failed to log audit trail for product update: ${auditError.message}`,
          );
        }
      }

      return finalProduct;
    } catch (error) {
      this.logger.error(`Error updating product ${id}:`, error);
      throw error;
    }
  }

  async remove(tenantClient: PrismaClient, id: string, userId?: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Soft deleting product: ${id}`);

    // Check if product exists and is not already deleted
    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException("Product not found");
    }

    if (product.deletedAt) {
      throw new ConflictException("Product is already deleted");
    }

    // Check if product has stock balances with non-zero quantities
    const stockBalances = await prisma.stockBalance.findMany({
      where: {
        productId: id,
        quantity: { gt: 0 }, // Only check for non-zero quantities
      },
    });

    if (stockBalances.length > 0) {
      const totalQuantity = stockBalances.reduce(
        (sum, sb) => sum + sb.quantity,
        0,
      );
      this.logger.warn(
        `Cannot delete product ${id}: has stock with quantity ${totalQuantity}`,
      );
      throw new ConflictException(
        `Cannot delete product with existing stock (quantity: ${totalQuantity})`,
      );
    }

    // Soft delete by setting deletedAt
    await prisma.product.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false, // Also mark as inactive
      },
    });

    // Log audit trail
    if (userId) {
      try {
        await this.auditService.log(
          tenantClient,
          userId,
          "USER",
          "Product",
          id,
          "DELETE",
          {
            name: product.name,
            sku: product.sku,
            categoryId: product.categoryId,
            uomId: product.uomId,
            supplierId: product.supplierId,
            costPrice: product.costPrice,
            sellingPrice: product.sellingPrice,
            reorderLevel: product.reorderLevel,
            minStock: product.minStock,
            maxStock: product.maxStock,
          },
          null,
        );
      } catch (auditError) {
        this.logger.warn(
          `Failed to log audit trail for product deletion: ${auditError.message}`,
        );
      }
    }

    this.logger.log(`Product soft deleted successfully: ${id}`);
    return { message: "Product deleted successfully" };
  }

  async getBulkImportHistory(
    tenantClient: PrismaClient,
    paginationDto?: PaginationDto,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log("Fetching bulk import history");

    const page = paginationDto?.page ?? 1;
    const limit = paginationDto?.limit ?? 10;
    const { skip, take } = getPaginationParams(page, limit);

    const [records, total] = await Promise.all([
      prisma.bulkImportRecord.findMany({
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.bulkImportRecord.count(),
    ]);

    return createPaginatedResponse(records, total, page, limit);
  }

  async getDeletedProducts(tenantClient: PrismaClient) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log("Fetching deleted products");

    const deletedProducts = await prisma.product.findMany({
      where: {
        deletedAt: { not: null },
      },
      include: {
        uom: {
          select: {
            id: true,
            name: true,
            symbol: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { deletedAt: "desc" },
    });

    this.logger.log(`Found ${deletedProducts.length} deleted products`);
    return deletedProducts;
  }

  async restoreProduct(
    tenantClient: PrismaClient,
    id: string,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Restoring product: ${id}`);

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException("Product not found");
    }

    if (!product.deletedAt) {
      throw new ConflictException("Product is not deleted");
    }

    await prisma.product.update({
      where: { id },
      data: {
        deletedAt: null,
        isActive: true, // Restore as active
      },
    });

    // Log audit trail
    if (userId) {
      try {
        await this.auditService.log(
          tenantClient,
          userId,
          "USER",
          "Product",
          id,
          "UPDATE",
          {
            name: product.name,
            sku: product.sku,
            categoryId: product.categoryId,
            uomId: product.uomId,
            supplierId: product.supplierId,
            costPrice: product.costPrice,
            sellingPrice: product.sellingPrice,
            reorderLevel: product.reorderLevel,
            minStock: product.minStock,
            maxStock: product.maxStock,
            deletedAt: product.deletedAt,
            isActive: false,
          },
          {
            name: product.name,
            sku: product.sku,
            categoryId: product.categoryId,
            uomId: product.uomId,
            supplierId: product.supplierId,
            costPrice: product.costPrice,
            sellingPrice: product.sellingPrice,
            reorderLevel: product.reorderLevel,
            minStock: product.minStock,
            maxStock: product.maxStock,
            deletedAt: null,
            isActive: true,
          },
        );
      } catch (auditError) {
        this.logger.warn(
          `Failed to log audit trail for product restore: ${auditError.message}`,
        );
      }
    }

    this.logger.log(`Product restored successfully: ${id}`);
    return { message: "Product restored successfully" };
  }

  async permanentDelete(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Permanently deleting product: ${id}`);

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException("Product not found");
    }

    if (!product.deletedAt) {
      throw new ConflictException(
        "Product must be soft deleted before permanent deletion",
      );
    }

    // Check if product has stock balances with non-zero quantities
    const stockBalances = await prisma.stockBalance.findMany({
      where: {
        productId: id,
        quantity: { gt: 0 }, // Only check for non-zero quantities
      },
    });

    if (stockBalances.length > 0) {
      const totalQuantity = stockBalances.reduce(
        (sum, sb) => sum + sb.quantity,
        0,
      );
      this.logger.warn(
        `Cannot permanently delete product ${id}: has stock with quantity ${totalQuantity}`,
      );
      throw new ConflictException(
        `Cannot permanently delete product with existing stock (quantity: ${totalQuantity})`,
      );
    }

    await prisma.product.delete({
      where: { id },
    });

    this.logger.log(`Product permanently deleted: ${id}`);
    return { message: "Product permanently deleted" };
  }

  async bulkPermanentDelete(tenantClient: PrismaClient, ids: string[]) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Bulk permanently deleting ${ids.length} products`);

    if (ids.length === 0) {
      throw new BadRequestException("No products selected for deletion");
    }

    // Check if all products exist and are soft deleted
    const products = await prisma.product.findMany({
      where: {
        id: { in: ids },
        deletedAt: { not: null },
      },
    });

    if (products.length !== ids.length) {
      const foundIds = products.map((p) => p.id);
      const missingIds = ids.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(
        `Products not found or not soft deleted: ${missingIds.join(", ")}`,
      );
    }

    // Check if any products have stock balances with non-zero quantities
    const productsWithStock = await prisma.stockBalance.findMany({
      where: {
        productId: { in: ids },
        quantity: { gt: 0 }, // Only check for non-zero quantities
      },
      select: { productId: true, quantity: true },
    });

    if (productsWithStock.length > 0) {
      const productIdsWithStock = [
        ...new Set(productsWithStock.map((sb) => sb.productId)),
      ];
      throw new ConflictException(
        `Cannot permanently delete products with existing stock: ${productIdsWithStock.join(", ")}`,
      );
    }

    // Permanently delete all products
    const deletedProducts = await prisma.product.deleteMany({
      where: { id: { in: ids } },
    });

    this.logger.log(
      `Bulk permanently deleted ${deletedProducts.count} products`,
    );
    return {
      message: `${deletedProducts.count} products permanently deleted successfully`,
      deletedCount: deletedProducts.count,
    };
  }

  async downloadTemplate(tenantClient: PrismaClient) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log("Generating bulk import template with UOMs");

    // Fetch existing UOMs for dropdown
    const uoms = await prisma.uOM.findMany({
      where: { isActive: true },
      select: { symbol: true, name: true },
      orderBy: { name: "asc" },
    });

    // Fetch existing companies for reference
    const companies = await prisma.company.findMany({
      where: { isActive: true },
      select: { name: true },
      orderBy: { name: "asc" },
    });

    // Fetch existing locations for reference
    const locations = await prisma.location.findMany({
      select: { name: true },
      orderBy: { name: "asc" },
    });

    // Create sample data for template (without SKU - will be auto-generated)
    const sampleData = [
      {
        "Product Name": "Sample Product 1",
        Category: "Electronics",
        Company: companies.length > 0 ? companies[0].name : "Sample Company",
        UOM: "pcs",
        Description: "Sample product description",
        Barcode: "1234567890123",
        "Supplier Name": "Sample Supplier",
        "Cost Price": 100.0,
        "Selling Price": 150.0,
        "Reorder Level": 10,
        "Min Stock": 5,
        "Max Stock": 100,
        "Is Active": true,
        "Location 1 Name":
          locations.length > 0 ? locations[0].name : "Main Warehouse",
        "Location 1 Quantity": 25,
        "Location 2 Name":
          locations.length > 1 ? locations[1].name : "Downtown Store",
        "Location 2 Quantity": 10,
      },
      {
        "Product Name": "Sample Product 2",
        Category: "Clothing",
        Company: companies.length > 1 ? companies[1].name : "",
        UOM: "pcs",
        Description: "Another sample product",
        Barcode: "9876543210987",
        "Supplier Name": "Another Supplier",
        "Cost Price": 50.0,
        "Selling Price": 75.0,
        "Reorder Level": 5,
        "Min Stock": 2,
        "Max Stock": 50,
        "Is Active": true,
        "Location 1 Name":
          locations.length > 0 ? locations[0].name : "Main Warehouse",
        "Location 1 Quantity": 40,
      },
    ];

    // Generate Excel template with multiple sheets
    const xlsx = require("xlsx");
    const workbook = xlsx.utils.book_new();

    // Create main worksheet with sample data
    const worksheet = xlsx.utils.json_to_sheet(sampleData);

    // Create UOM reference sheet
    const uomReferenceData = uoms.map((uom) => ({
      "UOM Symbol": uom.symbol,
      "UOM Name": uom.name,
    }));
    const uomSheet = xlsx.utils.json_to_sheet(uomReferenceData);

    // Create Location reference sheet
    const locationReferenceData = (
      locations.length > 0 ? locations : [{ name: "Main Warehouse" }]
    ).map((location) => ({ "Location Name": location.name }));
    const locationSheet = xlsx.utils.json_to_sheet(locationReferenceData);

    // Create category reference sheet
    const commonCategories = [
      "Electronics",
      "Clothing",
      "Food & Beverage",
      "Books",
      "Toys",
      "Home & Garden",
      "Sports",
      "Health & Beauty",
    ];
    const categoryReferenceData = commonCategories.map((cat) => ({
      Category: cat,
    }));
    const categorySheet = xlsx.utils.json_to_sheet(categoryReferenceData);

    // Create company reference sheet
    const companyReferenceData =
      companies.length > 0
        ? companies.map((comp) => ({ Company: comp.name }))
        : [{ Company: "Sample Company" }];
    const companySheet = xlsx.utils.json_to_sheet(companyReferenceData);

    // Create detailed instructions sheet
    const instructionsData = [
      {
        Field: "Product Name",
        Required: "Yes",
        Description: "Name of the product",
        Example: "iPhone 15 Pro",
      },
      {
        Field: "Category",
        Required: "No",
        Description: "Product category (see Category Reference sheet)",
        Example: "Electronics",
      },
      {
        Field: "Company",
        Required: "No",
        Description: "Product company (see Company Reference sheet)",
        Example: "Apple Inc.",
      },
      {
        Field: "UOM",
        Required: "Yes",
        Description: "Unit of measure (see UOM Reference sheet)",
        Example: "pcs",
      },
      {
        Field: "Description",
        Required: "No",
        Description: "Product description",
        Example: "Latest iPhone model",
      },
      {
        Field: "Barcode",
        Required: "No",
        Description: "Product barcode",
        Example: "1234567890123",
      },
      {
        Field: "Supplier Name",
        Required: "No",
        Description: "Supplier name",
        Example: "Apple Inc.",
      },
      {
        Field: "Cost Price",
        Required: "No",
        Description: "Cost price (numbers only)",
        Example: "800.00",
      },
      {
        Field: "Selling Price",
        Required: "No",
        Description: "Selling price (numbers only)",
        Example: "999.00",
      },
      {
        Field: "Reorder Level",
        Required: "No",
        Description: "Reorder level (numbers only)",
        Example: "10",
      },
      {
        Field: "Min Stock",
        Required: "No",
        Description: "Minimum stock (numbers only)",
        Example: "5",
      },
      {
        Field: "Max Stock",
        Required: "No",
        Description: "Maximum stock (numbers only)",
        Example: "100",
      },
      {
        Field: "Is Active",
        Required: "No",
        Description: "Active status (true/false)",
        Example: "true",
      },
      {
        Field: "Location X Name",
        Required: "No",
        Description:
          "Location name for initial stock (must match an existing location)",
        Example: "Main Warehouse",
      },
      {
        Field: "Location X Quantity",
        Required: "No",
        Description:
          "Initial quantity at the location (numbers only, cannot be negative)",
        Example: "25",
      },
    ];

    const instructionsSheet = xlsx.utils.json_to_sheet(instructionsData);

    // Create setup instructions sheet
    const setupInstructions = [
      {
        Step: "1",
        Action: "Download Template",
        Description: "Download this Excel template file",
      },
      {
        Step: "2",
        Action: "Check Reference Sheets",
        Description:
          "Review UOM Reference, Category Reference, and Company Reference sheets for valid options",
      },
      {
        Step: "3",
        Action: "Fill Product Data",
        Description: "Enter your product information in the Products sheet",
      },
      {
        Step: "4",
        Action: "Use Valid UOMs",
        Description:
          "For UOM column, use only values from UOM Reference sheet (e.g., pcs, kg, l, etc.)",
      },
      {
        Step: "5",
        Action: "Use Valid Categories",
        Description:
          "For Category column, use only values from Category Reference sheet",
      },
      {
        Step: "6",
        Action: "Use Valid Companies",
        Description:
          "For Company column, use only values from Company Reference sheet (or leave empty)",
      },
      {
        Step: "7",
        Action: "Assign Location Stock (Optional)",
        Description:
          "Use Location X Name / Location X Quantity columns to set starting stock per location (see Location Reference sheet)",
      },
      {
        Step: "8",
        Action: "Save and Upload",
        Description:
          "Save the file and upload it through the bulk import interface",
      },
      {
        Step: "9",
        Action: "Auto-SKU Generation",
        Description: "SKUs will be automatically generated for all products",
      },
    ];

    const setupSheet = xlsx.utils.json_to_sheet(setupInstructions);

    // Add sheets to workbook
    xlsx.utils.book_append_sheet(workbook, worksheet, "Products");
    xlsx.utils.book_append_sheet(
      workbook,
      instructionsSheet,
      "Field Instructions",
    );
    xlsx.utils.book_append_sheet(workbook, uomSheet, "UOM Reference");
    xlsx.utils.book_append_sheet(workbook, categorySheet, "Category Reference");
    xlsx.utils.book_append_sheet(workbook, companySheet, "Company Reference");
    xlsx.utils.book_append_sheet(workbook, locationSheet, "Location Reference");
    xlsx.utils.book_append_sheet(workbook, setupSheet, "Setup Instructions");

    // Generate buffer
    const buffer = xlsx.write(workbook, { type: "buffer", bookType: "xlsx" });

    return {
      filename: "product-import-template.xlsx",
      content: buffer,
      contentType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    };
  }

  async previewBulkImport(
    tenantClient: PrismaClient,
    file: Express.Multer.File,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Previewing bulk import file: ${file.originalname}`);

    try {
      const data = await this.parseFile(prisma, file);
      this.logger.log(`Parsed ${data.length} products from file`);
      return data;
    } catch (error) {
      this.logger.error("Error parsing file:", error);
      throw new BadRequestException(
        "Invalid file format. Please use CSV or Excel format.",
      );
    }
  }

  async bulkImport(
    tenantClient: PrismaClient,
    file: Express.Multer.File,
    userId?: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Starting bulk import for file: ${file.originalname}`);

    // Create bulk import record
    let importRecord = null;
    if (userId) {
      importRecord = await prisma.bulkImportRecord.create({
        data: {
          fileName: file.filename || file.originalname,
          originalFileName: file.originalname,
          status: "processing",
          totalRecords: 0, // Will be updated after parsing
          successfulRecords: 0,
          failedRecords: 0,
          errors: [],
          userId: userId,
          summary: {
            productsCreated: 0,
            productsUpdated: 0,
            categoriesCreated: 0,
            companiesCreated: 0,
            suppliersCreated: 0,
            uomsCreated: 0,
          },
        },
      });
    }

    try {
      const data = await this.parseFile(prisma, file);
      const locationLookup = await this.buildLocationLookup(prisma);
      const results = {
        imported: 0,
        failed: 0,
        errors: [] as Array<{ row: number; field: string; message: string }>,
        availableUomsCache: null as Array<{
          symbol: string;
          name: string;
        }> | null,
        categoriesCreated: 0,
        companiesCreated: 0,
        suppliersCreated: 0,
        uomsCreated: 0,
        stockAdjustments: 0,
        totalStockQuantity: 0,
        locationsTouched: new Set<string>(),
      };

      // Update total records count
      if (importRecord) {
        await prisma.bulkImportRecord.update({
          where: { id: importRecord.id },
          data: { totalRecords: data.length },
        });
      }

      for (let i = 0; i < data.length; i++) {
        try {
          const productData = data[i];

          // Validate required fields (SKU is now auto-generated)
          if (!productData.name) {
            results.failed++;
            results.errors.push({
              row: i + 2, // +2 because CSV has header and 0-based index
              field: "name",
              message: "Product name is required",
            });
            continue;
          }

          if (
            productData.locationErrors &&
            productData.locationErrors.length > 0
          ) {
            results.failed++;
            results.errors.push({
              row: i + 2,
              field: "locations",
              message: productData.locationErrors.join("; "),
            });
            continue;
          }

          const rawLocations = Array.isArray(productData.locations)
            ? productData.locations
            : [];
          const { resolvedLocations, errors: locationResolutionErrors } =
            this.resolveLocationsForImport(rawLocations, locationLookup);

          if (locationResolutionErrors.length > 0) {
            results.failed++;
            results.errors.push({
              row: i + 2,
              field: "locations",
              message: locationResolutionErrors.join("; "),
            });
            continue;
          }

          // Auto-generate SKU
          const timestamp = Date.now();
          const randomSuffix = Math.random()
            .toString(36)
            .substring(2, 8)
            .toUpperCase();
          const generatedSku = `PROD-${timestamp}-${randomSuffix}`;

          // Ensure SKU is unique (very unlikely but check anyway)
          let finalSku = generatedSku;
          let counter = 1;
          while (await prisma.product.findFirst({ where: { sku: finalSku } })) {
            finalSku = `${generatedSku}-${counter}`;
            counter++;
          }

          // Validate UOM - handle case sensitivity, whitespace, and common variations
          const rawUomValue = (productData.uomId || "pcs").toString().trim();
          const uomValue = rawUomValue.toLowerCase();

          // Common UOM variations mapping (e.g., "piece" -> "pcs", "kilogram" -> "kg")
          const uomVariations: Record<string, string> = {
            piece: "pcs",
            pieces: "pcs",
            pc: "pcs",
            pcs: "pcs",
            kilogram: "kg",
            kilograms: "kg",
            kg: "kg",
            kgs: "kg",
            gram: "g",
            grams: "g",
            g: "g",
            liter: "l",
            liters: "l",
            litre: "l",
            litres: "l",
            l: "l",
            milliliter: "ml",
            milliliters: "ml",
            millilitre: "ml",
            millilitres: "ml",
            ml: "ml",
            meter: "m",
            meters: "m",
            metre: "m",
            metres: "m",
            m: "m",
            centimeter: "cm",
            centimeters: "cm",
            centimetre: "cm",
            centimetres: "cm",
            cm: "cm",
            box: "box",
            boxes: "box",
            pack: "pack",
            packs: "pack",
            package: "pack",
            packages: "pack",
            bottle: "bottle",
            bottles: "bottle",
            can: "can",
            cans: "can",
            ream: "ream",
            reams: "ream",
          };

          // Normalize using variations if available
          const normalizedUom = uomVariations[uomValue] || uomValue;

          // First try exact match (case-insensitive)
          let uom = await prisma.uOM.findFirst({
            where: {
              symbol: {
                equals: normalizedUom,
                mode: "insensitive",
              },
              isActive: true,
            },
          });

          // If not found, try matching by name
          if (!uom) {
            uom = await prisma.uOM.findFirst({
              where: {
                name: {
                  equals: rawUomValue,
                  mode: "insensitive",
                },
                isActive: true,
              },
            });
          }

          // If still not found, try manual matching against all active UOMs
          if (!uom) {
            // Get all active UOMs and do manual matching
            const allUoms = await prisma.uOM.findMany({
              where: { isActive: true },
            });

            uom = allUoms.find(
              (u) =>
                u.symbol.toLowerCase().trim() === normalizedUom ||
                u.symbol.toLowerCase().trim() === uomValue ||
                u.name.toLowerCase().trim() === uomValue ||
                u.name.toLowerCase().trim() === rawUomValue.toLowerCase(),
            );
          }

          if (!uom) {
            results.failed++;
            // Get available UOM symbols for better error message (cache to avoid multiple queries)
            if (!results.availableUomsCache) {
              results.availableUomsCache = await prisma.uOM.findMany({
                where: { isActive: true },
                select: { symbol: true, name: true },
                orderBy: { symbol: "asc" },
              });
            }
            const availableSymbols = results.availableUomsCache
              .map((u) => `${u.symbol} (${u.name})`)
              .join(", ");

            // Log the actual UOM value that failed for debugging
            this.logger.warn(
              `Row ${i + 2}: Invalid UOM "${productData.uomId || ""}" (normalized: "${uomValue}")`,
            );

            results.errors.push({
              row: i + 2,
              field: "uom",
              message: `Invalid UOM symbol "${productData.uomId || ""}". Available UOMs: ${availableSymbols}`,
            });
            continue;
          }

          // Handle category - find existing or create new
          let categoryId = null;
          if (productData.category) {
            let category = await prisma.category.findFirst({
              where: {
                name: {
                  equals: productData.category,
                  mode: "insensitive",
                },
              },
            });

            if (!category) {
              // Create new category
              category = await prisma.category.create({
                data: {
                  name: productData.category.trim(), // Ensure trimmed name
                  description: `Category for ${productData.category.trim()}`,
                  isActive: true,
                },
              });
              // Track categories created
              results.categoriesCreated++;
              this.logger.log(`Created new category: ${category.name}`);
            }
            categoryId = category.id;
          }

          // Handle company - find existing or create new
          let companyId = null;
          if (
            productData.company &&
            String(productData.company).trim() !== ""
          ) {
            const companyName = String(productData.company).trim();
            let company = await prisma.company.findFirst({
              where: {
                name: {
                  equals: companyName,
                  mode: "insensitive",
                },
              },
            });

            if (!company) {
              // Create new company
              company = await prisma.company.create({
                data: {
                  name: companyName, // Use trimmed name
                  isActive: true,
                },
              });
              // Track companies created
              results.companiesCreated++;
              this.logger.log(`Created new company: ${company.name}`);
            }
            companyId = company.id;
          }

          // Handle supplier - find existing or create new
          let supplierId = null;
          let supplierName = null;
          if (
            productData.supplierName &&
            String(productData.supplierName).trim() !== ""
          ) {
            const supplierNameValue = String(productData.supplierName).trim();
            let supplier = await prisma.supplier.findFirst({
              where: {
                name: {
                  equals: supplierNameValue,
                  mode: "insensitive",
                },
              },
            });

            if (!supplier) {
              // Create new supplier
              supplier = await prisma.supplier.create({
                data: {
                  name: supplierNameValue, // Use trimmed name
                  isActive: true,
                },
              });
              // Track suppliers created
              results.suppliersCreated++;
              this.logger.log(`Created new supplier: ${supplier.name}`);
            }
            supplierId = supplier.id;
            supplierName = supplier.name;
          }

          // Create product with auto-generated SKU inside transaction and apply initial stock
          const { product: createdProduct, stockSummary } =
            await prisma.$transaction(async (tx) => {
              const product = await tx.product.create({
                data: {
                  name: productData.name,
                  sku: finalSku, // Use auto-generated SKU
                  categoryId: categoryId,
                  companyId: companyId,
                  uomId: uom.id,
                  reorderLevel: productData.reorderLevel || 0,
                  description: productData.description || null,
                  barcode: productData.barcode || null,
                  supplierId: supplierId,
                  supplierName: supplierName,
                  costPrice: productData.costPrice || null,
                  sellingPrice: productData.sellingPrice || null,
                  minStock: productData.minStock || 0,
                  maxStock: productData.maxStock || null,
                  isActive: this.parseBooleanValue(
                    productData.isActive ?? true,
                  ),
                },
              });

              let summary = {
                adjustments: 0,
                totalQuantity: 0,
                touchedLocationNames: [] as string[],
              };

              if (resolvedLocations.length > 0) {
                summary = await this.applyInitialStock(
                  tx,
                  product.id,
                  resolvedLocations,
                  userId,
                );
              }

              return { product, stockSummary: summary };
            });

          if (stockSummary.adjustments > 0) {
            results.stockAdjustments += stockSummary.adjustments;
            results.totalStockQuantity += stockSummary.totalQuantity;
            stockSummary.touchedLocationNames.forEach((name) =>
              results.locationsTouched.add(name),
            );
          }

          // Log audit trail for each product created
          if (userId) {
            try {
              await this.auditService.log(
                tenantClient,
                userId,
                "USER",
                "Product",
                createdProduct.id,
                "CREATE",
                undefined,
                {
                  name: createdProduct.name,
                  sku: createdProduct.sku,
                  categoryId: createdProduct.categoryId,
                  companyId: createdProduct.companyId,
                  source: "bulk_import",
                },
              );
            } catch (auditError) {
              this.logger.warn(
                `Failed to log audit for product ${createdProduct.id}:`,
                auditError,
              );
            }
          }

          results.imported++;
        } catch (error) {
          results.failed++;
          results.errors.push({
            row: i + 2,
            field: "general",
            message: error.message || "Unknown error",
          });
        }
      }

      this.logger.log(
        `Bulk import completed: ${results.imported} imported, ${results.failed} failed`,
      );

      // Update import record with results
      if (importRecord) {
        await prisma.bulkImportRecord.update({
          where: { id: importRecord.id },
          data: {
            status: results.failed === 0 ? "completed" : "completed",
            successfulRecords: results.imported,
            failedRecords: results.failed,
            errors: results.errors.map(
              (err) => `Row ${err.row}: ${err.message}`,
            ),
            completedAt: new Date(),
            summary: {
              productsCreated: results.imported,
              productsUpdated: 0,
              categoriesCreated: results.categoriesCreated || 0,
              companiesCreated: results.companiesCreated || 0,
              suppliersCreated: results.suppliersCreated || 0,
              uomsCreated: results.uomsCreated || 0,
              stockAdjustments: results.stockAdjustments,
              totalStockQuantity: results.totalStockQuantity,
              locationsTouched: Array.from(results.locationsTouched),
            },
          },
        });

        // Log audit trail for bulk import operation
        if (userId) {
          try {
            await this.auditService.log(
              tenantClient,
              userId,
              "USER",
              "BulkImport",
              importRecord.id,
              "CREATE",
              undefined,
              {
                fileName: file.originalname,
                totalRecords: data.length,
                successfulRecords: results.imported,
                failedRecords: results.failed,
                productsCreated: results.imported,
                categoriesCreated: results.categoriesCreated || 0,
                companiesCreated: results.companiesCreated || 0,
                suppliersCreated: results.suppliersCreated || 0,
                uomsCreated: results.uomsCreated || 0,
                stockAdjustments: results.stockAdjustments,
                totalStockQuantity: results.totalStockQuantity,
                locationsTouched: Array.from(results.locationsTouched),
                status:
                  results.failed === 0 ? "completed" : "completed_with_errors",
              },
            );
          } catch (auditError) {
            this.logger.warn(
              `Failed to log audit for bulk import ${importRecord.id}:`,
              auditError,
            );
          }
        }
      }

      // Clean up cache from results before returning
      const { availableUomsCache, locationsTouched, ...cleanResults } = results;
      const responseData = {
        ...cleanResults,
        locationsTouched: Array.from(locationsTouched),
      };

      return {
        success: true,
        message: `Import completed. ${responseData.imported} products imported successfully, ${responseData.failed} failed.`,
        data: responseData,
      };
    } catch (error) {
      this.logger.error("Bulk import error:", error);

      // Update import record with error status
      if (importRecord) {
        await prisma.bulkImportRecord.update({
          where: { id: importRecord.id },
          data: {
            status: "failed",
            errors: [error.message || "Unknown error occurred"],
            completedAt: new Date(),
          },
        });
      }

      throw new BadRequestException(
        "Error processing file. Please check the format and try again.",
      );
    }
  }

  private generateBulkImportReference(): string {
    return `BULK-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  }

  private normalizeQuantity(value: any): number | null {
    if (typeof value === "number") {
      if (Number.isNaN(value)) {
        return null;
      }
      return value;
    }

    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed === "") {
        return null;
      }
      const parsed = Number(trimmed.replace(/,/g, ""));
      return Number.isNaN(parsed) ? null : parsed;
    }

    return null;
  }

  private extractLocationData(row: Record<string, any>) {
    const locations: Array<{ name: string; quantity: number }> = [];
    const errors: string[] = [];
    if (!row || typeof row !== "object") {
      return { locations, errors };
    }

    const keys = Object.keys(row);
    const keyLookup = new Map<string, string>();
    keys.forEach((key) => keyLookup.set(key.toLowerCase(), key));

    const seenNames = new Set<string>();
    const locationNamePattern = /^location\s*(\d+)\s*name$/i;

    for (const key of keys) {
      const match = key.match(locationNamePattern);
      if (!match) {
        continue;
      }

      const index = match[1];
      const rawName = row[key];
      const name =
        rawName !== undefined && rawName !== null ? String(rawName).trim() : "";

      const quantityKeyVariants = [
        `location ${index} quantity`,
        `location ${index} qty`,
      ];

      let quantityValue: any;
      for (const variant of quantityKeyVariants) {
        const resolvedKey = keyLookup.get(variant);
        if (resolvedKey !== undefined) {
          quantityValue = row[resolvedKey];
          break;
        }
      }

      const hasQuantity =
        quantityValue !== undefined &&
        quantityValue !== null &&
        !(typeof quantityValue === "string" && quantityValue.trim() === "");

      if (name === "" && !hasQuantity) {
        // Both blank â€“ ignore this pair
        continue;
      }

      if (name === "") {
        errors.push(
          `Location ${index}: name is required when quantity is provided`,
        );
        continue;
      }

      const normalizedName = name.toLowerCase();
      if (seenNames.has(normalizedName)) {
        errors.push(`Duplicate location "${name}" in the same row`);
        continue;
      }

      if (!hasQuantity) {
        errors.push(`Location ${index}: quantity is required for "${name}"`);
        continue;
      }

      const quantity = this.normalizeQuantity(quantityValue);
      if (quantity === null) {
        errors.push(
          `Location ${index}: invalid quantity "${quantityValue}" for "${name}"`,
        );
        continue;
      }

      if (quantity < 0) {
        errors.push(
          `Location ${index}: quantity cannot be negative for "${name}"`,
        );
        continue;
      }

      seenNames.add(normalizedName);
      locations.push({ name, quantity });
    }

    return { locations, errors };
  }

  private async buildLocationLookup(
    prisma: PrismaClient,
  ): Promise<Map<string, { id: string; name: string }>> {
    const locations = await prisma.location.findMany({
      select: { id: true, name: true },
    });
    const lookup = new Map<string, { id: string; name: string }>();
    locations.forEach((location) => {
      lookup.set(location.name.trim().toLowerCase(), location);
    });
    return lookup;
  }

  private resolveLocationsForImport(
    locations: Array<{ name: string; quantity: number }>,
    locationLookup: Map<string, { id: string; name: string }>,
  ) {
    const errors: string[] = [];
    const resolved: Array<{
      locationId: string;
      name: string;
      quantity: number;
    }> = [];
    const seenLocationIds = new Set<string>();

    for (const location of locations) {
      const normalizedName = location.name.trim().toLowerCase();
      const match = locationLookup.get(normalizedName);

      if (!match) {
        errors.push(
          `Unknown location "${location.name}". Please make sure it exists in the system.`,
        );
        continue;
      }

      if (seenLocationIds.has(match.id)) {
        errors.push(`Duplicate location "${location.name}" in the same row`);
        continue;
      }

      seenLocationIds.add(match.id);
      resolved.push({
        locationId: match.id,
        name: match.name,
        quantity: location.quantity,
      });
    }

    return { resolvedLocations: resolved, errors };
  }

  private async applyInitialStock(
    tx: Prisma.TransactionClient,
    productId: string,
    locations: Array<{ locationId: string; name: string; quantity: number }>,
    userId?: string,
  ) {
    let adjustments = 0;
    let totalQuantity = 0;
    const touchedNames: string[] = [];

    for (const location of locations) {
      if (!location || location.quantity === 0) {
        continue;
      }

      await tx.stockBalance.upsert({
        where: {
          productId_locationId: {
            productId,
            locationId: location.locationId,
          },
        },
        update: {
          quantity: {
            increment: location.quantity,
          },
          lastUpdated: new Date(),
        },
        create: {
          productId,
          locationId: location.locationId,
          quantity: location.quantity,
          lastUpdated: new Date(),
        },
      });

      if (userId) {
        await tx.stockTransaction.create({
          data: {
            productId,
            fromLocationId: location.locationId,
            type: "ADJUSTMENT",
            quantity: location.quantity,
            referenceNo: this.generateBulkImportReference(),
            remarks: "Bulk import initial stock assignment",
            createdBy: userId,
          },
        });
      }

      adjustments++;
      totalQuantity += location.quantity;
      touchedNames.push(location.name);
    }

    return {
      adjustments,
      totalQuantity,
      touchedLocationNames: touchedNames,
    };
  }

  /**
   * Parse boolean value from various formats (Excel can have different formats)
   * Handles: true, false, "true", "false", "TRUE", "FALSE", "yes", "no", "YES", "NO", "1", "0", 1, 0
   * Excel may also store boolean TRUE/FALSE as numbers: 1 for true, 0 for false
   */
  private parseBooleanValue(value: any): boolean {
    // Handle undefined/null - default to active
    if (value === undefined || value === null || value === "") {
      return true;
    }

    // If already boolean, return as is
    if (typeof value === "boolean") {
      return value;
    }

    // Handle numeric values (Excel may store TRUE as 1, FALSE as 0)
    if (typeof value === "number") {
      return value !== 0 && !isNaN(value);
    }

    // Convert to string and normalize
    const strValue = String(value).trim();
    const lowerValue = strValue.toLowerCase();

    // Check for true values (case-insensitive) - includes common Excel formats
    const trueValues = [
      "true",
      "yes",
      "1",
      "y",
      "active",
      "enabled",
      "on",
      "1.0",
      "1.00",
    ];
    if (trueValues.includes(lowerValue)) {
      this.logger.debug(`Parsed boolean: "${value}" -> true`);
      return true;
    }

    // Check for false values (case-insensitive)
    const falseValues = [
      "false",
      "no",
      "0",
      "n",
      "inactive",
      "disabled",
      "off",
      "0.0",
      "0.00",
    ];
    if (falseValues.includes(lowerValue)) {
      this.logger.debug(`Parsed boolean: "${value}" -> false`);
      return false;
    }

    // Log warning for unexpected values, but default to true (safer default)
    this.logger.warn(
      `Unexpected boolean value format: "${value}" (type: ${typeof value}, length: ${String(value).length}), defaulting to true`,
    );
    return true;
  }

  private async parseFile(
    prisma: PrismaClient,
    file: Express.Multer.File,
  ): Promise<any[]> {
    const fs = require("fs");
    const path = require("path");
    const csv = require("csv-parser");
    const xlsx = require("xlsx");

    // Use file.path if available (from multer diskStorage), otherwise fallback to buffer
    let tempPath: string | null = file.path ? path.normalize(file.path) : null;
    let createdFromBuffer = false;

    // If path is not provided or file doesn't exist, try to use buffer
    if (!tempPath || !fs.existsSync(tempPath)) {
      // If buffer is available, write it to a temp file
      if (file.buffer) {
        const tempDir = path.join(process.cwd(), "temp");
        if (!fs.existsSync(tempDir)) {
          fs.mkdirSync(tempDir, { recursive: true });
        }
        tempPath = path.join(
          tempDir,
          `temp-${Date.now()}-${Math.random().toString(36).substring(7)}.csv`,
        );
        fs.writeFileSync(tempPath, file.buffer);
        createdFromBuffer = true;
        this.logger.debug(`Created temp file from buffer: ${tempPath}`);
      } else {
        throw new Error(
          `File path not provided and buffer not available. Path: ${file.path}`,
        );
      }
    }

    // Verify file exists and is readable
    if (!fs.existsSync(tempPath)) {
      throw new Error(`File does not exist at path: ${tempPath}`);
    }

    try {
      if (file.mimetype === "text/csv") {
        return new Promise((resolve, reject) => {
          const results: any[] = [];
          fs.createReadStream(tempPath)
            .pipe(csv())
            .on("data", (data: any) => {
              // Map CSV columns to our data structure (SKU is auto-generated)
              const { locations, errors: locationErrors } =
                this.extractLocationData(data);
              const mappedData = {
                name: data["Product Name"] || data.name,
                // SKU will be auto-generated, not from file
                category: data["Category"] || data.category,
                company: data["Company"] || data.company,
                uomId: (data["UOM"] || data.uom || "pcs").toString().trim(),
                reorderLevel: parseFloat(
                  data["Reorder Level"] || data.reorderLevel || "0",
                ),
                description: data["Description"] || data.description,
                barcode: data["Barcode"] || data.barcode,
                supplierName: data["Supplier Name"] || data.supplierName,
                costPrice: parseFloat(
                  data["Cost Price"] || data.costPrice || "0",
                ),
                sellingPrice: parseFloat(
                  data["Selling Price"] || data.sellingPrice || "0",
                ),
                minStock: parseInt(data["Min Stock"] || data.minStock || "0"),
                maxStock: parseInt(data["Max Stock"] || data.maxStock || "0"),
                isActive: this.parseBooleanValue(
                  data["Is Active"] ?? data.isActive ?? true,
                ),
                locations,
                locationErrors,
              };
              results.push(mappedData);
            })
            .on("end", () => resolve(results))
            .on("error", reject);
        });
      } else if (
        file.mimetype ===
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
        file.mimetype === "application/vnd.ms-excel"
      ) {
        const workbook = xlsx.readFile(tempPath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        // Use raw: false to convert all values to strings for consistent parsing
        // This ensures boolean TRUE/FALSE from Excel become strings "TRUE"/"FALSE"
        const jsonData = xlsx.utils.sheet_to_json(worksheet, {
          raw: false,
          defval: null,
        });

        return jsonData.map((row: any) => {
          const { locations, errors: locationErrors } =
            this.extractLocationData(row);
          return {
            name: row["Product Name"] || row.name,
            // SKU will be auto-generated, not from file
            category: row["Category"] || row.category,
            company: row["Company"] || row.company,
            uomId: row["UOM"] || row.uom || "pcs",
            reorderLevel: parseFloat(
              row["Reorder Level"] || row.reorderLevel || "0",
            ),
            description: row["Description"] || row.description,
            barcode: row["Barcode"] || row.barcode,
            supplierName: row["Supplier Name"] || row.supplierName,
            costPrice: parseFloat(row["Cost Price"] || row.costPrice || "0"),
            sellingPrice: parseFloat(
              row["Selling Price"] || row.sellingPrice || "0",
            ),
            minStock: parseInt(row["Min Stock"] || row.minStock || "0"),
            maxStock: parseInt(row["Max Stock"] || row.maxStock || "0"),
            isActive: this.parseBooleanValue(
              row["Is Active"] ?? row.isActive ?? true,
            ),
            locations,
            locationErrors,
          };
        });
      } else {
        throw new Error("Unsupported file format");
      }
    } finally {
      // Clean up temp file (only if we created it from buffer)
      // Multer will handle cleanup for files it created via diskStorage
      if (createdFromBuffer && tempPath) {
        try {
          if (fs.existsSync(tempPath)) {
            fs.unlinkSync(tempPath);
            this.logger.debug(`Cleaned up temp file: ${tempPath}`);
          }
        } catch (error) {
          // Ignore cleanup errors to prevent test failures
          this.logger.warn(`Failed to cleanup temp file: ${tempPath}`, error);
        }
      }
    }
  }

  async getCategories(tenantClient: PrismaClient) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log("Fetching product categories");

    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    this.logger.log(`Found ${categories.length} active categories`);
    return categories;
  }

  async createCategory(tenantClient: PrismaClient, name: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Creating category: ${name}`);

    // Check if category already exists
    const existingCategory = await prisma.category.findFirst({
      where: {
        name: {
          equals: name,
          mode: "insensitive",
        },
      },
    });

    if (existingCategory) {
      this.logger.warn(`Category already exists: ${name}`);
      throw new ConflictException("A category with this name already exists");
    }

    // Create the category using the new Category model
    const category = await prisma.category.create({
      data: {
        name: name,
        description: `Category for ${name}`,
        isActive: true,
      },
    });

    this.logger.log(`Category created successfully: ${category.id}`);
    return category;
  }

  async updateCategory(
    tenantClient: PrismaClient,
    oldName: string,
    newName: string,
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Updating category from ${oldName} to ${newName}`);

    // Find the category by name
    const category = await prisma.category.findFirst({
      where: {
        name: {
          equals: oldName,
          mode: "insensitive",
        },
      },
    });

    if (!category) {
      this.logger.warn(`Category not found: ${oldName}`);
      throw new NotFoundException("Category not found");
    }

    // Check if new category name already exists
    const newCategoryExists = await prisma.category.findFirst({
      where: {
        name: {
          equals: newName,
          mode: "insensitive",
        },
        id: { not: category.id },
      },
    });

    if (newCategoryExists) {
      this.logger.warn(`New category name already exists: ${newName}`);
      throw new ConflictException("A category with this name already exists");
    }

    // Update the category
    const updatedCategory = await prisma.category.update({
      where: { id: category.id },
      data: { name: newName },
    });

    this.logger.log(
      `Category updated successfully from ${oldName} to ${newName}`,
    );
    return updatedCategory;
  }

  async deleteCategory(tenantClient: PrismaClient, name: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Deleting category: ${name}`);

    // Find the category by name
    const category = await prisma.category.findFirst({
      where: {
        name: {
          equals: name,
          mode: "insensitive",
        },
      },
    });

    if (!category) {
      this.logger.warn(`Category not found: ${name}`);
      throw new NotFoundException("Category not found");
    }

    // Check if category has products
    const productCount = await prisma.product.count({
      where: { categoryId: category.id },
    });

    if (productCount > 0) {
      this.logger.warn(
        `Cannot delete category with products: ${name} (${productCount} products)`,
      );
      throw new BadRequestException(
        `Cannot delete category. It has ${productCount} product(s) associated with it.`,
      );
    }

    // Delete the category
    await prisma.category.delete({
      where: { id: category.id },
    });

    this.logger.log(`Category deleted successfully: ${name}`);
    return { message: "Category deleted successfully", category: name };
  }

  async getUOMs(tenantClient: PrismaClient) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log("Fetching units of measure");

    const uoms = await prisma.uOM.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    const uomsWithCount = uoms.map((uom) => ({
      id: uom.id,
      name: uom.name,
      symbol: uom.symbol,
      description: uom.description,
      isActive: uom.isActive,
      createdAt: uom.createdAt,
      updatedAt: uom.updatedAt,
      productCount: uom._count.products,
    }));

    this.logger.log(`Found ${uomsWithCount.length} UOMs`);
    return uomsWithCount;
  }

  async findByBarcode(tenantClient: PrismaClient, barcode: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Finding product by barcode: ${barcode}`);

    const product = await prisma.product.findUnique({
      where: { barcode },
    });

    if (!product) {
      this.logger.warn(`Product with barcode ${barcode} not found`);
      throw new NotFoundException("Product not found");
    }

    this.logger.log(`Product found by barcode: ${product.name}`);
    return product;
  }

  async bulkCreate(tenantClient: PrismaClient, products: CreateProductDto[]) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Bulk creating ${products.length} products`);

    // Validate all SKUs are unique
    const skus = products.map((p) => p.sku);
    const uniqueSkus = new Set(skus);
    if (skus.length !== uniqueSkus.size) {
      throw new ConflictException("Duplicate SKUs found in bulk create");
    }

    // Check for existing SKUs
    const existingProducts = await prisma.product.findMany({
      where: { sku: { in: skus } },
      select: { sku: true },
    });

    if (existingProducts.length > 0) {
      const existingSkus = existingProducts.map((p) => p.sku);
      throw new ConflictException(
        `Products with SKUs already exist: ${existingSkus.join(", ")}`,
      );
    }

    const createdProducts = await prisma.product.createMany({
      data: products,
    });

    this.logger.log(`Bulk created ${createdProducts.count} products`);
    return {
      count: createdProducts.count,
      message: "Products created successfully",
    };
  }

  async bulkUpdate(
    tenantClient: PrismaClient,
    updates: { id: string; data: UpdateProductDto }[],
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Bulk updating ${updates.length} products`);

    const results = [];

    for (const update of updates) {
      try {
        const updatedProduct = await this.update(
          tenantClient,
          update.id,
          update.data,
        );
        results.push({ id: update.id, success: true, data: updatedProduct });
      } catch (error) {
        results.push({ id: update.id, success: false, error: error.message });
      }
    }

    const successCount = results.filter((r) => r.success).length;
    this.logger.log(
      `Bulk update completed: ${successCount}/${updates.length} successful`,
    );

    return { results, successCount, totalCount: updates.length };
  }

  async bulkDelete(tenantClient: PrismaClient, ids: string[], userId?: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Bulk soft deleting ${ids.length} products`);

    // Check if products exist and are not already deleted
    const products = await prisma.product.findMany({
      where: {
        id: { in: ids },
        deletedAt: null, // Only get non-deleted products
      },
      select: {
        id: true,
        name: true,
        sku: true,
        categoryId: true,
        uomId: true,
        supplierId: true,
        costPrice: true,
        sellingPrice: true,
        reorderLevel: true,
        minStock: true,
        maxStock: true,
      },
    });

    if (products.length === 0) {
      throw new NotFoundException("No valid products found to delete");
    }

    // Check for products with stock balances with non-zero quantities
    const productsWithStock = await prisma.stockBalance.findMany({
      where: {
        productId: { in: products.map((p) => p.id) },
        quantity: { gt: 0 }, // Only check for non-zero quantities
      },
      select: { productId: true },
    });

    if (productsWithStock.length > 0) {
      const productIds = [
        ...new Set(productsWithStock.map((s) => s.productId)),
      ];
      throw new ConflictException(
        `Cannot delete products with existing stock: ${productIds.join(", ")}`,
      );
    }

    // Soft delete by setting deletedAt and isActive to false
    const deletedProducts = await prisma.product.updateMany({
      where: {
        id: { in: products.map((p) => p.id) },
        deletedAt: null, // Only update non-deleted products
      },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    });

    // Log audit trail for each deleted product
    if (userId) {
      for (const product of products) {
        try {
          await this.auditService.log(
            tenantClient,
            userId,
            "USER",
            "Product",
            product.id,
            "DELETE",
            {
              name: product.name,
              sku: product.sku,
              categoryId: product.categoryId,
              uomId: product.uomId,
              supplierId: product.supplierId,
              costPrice: product.costPrice,
              sellingPrice: product.sellingPrice,
              reorderLevel: product.reorderLevel,
              minStock: product.minStock,
              maxStock: product.maxStock,
            },
            null,
          );
        } catch (auditError) {
          this.logger.warn(
            `Failed to log audit trail for bulk product deletion ${product.id}: ${auditError.message}`,
          );
        }
      }
    }

    this.logger.log(`Bulk soft deleted ${deletedProducts.count} products`);
    return {
      count: deletedProducts.count,
      message: "Products deleted successfully",
    };
  }

  async toggleActive(tenantClient: PrismaClient, id: string) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log(`Toggling active status for product: ${id}`);

    const product = await this.findOne(prisma, id);

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: { isActive: !product.isActive },
    });

    this.logger.log(
      `Product ${id} is now ${updatedProduct.isActive ? "active" : "inactive"}`,
    );
    return updatedProduct;
  }

  async getProductPerformance(
    tenantClient: PrismaClient,
    filters?: { category?: string; supplierId?: string },
  ) {
    const prisma = this.getPrisma(tenantClient);
    this.logger.log("Fetching product performance metrics");

    const where: any = {};
    if (filters?.category) {
      // If category is provided as a string (name), find the category ID
      if (
        typeof filters.category === "string" &&
        !filters.category.includes("-")
      ) {
        const categoryRecord = await prisma.category.findFirst({
          where: {
            name: {
              equals: filters.category,
              mode: "insensitive",
            },
          },
          select: { id: true },
        });
        if (categoryRecord) {
          where.categoryId = categoryRecord.id;
        } else {
          // If category not found, return empty results
          where.categoryId = "non-existent-id";
        }
      } else {
        // If category is provided as ID
        where.categoryId = filters.category;
      }
    }
    if (filters?.supplierId) where.supplierId = filters.supplierId;

    const [
      totalProducts,
      activeProducts,
      lowStockProducts,
      outOfStockProducts,
      categoryStats,
      supplierStats,
    ] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.count({ where: { ...where, isActive: true } }),
      prisma.product.count({
        where: {
          ...where,
          isActive: true,
          reorderLevel: { gt: 0 },
        },
      }),
      prisma.product.count({
        where: {
          ...where,
          isActive: true,
          reorderLevel: { lte: 0 },
        },
      }),
      prisma.product.groupBy({
        by: ["categoryId"],
        where: { ...where, categoryId: { not: null } },
        _count: { categoryId: true },
      }),
      prisma.product.groupBy({
        by: ["supplierId"],
        where: { ...where, supplierId: { not: null } },
        _count: { supplierId: true },
      }),
    ]);

    const performance = {
      totalProducts,
      activeProducts,
      inactiveProducts: totalProducts - activeProducts,
      lowStockProducts,
      outOfStockProducts,
      categoryDistribution: categoryStats.map((stat) => ({
        categoryId: stat.categoryId,
        count: stat._count.categoryId,
      })),
      supplierDistribution: supplierStats.map((stat) => ({
        supplierId: stat.supplierId,
        count: stat._count.supplierId,
      })),
    };

    this.logger.log(`Product performance metrics calculated`);
    return performance;
  }
}
