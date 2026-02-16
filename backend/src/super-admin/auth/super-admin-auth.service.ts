import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { MasterPrismaService } from "../../master-prisma/master-prisma.service";
import * as bcrypt from "bcrypt";

@Injectable()
export class SuperAdminAuthService {
  constructor(
    private masterPrisma: MasterPrismaService,
    private jwtService: JwtService,
  ) {}

  async validateSuperAdmin(email: string, password: string): Promise<any> {
    const superAdmin = await this.masterPrisma.superAdminUser.findUnique({
      where: { email },
    });

    if (!superAdmin) {
      throw new UnauthorizedException("Invalid credentials");
    }

    if (!superAdmin.isActive) {
      throw new UnauthorizedException("Account is inactive");
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      superAdmin.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException("Invalid credentials");
    }

    // Update last login
    await this.masterPrisma.superAdminUser.update({
      where: { id: superAdmin.id },
      data: { lastLoginAt: new Date() },
    });

    const { passwordHash, ...result } = superAdmin;
    return result;
  }

  async login(superAdmin: any) {
    const payload = {
      email: superAdmin.email,
      sub: superAdmin.id,
      role: superAdmin.role,
      type: "SUPER_ADMIN",
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: superAdmin.id,
        name: superAdmin.name,
        email: superAdmin.email,
        role: superAdmin.role,
      },
    };
  }

  async refreshToken(superAdmin: any) {
    const payload = {
      email: superAdmin.email,
      sub: superAdmin.id,
      role: superAdmin.role,
      type: "SUPER_ADMIN",
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
