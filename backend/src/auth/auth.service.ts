import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  Logger,
  ForbiddenException,
  ConflictException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { UsersService } from "../users/users.service";
import { MultiTenantPrismaService } from "../prisma/multi-tenant-prisma.service";
import { MasterPrismaService } from "../master-prisma/master-prisma.service";
import * as bcrypt from "bcrypt";
import { TenantResolverService } from "../common/services/tenant-resolver.service";
import { ChangePasswordDto } from "./dto/change-password.dto";
import { PasswordEncryptionService } from "../common/services/password-encryption.service";
import { PrismaClient } from "@prisma/client";
import { Express } from "express";
import { CloudinaryService } from "../common/services/cloudinary.service";
import { UpdateBrandingDto } from "./dto/update-branding.dto";
import { AuditService } from "../audit/audit.service";

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private multiTenantPrisma: MultiTenantPrismaService,
    private masterPrisma: MasterPrismaService,
    private tenantResolver: TenantResolverService,
    private passwordEncryptionService: PasswordEncryptionService,
    private cloudinaryService: CloudinaryService,
    private auditService: AuditService, // ← NEW: Inject AuditService
  ) {}

  /**
   * Validate user credentials from tenant database
   * @param email - User email
   * @param password - User password
   * @param tenantId - Tenant ID (required for multi-tenant)
   * @returns User object without password hash, or null if invalid
   */
  async validateUser(
    email: string,
    password: string,
    tenantIdentifier?: string,
  ): Promise<any> {
    // If tenantId is provided, validate tenant and query tenant database
    if (tenantIdentifier) {
      const tenant = await this.resolveTenant(tenantIdentifier);

      if (!tenant) {
        this.logger.warn(`Tenant not found: ${tenantIdentifier}`);
        throw new NotFoundException("Tenant not found");
      }

      if (!tenant.isActive || tenant.isSuspended) {
        this.logger.warn(`Tenant is inactive or suspended: ${tenant.id}`);
        throw new UnauthorizedException(
          "Tenant account is inactive or suspended",
        );
      }

      // Get tenant database client
      const tenantClient = await this.multiTenantPrisma.getTenantClient(
        tenant.id,
      );

      // Query user from tenant database
      this.logger.log(`Searching for user ${email} in tenant ${tenant.id}`);
      const user = await tenantClient.user.findUnique({
        where: { email },
      });

      if (!user) {
        this.logger.warn(
          `User ${email} not found in tenant database ${tenant.id}`,
        );
        return null;
      }

      this.logger.log(
        `User found, comparing password for ${email}. Password len: ${password?.length}, Hash len: ${user.passwordHash?.length}`,
      );
      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

      if (isPasswordValid) {
        // Check if user is active (status might be null for existing users before migration)
        if (user.status && user.status !== "ACTIVE") {
          this.logger.warn(
            `Login attempt for inactive user: ${email} (status: ${user.status})`,
          );
          throw new UnauthorizedException(
            `User account is ${user.status.toLowerCase()}`,
          );
        }

        // Update last login time
        await tenantClient.user.update({
          where: { id: user.id },
          data: {
            lastLoginAt: new Date(),
            lastActivityAt: new Date(),
          },
        });

        const { passwordHash, ...result } = user;
        return {
          ...result,
          tenantId: tenant.id, // Include normalized tenantId in user object
        };
      }

      return null;
    }

    // Fallback: If no tenantId provided, try to find user in any tenant database
    // This is for backward compatibility during migration
    // In production, tenantId should always be required
    this.logger.warn(
      "Login attempted without tenantId - this should not happen in production",
    );
    throw new BadRequestException("Tenant ID is required for login");
  }

  /**
   * Login user and generate JWT token with tenantId
   * @param user - User object (must include tenantId)
   * @param ip - IP address of the client (optional)
   * @param userAgent - User agent of the client (optional)
   * @returns Access token and user information
   */
  async login(user: any, ip?: string, userAgent?: string) {
    if (!user.tenantId) {
      throw new BadRequestException("Tenant ID is required for login");
    }

    // Audit Log: Record successful login
    try {
      const tenantClient = await this.multiTenantPrisma.getTenantClient(
        user.tenantId,
      );
      await this.auditService.log(
        tenantClient,
        user.id,
        "USER",
        "Auth",
        user.id,
        "LOGIN",
        null, // Old value
        {
          email: user.email,
          ipAddress: ip || "unknown",
          userAgent: userAgent || "unknown",
        }, // New value
      );
    } catch (error) {
      this.logger.error(
        `Failed to audit login for user ${user.id}: ${error.message}`,
      );
      // Do not block login if audit fails, but log error
    }

    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
      tenantId: user.tenantId, // ← NEW: Include tenantId in JWT
      type: "TENANT", // ← NEW: Distinguish from SUPER_ADMIN
    };

    const branding = await this.getTenantBrandingInternal(user.tenantId);

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId, // ← NEW: Include tenantId in response
        branding,
      },
    };
  }

  /**
   * Register new user in tenant database
   * @param registerDto - Registration data (must include tenantId)
   * @returns Created user without password hash
   */
  async register(registerDto: any) {
    if (!registerDto.tenantId) {
      throw new BadRequestException("Tenant ID is required for registration");
    }

    // Validate tenant exists and is active
    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id: registerDto.tenantId },
      select: {
        id: true,
        isActive: true,
        isSuspended: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException("Tenant not found");
    }

    if (!tenant.isActive || tenant.isSuspended) {
      throw new UnauthorizedException(
        "Tenant account is inactive or suspended",
      );
    }

    // Get tenant database client
    const tenantClient = await this.multiTenantPrisma.getTenantClient(
      registerDto.tenantId,
    );

    // Check if user with this email already exists
    const existingUser = await tenantClient.user.findUnique({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException("A user with this email already exists");
    }

    // Create user in tenant database
    const hashedPassword = await bcrypt.hash(registerDto.password, 10);
    const { tenantId, password, ...userData } = registerDto;

    try {
      const user = await tenantClient.user.create({
        data: {
          ...userData,
          passwordHash: hashedPassword,
        },
      });

      const { passwordHash, ...result } = user;
      return result;
    } catch (error: any) {
      // Handle any other Prisma errors (e.g., unique constraint on other fields)
      if (error.code === "P2002") {
        const target = error.meta?.target as string[] | undefined;
        const field = target?.[0] || "field";
        throw new ConflictException(`A user with this ${field} already exists`);
      }
      // Re-throw other errors
      throw error;
    }
  }

  /**
   * Refresh JWT token (must include tenantId)
   * @param user - User object (must include tenantId)
   * @returns New access token
   */
  async refreshToken(user: any) {
    if (!user.tenantId) {
      throw new BadRequestException("Tenant ID is required for token refresh");
    }

    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
      tenantId: user.tenantId, // ← NEW: Include tenantId in JWT
      type: "TENANT", // ← NEW: Distinguish from SUPER_ADMIN
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async changePassword(
    authenticatedUser: any,
    changePasswordDto: ChangePasswordDto,
  ) {
    if (!authenticatedUser?.tenantId) {
      throw new ForbiddenException(
        "Password changes are only available for tenant users",
      );
    }

    const tenantClient = await this.multiTenantPrisma.getTenantClient(
      authenticatedUser.tenantId,
    );
    await this.ensurePasswordChangedAtColumn(tenantClient);

    let user = await tenantClient.user.findUnique({
      where: { id: authenticatedUser.id },
    });

    if (!user && authenticatedUser.email) {
      user = await tenantClient.user.findUnique({
        where: { email: authenticatedUser.email },
      });
    }

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const isCurrentValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.passwordHash,
    );

    if (!isCurrentValid) {
      throw new UnauthorizedException("Current password is incorrect");
    }

    const hashedPassword = await bcrypt.hash(changePasswordDto.newPassword, 10);

    await tenantClient.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashedPassword,
        passwordChangedAt: new Date(),
      },
    });

    const encryptedPassword = this.passwordEncryptionService.encrypt(
      changePasswordDto.newPassword,
    );

    await this.masterPrisma.tenantUserPassword.upsert({
      where: {
        tenantId_userEmail: {
          tenantId: authenticatedUser.tenantId,
          userEmail: user.email,
        },
      },
      create: {
        tenantId: authenticatedUser.tenantId,
        userEmail: user.email,
        encryptedPassword,
        lastUpdatedBy: "TENANT",
      },
      update: {
        encryptedPassword,
        lastUpdatedBy: "TENANT",
        lastUpdatedAt: new Date(),
      },
    });

    this.logger.log(
      `Tenant user ${user.email} changed password (tenant ${authenticatedUser.tenantId}).`,
    );
  }

  private formatBranding(tenant: {
    name: string;
    brandingName: string | null;
    brandingLogoUrl: string | null;
    brandingLogoId: string | null;
    brandingUpdatedAt: Date | null;
  }) {
    return {
      name: tenant.brandingName?.trim() || tenant.name || "Malind Tech",
      logoUrl: tenant.brandingLogoUrl || "/images/logo.png",
      logoId: tenant.brandingLogoId,
      updatedAt: tenant.brandingUpdatedAt,
    };
  }

  private async getTenantBrandingInternal(tenantId: string) {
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

  async getBranding(authenticatedUser: any) {
    if (!authenticatedUser?.tenantId) {
      throw new ForbiddenException(
        "Branding is only available for tenant users",
      );
    }

    return this.getTenantBrandingInternal(authenticatedUser.tenantId);
  }

  /**
   * Get tenant branding by tenant ID (public method for controller)
   */
  async getTenantBranding(tenantId: string) {
    return this.getTenantBrandingInternal(tenantId);
  }

  async updateBranding(
    authenticatedUser: any,
    updateBrandingDto: UpdateBrandingDto,
    logo?: Express.Multer.File,
  ) {
    if (!authenticatedUser?.tenantId) {
      throw new ForbiddenException(
        "Branding updates are only available for tenant users",
      );
    }

    const tenant = await this.masterPrisma.tenant.findUnique({
      where: { id: authenticatedUser.tenantId },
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

    if (updateBrandingDto.deleteLogo) {
      // Delete the existing logo if requested
      if (tenant.brandingLogoId) {
        await this.cloudinaryService.deleteLogo(tenant.brandingLogoId);
      }
      brandingLogoUrl = null;
      brandingLogoId = null;
    } else if (logo) {
      const uploaded = await this.cloudinaryService.uploadLogo(
        logo,
        authenticatedUser.tenantId,
      );
      await this.cloudinaryService.deleteLogo(
        tenant.brandingLogoId ?? undefined,
      );
      brandingLogoUrl = uploaded.url;
      brandingLogoId = uploaded.publicId;
    }

    const requestedName = updateBrandingDto.brandingName?.trim();
    const brandingName =
      requestedName && requestedName.length > 0
        ? requestedName
        : tenant.brandingName?.trim() || tenant.name;

    const updatedTenant = await this.masterPrisma.tenant.update({
      where: { id: authenticatedUser.tenantId },
      data: {
        brandingName,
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
   * Update tenant branding by tenant ID (public method for controller)
   */
  async updateTenantBranding(
    tenantId: string,
    updateBrandingDto: UpdateBrandingDto,
  ) {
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

    if (updateBrandingDto.deleteLogo) {
      // Delete the existing logo if requested
      if (tenant.brandingLogoId) {
        await this.cloudinaryService.deleteLogo(tenant.brandingLogoId);
      }
      brandingLogoUrl = null;
      brandingLogoId = null;
    }

    const requestedName = updateBrandingDto.brandingName?.trim();
    const brandingName =
      requestedName && requestedName.length > 0
        ? requestedName
        : tenant.brandingName?.trim() || tenant.name;

    const updatedTenant = await this.masterPrisma.tenant.update({
      where: { id: tenantId },
      data: {
        brandingName,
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

  private async resolveTenant(identifier: string) {
    const tenantId = await this.tenantResolver.resolveToId(identifier);

    if (!tenantId) {
      return null;
    }

    return this.masterPrisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        isActive: true,
        isSuspended: true,
        name: true,
        brandingName: true,
        brandingLogoUrl: true,
        brandingLogoId: true,
        brandingUpdatedAt: true,
      },
    });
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
}
