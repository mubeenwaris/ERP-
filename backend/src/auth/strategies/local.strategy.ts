import { Strategy } from "passport-local";
import { PassportStrategy } from "@nestjs/passport";
import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from "@nestjs/common";
import { AuthService } from "../auth.service";
import { Request } from "express";

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({
      usernameField: "email",
      passwordField: "password",
      passReqToCallback: true, // Allow access to request object to get tenantId
    });
  }

  async validate(req: Request, email: string, password: string): Promise<any> {
    const tenantId = this.extractTenantIdentifier(req);

    if (!tenantId) {
      throw new BadRequestException(
        "Tenant ID is required for login. Provide it in the request body, X-Tenant-Id header, or use a tenant subdomain.",
      );
    }

    const user = await this.authService.validateUser(email, password, tenantId);
    if (!user) {
      throw new UnauthorizedException("Invalid email or password");
    }
    return user;
  }

  private extractTenantIdentifier(req: Request): string | null {
    const bodyTenantId = req.body?.tenantId?.toString().trim();
    if (bodyTenantId) {
      return bodyTenantId;
    }

    const headerTenantId = req.headers["x-tenant-id"];
    if (typeof headerTenantId === "string" && headerTenantId.trim() !== "") {
      return headerTenantId.trim();
    }

    if (Array.isArray(headerTenantId) && headerTenantId.length > 0) {
      const headerValue = headerTenantId.find(
        (value) => value && value.trim() !== "",
      );
      if (headerValue) {
        return headerValue.trim();
      }
    }

    const host = req.get("host") || req.hostname;
    if (host && !host.includes("localhost")) {
      const [subdomain] = host.split(".");
      if (subdomain && /^[a-z0-9-]+$/i.test(subdomain)) {
        return subdomain.toLowerCase();
      }
    }

    return null;
  }
}
