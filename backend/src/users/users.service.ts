import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { createPaginatedResponse, getPaginationParams } from '../common/utils/pagination.helper';

@Injectable()
export class UsersService {
  // No PrismaService injection - tenant client is passed as parameter from controller

  /**
   * Create a new user in tenant database
   * @param createUserDto - User creation data
   * @param tenantClient - Tenant Prisma client (required)
   */
  async create(createUserDto: CreateUserDto, tenantClient: PrismaClient) {
    if (!tenantClient) {
      throw new BadRequestException('Tenant client is required');
    }

    const { password, ...userData } = createUserDto;
    return tenantClient.user.create({
      data: {
        ...userData,
        passwordHash: password,
      },
    });
  }

  /**
   * Get all users from tenant database
   * @param paginationDto - Pagination parameters
   * @param tenantClient - Tenant Prisma client (required)
   */
  async findAll(paginationDto: PaginationDto, tenantClient: PrismaClient) {
    if (!tenantClient) {
      throw new BadRequestException('Tenant client is required');
    }

    const { page = 1, limit = 10 } = paginationDto;
    const { skip, take } = getPaginationParams(page, limit);
    
    const [users, total] = await Promise.all([
      tenantClient.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      tenantClient.user.count(),
    ]);

    return createPaginatedResponse(users, total, page, limit);
  }

  /**
   * Get user by ID from tenant database
   * @param id - User ID
   * @param tenantClient - Tenant Prisma client (required)
   */
  async findOne(id: string, tenantClient: PrismaClient) {
    if (!tenantClient) {
      throw new BadRequestException('Tenant client is required');
    }

    const user = await tenantClient.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  /**
   * Find user by email from tenant database
   * @param email - User email
   * @param tenantClient - Tenant Prisma client (required)
   */
  async findByEmail(email: string, tenantClient: PrismaClient) {
    if (!tenantClient) {
      throw new BadRequestException('Tenant client is required');
    }

    return tenantClient.user.findUnique({
      where: { email },
    });
  }

  /**
   * Update user in tenant database
   * @param id - User ID
   * @param updateUserDto - Update data
   * @param tenantClient - Tenant Prisma client (required)
   */
  async update(id: string, updateUserDto: UpdateUserDto, tenantClient: PrismaClient) {
    if (!tenantClient) {
      throw new BadRequestException('Tenant client is required');
    }

    const { password, ...userData } = updateUserDto;
    
    const updateData: any = { ...userData };
    if (password) {
      const bcrypt = require('bcrypt');
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    return tenantClient.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  /**
   * Delete user from tenant database
   * @param id - User ID
   * @param tenantClient - Tenant Prisma client (required)
   */
  async remove(id: string, tenantClient: PrismaClient) {
    if (!tenantClient) {
      throw new BadRequestException('Tenant client is required');
    }

    await tenantClient.user.delete({
      where: { id },
    });
    return { message: 'User deleted successfully' };
  }
}
