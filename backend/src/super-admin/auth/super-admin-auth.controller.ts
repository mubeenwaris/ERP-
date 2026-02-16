import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { SuperAdminAuthService } from "./super-admin-auth.service";
import { SuperAdminLocalAuthGuard } from "./guards/super-admin-local-auth.guard";
import { SuperAdminJwtAuthGuard } from "./guards/super-admin-jwt-auth.guard";
import { SuperAdminLoginDto } from "./dto/super-admin-login.dto";

@ApiTags("Super Admin Authentication")
@Controller("super-admin/auth")
export class SuperAdminAuthController {
  constructor(private superAdminAuthService: SuperAdminAuthService) {}

  @UseGuards(SuperAdminLocalAuthGuard)
  @Post("login")
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 attempts per minute
  @ApiOperation({ summary: "Super admin login" })
  @ApiResponse({ status: 200, description: "Login successful" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  async login(@Body() loginDto: SuperAdminLoginDto, @Request() req) {
    return this.superAdminAuthService.login(req.user);
  }

  @UseGuards(SuperAdminJwtAuthGuard)
  @Get("profile")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get super admin profile" })
  @ApiResponse({ status: 200, description: "Profile retrieved successfully" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  getProfile(@Request() req) {
    return req.user;
  }

  @UseGuards(SuperAdminJwtAuthGuard)
  @Post("refresh")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Refresh access token" })
  @ApiResponse({ status: 200, description: "Token refreshed successfully" })
  @ApiResponse({ status: 401, description: "Unauthorized" })
  async refresh(@Request() req) {
    return this.superAdminAuthService.refreshToken(req.user);
  }
}
