import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { MasterPrismaService } from "../../master-prisma/master-prisma.service";
import { EncryptionService } from "../../prisma/encryption.service";
import { TenantProvisioningService } from "./tenant-provisioning.service";
import { TenantMigrationService } from "./tenant-migration.service";
import { CreateTenantDto } from "./dto/create-tenant.dto";
import { UpdateTenantDto } from "./dto/update-tenant.dto";
import { TenantFiltersDto } from "./dto/tenant-filters.dto";
import { SubscriptionType } from "../../../prisma/generated/master-client";
import { Prisma, PrismaClient } from "@prisma/client";
import { MultiTenantPrismaService } from "../../prisma/multi-tenant-prisma.service";
import { ShortIdService } from "../../common/services/short-id.service";
import { PasswordEncryptionService } from "../../common/services/password-encryption.service";
import { TenantResolverService } from "../../common/services/tenant-resolver.service";
import { CloudinaryService } from "../../common/services/cloudinary.service";
import { UpdateBrandingDto } from "../../auth/dto/update-branding.dto";
import * as bcrypt from "bcrypt";
import { SuperAdminAuditService } from "../audit/super-admin-audit.service";

@Injectable()
export class TenantsService {
  private readonly logger = new Logger(TenantsService.name);

  constructor(
    private masterPrisma: MasterPrismaService,
    private encryptionService: EncryptionService,
    private tenantProvisioningService: TenantProvisioningService,
    private tenantMigrationService: TenantMigrationService,
    private multiTenantPrisma: MultiTenantPrismaService,
    private shortIdService: ShortIdService,
    private passwordEncryptionService: PasswordEncryptionService,
    private tenantResolver: TenantResolverService,
    private cloudinaryService: CloudinaryService,
    private superAdminAuditService: SuperAdminAuditService,
  ) { }

  private sanitizeTenant<T extends Record<string, any>>(tenant: T): Omit<T, "databaseUrl"> {
    const { databaseUrl, ...safeTenant } = tenant;
    return safeTenant as Omit<T, "databaseUrl">;
  }

  private async ensurePasswordChangedAtColumn(tenantClient: PrismaClient) {
    await tenantClient.$executeRawUnsafe(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'users'
            AND column_name = 'password_changed_at'
        ) THEN
          ALTER TABLE "users" ADD COLUMN "password_changed_at" TIMESTAMP(3);
        END IF;
      END;
      $$;
    `);
  }

  async create(createTenantDto: CreateTenantDto) {
    this.logger.log(`Creating tenant: ${createTenantDto.name}`);

    // Check if email already exists
    const existingByEmail = await this.masterPrisma.tenant.findUnique({
      where: { email: createTenantDto.email },
    });

    if (existingByEmail) {
      throw new ConflictException("Tenant with this email already exists");
    }

    // Check if subdomain already exists (if provided and not empty)
    const subdomainToCheck =
      createTenantDto.subdomain && createTenantDto.subdomain.trim() !== ""
        ? createTenantDto.subdomain.trim()
        : null;

    if (subdomainToCheck) {
      const existingBySubdomain = await this.masterPrisma.tenant.findUnique({
        where: { subdomain: subdomainToCheck },
      });

      if (existingBySubdomain) {
        throw new ConflictException(
          "Tenant with this subdomain already exists",
        );
      }
    }

    // Provision tenant database (migrations, seeding, admin user)
    this.logger.log("Provisioning tenant database...");
    let encryptedDatabaseUrl: string;
    let databaseName: string;

    try {
      const provisioningResult =
        await this.tenantProvisioningService.provisionTenant(
          createTenantDto.databaseUrl,
          createTenantDto.name,
          createTenantDto.adminEmail,
          createTenantDto.adminPassword,
          createTenantDto.requestId,
        );
      encryptedDatabaseUrl = provisioningResult.encryptedUrl;
      databaseName = provisioningResult.databaseName;
      this.logger.log("✅ Tenant database provisioned successfully");
    } catch (error: any) {
      this.logger.error(`❌ Provisioning failed: ${error.message}`);
      throw new BadRequestException(
        `Failed to provision tenant database: ${error.message}`,
      );
    }

    // Convert empty subdomain string to null (to avoid unique constraint violation)
    const subdomain =
      createTenantDto.subdomain && createTenantDto.subdomain.trim() !== ""
        ? createTenantDto.subdomain.trim()
        : null;

    const MAX_SHORT_ID_ATTEMPTS = 5;

    for (let attempt = 0; attempt < MAX_SHORT_ID_ATTEMPTS; attempt += 1) {
      const shortTenantId = await this.shortIdService.generateUnique(
        async (candidate) => {
          const count = await this.masterPrisma.tenant.count({
            where: { shortTenantId: candidate },
          });
          return count > 0;
        },
      );

      try {
        const tenant = await this.masterPrisma.tenant.create({
          data: {
            name: createTenantDto.name,
            email: createTenantDto.email,
            phone: createTenantDto.phone || null,
            address: createTenantDto.address || null,
            subdomain:
              subdomain ||
              createTenantDto.name.toLowerCase().replace(/\s+/g, "-"),
            shortTenantId: shortTenantId,
            databaseName: databaseName!,
            databaseUrl: encryptedDatabaseUrl,
            brandingName: createTenantDto.name,
            brandingLogoUrl: "/images/logo.png",
            subscriptionType: createTenantDto.subscriptionType,
            subscriptionStartDate: new Date(
              createTenantDto.subscriptionStartDate,
            ),
            subscriptionEndDate: createTenantDto.subscriptionEndDate
              ? new Date(createTenantDto.subscriptionEndDate)
              : null,
            isActive: true,
            isSuspended: false,
          },
        });

        this.logger.log(
          `✅ Tenant created successfully: ${tenant.id} (${tenant.shortTenantId}) - ${tenant.name}`,
        );
        await this.superAdminAuditService.logAction({
          action: "TENANT_CREATE",
          targetType: "TENANT",
          targetId: tenant.id,
          metadata: {
            name: tenant.name,
            shortTenantId: tenant.shortTenantId,
            databaseName,
            requestId: createTenantDto.requestId,
          },
        });

        // Store encrypted admin password for super admin access
        if (createTenantDto.adminEmail && createTenantDto.adminPassword) {
          const encryptedPassword = this.passwordEncryptionService.encrypt(
            createTenantDto.adminPassword,
          );

          await this.masterPrisma.tenantUserPassword.upsert({
            where: {
              tenantId_userEmail: {
                tenantId: tenant.id,
                userEmail: createTenantDto.adminEmail,
              },
            },
            create: {
              tenantId: tenant.id,
              userEmail: createTenantDto.adminEmail,
              encryptedPassword,
              lastUpdatedBy: "SUPER_ADMIN",
            },
            update: {
              encryptedPassword,
              lastUpdatedBy: "SUPER_ADMIN",
              lastUpdatedAt: new Date(),
            },
          });
        }

        return this.sanitizeTenant(tenant);
      } catch (error: any) {
        if (
          this.isShortTenantIdConflict(error) &&
          attempt < MAX_SHORT_ID_ATTEMPTS - 1
        ) {
          this.logger.warn(
            `Collision detected for shortTenantId=${shortTenantId}, retrying... (attempt ${attempt + 1
            })`,
          );
          continue;
        }

        this.logger.error(
          `❌ Failed to create tenant record: ${error.message}`,
        );
        // Note: Database is already provisioned, but tenant record creation failed
        // In production, you might want to rollback provisioning or handle this differently
        throw new BadRequestException(
          `Failed to create tenant record: ${error.message}`,
        );
      }
    }

    throw new BadRequestException(
      "Failed to generate a unique short tenant ID. Please try again.",
    );
  }

  async getTenantUserPassword(tenantIdentifier: string, userEmail: string) {
    const tenantId = await this.resolveTenantIdentifier(tenantIdentifier);

    const passwordRecord =
      await this.masterPrisma.tenantUserPassword.findUnique({
        where: {
          tenantId_userEmail: {
            tenantId,
            userEmail,
          },
        },
      });

    if (!passwordRecord) {
      throw new NotFoundException("Password record not found for this user");
    }

    return {
      password: this.passwordEncryptionService.decrypt(
        passwordRecord.encryptedPassword,
      ),
      lastUpdatedBy: passwordRecord.lastUpdatedBy,
      lastUpdatedAt: passwordRecord.lastUpdatedAt,
    };
  }

  async updateTenantUserPassword(
    tenantIdentifier: string,
    userEmail: string,
    newPassword: string,
    updatedBy: "SUPER_ADMIN" | "TENANT" = "SUPER_ADMIN",
  ) {
    const tenantId = await this.resolveTenantIdentifier(tenantIdentifier);

    const tenantClient = await this.multiTenantPrisma.getTenantClient(tenantId);
    await this.ensurePasswordChangedAtColumn(tenantClient);

    const user = await tenantClient.user.findUnique({
      where: { email: userEmail },
    });

    if (!user) {
      throw new NotFoundException("User not found in tenant database");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await tenantClient.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordChangedAt: new Date(),
      },
    });

    const encryptedPassword =
      this.passwordEncryptionService.encrypt(newPassword);

    await this.masterPrisma.tenantUserPassword.upsert({
      where: {
        tenantId_userEmail: {
          tenantId,
          userEmail,
        },
      },
      create: {
        tenantId,
        userEmail,
        encryptedPassword,
        lastUpdatedBy: updatedBy,
      },
      update: {
        encryptedPassword,
        lastUpdatedBy: updatedBy,
        lastUpdatedAt: new Date(),
      },
    });
  }

  private isShortTenantIdConflict(error: unknown): boolean {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
      return false;
    }

    if (error.code !== "P2002") {
      return false;
    }

    const target = error.meta?.target;

    if (Array.isArray(target)) {
      return target.some((value) =>
        typeof value === "string"
          ? value.includes("shortTenantId") || value.includes("short_tenant_id")
          : false,
      );
    }

    if (typeof target === "string") {
      return (
        target.includes("shortTenantId") || target.includes("short_tenant_id")
      );
    }

    return false;
  }

  private async resolveTenantIdentifier(identifier: string): Promise<string> {
    const tenantId = await this.tenantResolver.resolveToId(identifier);

    if (!tenantId) {
      throw new NotFoundException("Tenant not found");
    }

    return tenantId;
  }

  async findAll(params: { page?: number; limit?: number } & TenantFiltersDto) {
    try {
      const { page, limit, search, isActive, isSuspended, subscriptionType } =
        params;

      const shouldPaginate = page !== undefined || limit !== undefined;
      const finalPage = shouldPaginate ? (page ?? 1) : undefined;
      const finalLimit = shouldPaginate ? (limit ?? 100) : undefined;
      const skip =
        finalLimit !== undefined && finalPage !== undefined
          ? (finalPage - 1) * finalLimit
          : undefined;

      const where: any = { deletedAt: null };

      if (search) {
        where.OR = [
          { name: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
        ];
      }

      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      if (isSuspended !== undefined) {
        where.isSuspended = isSuspended;
      }

      if (subscriptionType) {
        where.subscriptionType = subscriptionType;
      }

      this.logger.debug(
        `Finding tenants with params: ${JSON.stringify({ page: finalPage, limit: finalLimit, where })}`,
      );

      const [tenants, total] = await Promise.all([
        this.masterPrisma.tenant.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: skip ?? undefined,
          take: finalLimit ?? undefined,
          include: {
            subscriptions: {
              orderBy: { createdAt: "desc" },
              take: 1,
            },
            _count: {
              select: {
                subscriptions: true,
                tenantMigrations: true,
              },
            },
          },
        }),
        this.masterPrisma.tenant.count({ where }),
      ]);

      this.logger.log(`Found ${tenants.length} tenants (total: ${total})`);

      return {
        data: tenants.map((tenant) => this.sanitizeTenant(tenant as any)),
        meta: {
          page: finalPage,
          limit: finalLimit,
          total,
          totalPages: finalLimit ? Math.ceil(total / finalLimit) : 1,
        },
      };
    } catch (error: any) {
      this.logger.error(`Error in findAll: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findDeleted(params: { page?: number; limit?: number }) {
    const { page, limit } = params || {};
    const shouldPaginate = page !== undefined || limit !== undefined;
    const finalPage = shouldPaginate ? (page ?? 1) : undefined;
    const finalLimit = shouldPaginate ? (limit ?? 100) : undefined;
    const skip =
      finalLimit !== undefined && finalPage !== undefined
        ? (finalPage - 1) * finalLimit
        : undefined;

    const where = { deletedAt: { not: null } as any };

    const [tenants, total] = await Promise.all([
      this.masterPrisma.tenant.findMany({
        where,
        orderBy: { deletedAt: "desc" },
        skip: skip ?? undefined,
        take: finalLimit ?? undefined,
      }),
      this.masterPrisma.tenant.count({ where }),
    ]);

    return {
      data: tenants.map((tenant) => this.sanitizeTenant(tenant as any)),
      meta: {
        page: finalPage,
        limit: finalLimit,
        total,
        totalPages: finalLimit ? Math.ceil(total / finalLimit) : 1,
      },
    };
  }

  async findOne(id: string) {
    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id },
      include: {
        subscriptions: {
          orderBy: { createdAt: "desc" },
          include: {
            payments: {
              orderBy: { paymentDate: "desc" },
            },
          },
        },
        tenantMigrations: {
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        _count: {
          select: {
            subscriptions: true,
            tenantMigrations: true,
          },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException("Tenant not found");
    }

    let adminEmail: string | null = null;
    try {
      const tenantClient = await this.multiTenantPrisma.getTenantClient(
        tenant.id,
      );
      const adminUser = await tenantClient.user.findFirst({
        where: { role: "ADMIN" },
        orderBy: { createdAt: "asc" },
        select: { email: true },
      });
      adminEmail = adminUser?.email ?? null;
    } catch (e) {
      // ignore lookup errors; still return tenant
      adminEmail = null;
    }

    return {
      ...this.sanitizeTenant(tenant as any),
      adminEmail,
    };
  }

  async update(id: string, updateTenantDto: UpdateTenantDto) {
    await this.findOne(id); // Verify tenant exists

    // Check for email conflicts
    if (updateTenantDto.email) {
      const existing = await this.masterPrisma.tenant.findFirst({
        where: {
          email: updateTenantDto.email,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException("Tenant with this email already exists");
      }
    }

    // Check for subdomain conflicts (only if subdomain is provided and not empty)
    const subdomainToCheck =
      updateTenantDto.subdomain && updateTenantDto.subdomain.trim() !== ""
        ? updateTenantDto.subdomain.trim()
        : null;

    if (subdomainToCheck) {
      const existing = await this.masterPrisma.tenant.findFirst({
        where: {
          subdomain: subdomainToCheck,
          id: { not: id },
        },
      });

      if (existing) {
        throw new ConflictException(
          "Tenant with this subdomain already exists",
        );
      }
    }

    const updateData: any = {};

    if (updateTenantDto.name !== undefined)
      updateData.name = updateTenantDto.name;
    if (updateTenantDto.email !== undefined)
      updateData.email = updateTenantDto.email;
    if (updateTenantDto.phone !== undefined)
      updateData.phone = updateTenantDto.phone;
    if (updateTenantDto.address !== undefined)
      updateData.address = updateTenantDto.address;
    if (updateTenantDto.subdomain !== undefined) {
      // Convert empty subdomain string to null (to avoid unique constraint violation)
      updateData.subdomain =
        updateTenantDto.subdomain && updateTenantDto.subdomain.trim() !== ""
          ? updateTenantDto.subdomain.trim()
          : null;
    }
    if (updateTenantDto.isActive !== undefined)
      updateData.isActive = updateTenantDto.isActive;
    if (updateTenantDto.isSuspended !== undefined)
      updateData.isSuspended = updateTenantDto.isSuspended;
    if (updateTenantDto.suspensionReason !== undefined)
      updateData.suspensionReason = updateTenantDto.suspensionReason;
    if (updateTenantDto.subscriptionType !== undefined)
      updateData.subscriptionType = updateTenantDto.subscriptionType;
    if (updateTenantDto.subscriptionStartDate !== undefined) {
      updateData.subscriptionStartDate = new Date(
        updateTenantDto.subscriptionStartDate,
      );
    }
    if (updateTenantDto.subscriptionEndDate !== undefined) {
      updateData.subscriptionEndDate = updateTenantDto.subscriptionEndDate
        ? new Date(updateTenantDto.subscriptionEndDate)
        : null;
    }
    if (updateTenantDto.brandingName !== undefined) {
      updateData.brandingName = updateTenantDto.brandingName;
    }

    // If databaseUrl is provided, validate, test, and encrypt
    let updatedDatabaseUrlEncrypted: string | null = null;
    if (
      updateTenantDto.databaseUrl &&
      updateTenantDto.databaseUrl.trim() !== ""
    ) {
      const validation =
        await this.tenantProvisioningService.validateAndTestConnection(
          updateTenantDto.databaseUrl,
        );
      if (!validation.valid) {
        throw new BadRequestException(
          validation.message || "Invalid database connection string",
        );
      }

      // Extract database name
      const dbUrlMatch = updateTenantDto.databaseUrl.match(
        /\/\/(?:[^:]+:[^@]+@)?[^\/]+\/([^?]+)/,
      );
      const databaseName = dbUrlMatch ? dbUrlMatch[1] : undefined;
      if (databaseName) updateData.databaseName = databaseName;

      updatedDatabaseUrlEncrypted = this.encryptionService.encrypt(
        updateTenantDto.databaseUrl,
      );
      updateData.databaseUrl = updatedDatabaseUrlEncrypted;
    }

    const updatedTenant = await this.masterPrisma.tenant.update({
      where: { id },
      data: updateData,
      include: {
        subscriptions: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });
    await this.superAdminAuditService.logAction({
      action: "TENANT_UPDATE",
      targetType: "TENANT",
      targetId: id,
      metadata: { fields: Object.keys(updateData) },
    });

    // If DB connection changed, disconnect cached tenant client
    if (updatedDatabaseUrlEncrypted) {
      await this.multiTenantPrisma.disconnectTenant(id).catch(() => { });
    }

    // If adminEmail/password provided, connect to the tenant DB and update admin user
    if (updateTenantDto.adminEmail || updateTenantDto.adminPassword) {
      // Determine connection string: use newly provided one if any; otherwise decrypt current
      let dbUrlToUse: string;
      if (
        updateTenantDto.databaseUrl &&
        updateTenantDto.databaseUrl.trim() !== ""
      ) {
        dbUrlToUse = updateTenantDto.databaseUrl;
      } else {
        try {
          dbUrlToUse = this.encryptionService.decrypt(
            updatedTenant.databaseUrl as any,
          );
        } catch {
          dbUrlToUse = (updatedTenant as any).databaseUrl;
        }
      }

      const tenantClient = new PrismaClient({
        datasources: { db: { url: dbUrlToUse } },
      } as any);

      try {
        await tenantClient.$connect();
        const userData: any = {};
        if (updateTenantDto.adminEmail)
          userData.email = updateTenantDto.adminEmail;
        if (updateTenantDto.adminPassword) {
          userData.password = await bcrypt.hash(
            updateTenantDto.adminPassword,
            10,
          );
        }

        if (Object.keys(userData).length > 0) {
          const result = await tenantClient.user.updateMany({
            where: { role: "ADMIN" },
            data: userData,
          });

          // If nothing updated and both provided, create an admin user
          if (
            result.count === 0 &&
            updateTenantDto.adminEmail &&
            updateTenantDto.adminPassword
          ) {
            await tenantClient.user.create({
              data: {
                name: "Admin User",
                email: updateTenantDto.adminEmail,
                password: userData.password,
                role: "ADMIN",
              },
            });
          }
        }
      } finally {
        await tenantClient.$disconnect().catch(() => { });
      }
    }

    return this.sanitizeTenant(updatedTenant as any);
  }

  async remove(id: string) {
    await this.findOne(id); // Verify tenant exists

    // Soft delete
    const deleted = await this.masterPrisma.tenant.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
    await this.superAdminAuditService.logAction({
      action: "TENANT_SOFT_DELETE",
      targetType: "TENANT",
      targetId: id,
    });
    return this.sanitizeTenant(deleted as any);
  }

  async restoreTenant(id: string) {
    // Ensure exists (even if deleted)
    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!tenant) {
      throw new NotFoundException("Tenant not found");
    }

    return this.masterPrisma.tenant.update({
      where: { id },
      data: { deletedAt: null, isActive: true },
    });
  }

  async suspend(id: string, reason?: string, actorEmail?: string) {
    const tenant = await this.findOne(id);
    const updated = await this.masterPrisma.tenant.update({
      where: { id },
      data: {
        isSuspended: true,
        suspensionReason: reason || "Suspended by super admin",
      },
    });
    await this.multiTenantPrisma.refreshTenantStatus(id);
    await this.superAdminAuditService.logAction({
      action: "TENANT_SUSPEND",
      actorEmail,
      targetType: "TENANT",
      targetId: id,
      metadata: { reason: reason || "Suspended by super admin" },
    });
    return this.sanitizeTenant(updated as any);
  }

  async activate(id: string, actorEmail?: string) {
    await this.findOne(id);
    const updated = await this.masterPrisma.tenant.update({
      where: { id },
      data: {
        isActive: true,
        isSuspended: false,
        suspensionReason: null,
      },
    });
    await this.multiTenantPrisma.refreshTenantStatus(id);
    await this.superAdminAuditService.logAction({
      action: "TENANT_ACTIVATE",
      actorEmail,
      targetType: "TENANT",
      targetId: id,
    });
    return this.sanitizeTenant(updated as any);
  }

  /**
   * Hard delete a tenant:
   * - Attempts to wipe the tenant database by dropping and recreating the public schema
   * - If database is unreachable, logs a warning but continues with deletion
   * - Removes the tenant record from the master database (cascades to subscriptions/payments/migrations)
   */
  async permanentDelete(id: string) {
    // Get tenant and its connection string
    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id },
      select: { id: true, databaseUrl: true },
    });

    if (!tenant) {
      throw new NotFoundException("Tenant not found");
    }

    // Decrypt or fallback to plaintext
    let databaseUrl: string;
    try {
      databaseUrl = this.encryptionService.decrypt(tenant.databaseUrl);
    } catch {
      databaseUrl = tenant.databaseUrl;
    }

    // Attempt to connect to tenant DB and wipe all data by dropping and recreating schema
    // If this fails (e.g., database server is down), we'll still proceed with master DB deletion
    const tenantClient = new PrismaClient({
      datasources: { db: { url: databaseUrl } },
    } as any);

    let databaseWiped = false;
    try {
      await tenantClient.$connect();
      // Drop and recreate schema to ensure a full wipe
      await tenantClient.$executeRawUnsafe(
        "DROP SCHEMA IF EXISTS public CASCADE",
      );
      await tenantClient.$executeRawUnsafe("CREATE SCHEMA public");
      databaseWiped = true;
      this.logger.log(`✅ Successfully wiped tenant database for ${id}`);
    } catch (error: any) {
      // Log warning but don't throw - we'll still delete from master DB
      this.logger.warn(
        `⚠️ Could not wipe tenant database for ${id}: ${error.message}. Proceeding with master database deletion anyway.`,
      );
    } finally {
      await tenantClient.$disconnect().catch(() => { });
    }

    // Delete tenant from master DB (cascades will remove related rows)
    // This happens regardless of whether database wipe succeeded
    await this.masterPrisma.tenant.delete({
      where: { id },
    });

    this.logger.log(
      `✅ Tenant ${id} permanently deleted from master database${databaseWiped ? " and database wiped" : " (database wipe skipped due to connection failure)"}`,
    );

    return {
      success: true,
      databaseWiped,
      message: databaseWiped
        ? "Tenant permanently deleted and database wiped"
        : "Tenant permanently deleted from master database (database wipe skipped - database may be unreachable)",
    };
  }

  private formatBranding(tenant: {
    name: string;
    brandingName: string | null;
    brandingLogoUrl: string | null;
    brandingLogoId: string | null;
    brandingUpdatedAt: Date | null;
  }) {
    return {
      name: tenant.brandingName || tenant.name,
      logoUrl: tenant.brandingLogoUrl || "/images/logo.png",
      logoId: tenant.brandingLogoId,
      updatedAt: tenant.brandingUpdatedAt,
    };
  }

  async getTenantBranding(tenantIdentifier: string) {
    const tenantId = await this.resolveTenantIdentifier(tenantIdentifier);

    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        name: true,
        brandingName: true,
        brandingLogoUrl: true,
        brandingLogoId: true,
        brandingUpdatedAt: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException("Tenant not found");
    }

    return this.formatBranding(tenant);
  }

  async updateTenantBranding(
    tenantIdentifier: string,
    dto: UpdateBrandingDto,
    file?: Express.Multer.File,
  ) {
    const tenantId = await this.resolveTenantIdentifier(tenantIdentifier);

    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        name: true,
        brandingName: true,
        brandingLogoUrl: true,
        brandingLogoId: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException("Tenant not found");
    }

    let brandingLogoUrl = tenant.brandingLogoUrl;
    let brandingLogoId = tenant.brandingLogoId;

    if (dto.deleteLogo) {
      // Delete the existing logo if requested
      if (tenant.brandingLogoId) {
        await this.cloudinaryService.deleteLogo(tenant.brandingLogoId);
      }
      brandingLogoUrl = null;
      brandingLogoId = null;
    } else if (file) {
      const uploaded = await this.cloudinaryService.uploadLogo(file, tenantId);
      await this.cloudinaryService.deleteLogo(brandingLogoId);
      brandingLogoUrl = uploaded.url;
      brandingLogoId = uploaded.publicId;
    }

    const brandingName =
      dto.brandingName !== undefined ? dto.brandingName : tenant.brandingName;

    const updatedTenant = await this.masterPrisma.tenant.update({
      where: { id: tenantId },
      data: {
        brandingName: brandingName ?? tenant.name,
        brandingLogoUrl,
        brandingLogoId,
        brandingUpdatedAt: new Date(),
      },
      select: {
        name: true,
        brandingName: true,
        brandingLogoUrl: true,
        brandingLogoId: true,
        brandingUpdatedAt: true,
      },
    });

    return this.formatBranding(updatedTenant);
  }

  /**
   * Update tenant database schema to latest version
   * Runs pending migrations on the tenant database
   * @param tenantIdentifier - Tenant ID or short code
   * @returns Promise with update result
   */
  async updateTenantSchema(tenantIdentifier: string): Promise<{
    success: boolean;
    message: string;
    migrationsApplied?: number;
    tenantName?: string;
  }> {
    this.logger.log(`Updating schema for tenant: ${tenantIdentifier}`);

    const tenantId = await this.resolveTenantIdentifier(tenantIdentifier);

    // Get tenant information
    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        name: true,
        databaseUrl: true,
        isActive: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException("Tenant not found");
    }

    if (!tenant.isActive) {
      throw new BadRequestException(
        "Cannot update schema for inactive tenant. Please activate the tenant first.",
      );
    }

    // Decrypt database URL
    let connectionString: string;
    try {
      connectionString = this.encryptionService.decrypt(tenant.databaseUrl);
    } catch (error: any) {
      this.logger.error(`Failed to decrypt database URL: ${error.message}`);
      throw new BadRequestException(
        "Failed to decrypt tenant database connection string",
      );
    }

    // Update schema using migration service
    const result =
      await this.tenantMigrationService.updateTenantSchema(connectionString);

    if (result.success) {
      this.logger.log(
        `✅ Schema updated successfully for tenant: ${tenant.name}`,
      );
    } else {
      this.logger.error(
        `❌ Schema update failed for tenant: ${tenant.name} - ${result.message}`,
      );
    }

    return {
      ...result,
      tenantName: tenant.name,
    };
  }

  /**
   * Update schemas for all active tenants
   * Useful for bulk updates when schema changes are made
   * @returns Promise with update results
   */
  async updateAllTenantsSchema(): Promise<{
    total: number;
    successful: number;
    failed: number;
    results: Array<{
      tenantId: string;
      tenantName: string;
      success: boolean;
      message: string;
    }>;
  }> {
    this.logger.log("Starting bulk schema update for all active tenants...");

    // Get all active tenants
    const tenants = await this.masterPrisma.tenant.findMany({
      where: {
        isActive: true,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        databaseUrl: true,
      },
    });

    this.logger.log(`Found ${tenants.length} active tenants to update`);

    const results: Array<{
      tenantId: string;
      tenantName: string;
      success: boolean;
      message: string;
    }> = [];

    let successful = 0;
    let failed = 0;

    // Update each tenant's schema
    for (const tenant of tenants) {
      try {
        // Decrypt database URL
        let connectionString: string;
        try {
          connectionString = this.encryptionService.decrypt(tenant.databaseUrl);
        } catch (error: any) {
          this.logger.error(
            `Failed to decrypt database URL for tenant ${tenant.name}: ${error.message}`,
          );
          results.push({
            tenantId: tenant.id,
            tenantName: tenant.name,
            success: false,
            message: `Failed to decrypt database connection string: ${error.message}`,
          });
          failed++;
          continue;
        }

        // Update schema
        const result =
          await this.tenantMigrationService.updateTenantSchema(
            connectionString,
          );

        if (result.success) {
          successful++;
          this.logger.log(`✅ Schema updated for tenant: ${tenant.name}`);
        } else {
          failed++;
          this.logger.error(
            `❌ Schema update failed for tenant: ${tenant.name} - ${result.message}`,
          );
        }

        results.push({
          tenantId: tenant.id,
          tenantName: tenant.name,
          success: result.success,
          message: result.message,
        });
      } catch (error: any) {
        failed++;
        this.logger.error(
          `❌ Error updating schema for tenant ${tenant.name}: ${error.message}`,
        );
        results.push({
          tenantId: tenant.id,
          tenantName: tenant.name,
          success: false,
          message: `Error: ${error.message}`,
        });
      }
    }

    this.logger.log(
      `Bulk schema update completed: ${successful} successful, ${failed} failed out of ${tenants.length} total`,
    );

    return {
      total: tenants.length,
      successful,
      failed,
      results,
    };
  }
}
