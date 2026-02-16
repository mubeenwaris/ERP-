import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { LocalAuthGuard } from "./guards/local-auth.guard";
import { Throttle } from "@nestjs/throttler";
import { MultiTenantPrismaService } from "../prisma/multi-tenant-prisma.service";

@ApiTags("Authentication")
@Controller("auth")
export class AuthController {
  constructor(
    private authService: AuthService,
    private multiTenantPrisma: MultiTenantPrismaService,
  ) {}

  @Get("test-connection/:tenantId")
  @ApiOperation({ summary: "Test tenant database connection (debug endpoint)" })
  async testConnection(@Request() req) {
    const tenantId = req.params.tenantId || "8549";
    try {
      const client = await this.multiTenantPrisma.getTenantClient(tenantId);
      const userCount = await client.user.count();
      return {
        success: true,
        message: "Connection successful",
        userCount,
        tenantId,
      };
    } catch (error: any) {
      return {
        success: false,
        error: error.message,
        code: error.code,
        tenantId,
      };
    }
  }

  @Post("register")
  @ApiOperation({ summary: "Register new user" })
  @ApiResponse({ status: 201, description: "User registered successfully" })
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @UseGuards(LocalAuthGuard)
  @Post("login")
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 attempts per minute
  @ApiOperation({ summary: "Login user" })
  @ApiResponse({ status: 200, description: "Login successful" })
  @ApiResponse({
    status: 400,
    description: "Bad request - tenant ID required or invalid",
  })
  @ApiResponse({
    status: 401,
    description: "Unauthorized - invalid credentials or inactive tenant/user",
  })
  @ApiResponse({ status: 404, description: "Tenant not found" })
  async login(@Body() loginDto: LoginDto, @Request() req) {
    const ip = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers["user-agent"];
    return this.authService.login(req.user, ip, userAgent);
  }

  @Get("branding")
  @ApiOperation({ summary: "Get tenant branding" })
  @ApiResponse({ status: 200, description: "Branding information" })
  async getBranding(@Request() req) {
    const tenantId = req.headers["x-tenant-id"] as string;
    if (!tenantId) {
      return { error: "Tenant ID required in X-Tenant-Id header" };
    }
    return this.authService.getTenantBranding(tenantId);
  }

  @Post("branding")
  @ApiOperation({ summary: "Update tenant branding" })
  @ApiResponse({ status: 200, description: "Branding updated successfully" })
  async updateBranding(@Body() updateDto: any, @Request() req) {
    const tenantId = req.headers["x-tenant-id"] as string;
    if (!tenantId) {
      return { error: "Tenant ID required in X-Tenant-Id header" };
    }
    return this.authService.updateTenantBranding(tenantId, updateDto);
  }
}
