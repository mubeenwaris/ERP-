import { ExtractJwt, Strategy } from "passport-jwt";
import { PassportStrategy } from "@nestjs/passport";
import { Injectable, UnauthorizedException, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { MasterPrismaService } from "../../master-prisma/master-prisma.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    private configService: ConfigService,
    private masterPrisma: MasterPrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>("JWT_SECRET"),
    });
  }

  async validate(payload: any) {
    // Check if this is a super admin token (has type: 'SUPER_ADMIN')
    if (payload.type === "SUPER_ADMIN") {
      // Super admin tokens don't need tenant validation
      return {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        type: "SUPER_ADMIN",
      };
    }

    // For tenant tokens, validate tenantId exists and tenant is active
    if (payload.tenantId) {
      try {
        const tenant = await this.masterPrisma.tenant.findUnique({
          where: { id: payload.tenantId },
          select: {
            id: true,
            isActive: true,
            isSuspended: true,
          },
        });

        if (!tenant) {
          this.logger.warn(`Tenant not found in JWT: ${payload.tenantId}`);
          throw new UnauthorizedException("Invalid tenant");
        }

        if (!tenant.isActive || tenant.isSuspended) {
          this.logger.warn(
            `Tenant is inactive or suspended: ${payload.tenantId}`,
          );
          throw new UnauthorizedException(
            "Tenant account is inactive or suspended",
          );
        }

        return {
          id: payload.sub,
          email: payload.email,
          role: payload.role,
          tenantId: payload.tenantId, // ← NEW: Include tenantId in user object
          type: payload.type || "TENANT",
        };
      } catch (error) {
        if (error instanceof UnauthorizedException) {
          throw error;
        }
        this.logger.error(`Error validating tenant in JWT: ${error.message}`);
        throw new UnauthorizedException("Invalid token");
      }
    }

    // If no tenantId and not super admin, token is invalid for multi-tenant system
    this.logger.warn("JWT token missing tenantId and not super admin");
    throw new UnauthorizedException("Invalid token: tenant ID required");
  }
}
