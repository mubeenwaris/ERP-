import { SetMetadata, UseGuards, UseInterceptors } from "@nestjs/common";
import { RolesGuard } from "../guards/roles.guard";

export const Roles = (...roles: string[]) => SetMetadata("roles", roles);

export const UseRoles = (...roles: string[]) => UseGuards(RolesGuard);
