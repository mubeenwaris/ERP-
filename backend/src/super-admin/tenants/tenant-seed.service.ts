import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

/**
 * Service for seeding default data into tenant databases
 */
@Injectable()
export class TenantSeedService {
  private readonly logger = new Logger(TenantSeedService.name);

  /**
   * Seed default data into tenant database
   * @param tenantClient - Prisma client connected to tenant database
   * @param adminEmail - Email for tenant admin user
   * @param adminPassword - Password for tenant admin user
   * @returns Promise<void>
   */
  async seedDefaultData(
    tenantClient: PrismaClient,
    adminEmail: string,
    adminPassword: string,
  ): Promise<void> {
    this.logger.log('Starting seed process for tenant database...');

    try {
      // Seed in order: UOMs -> Categories -> Companies -> Admin User
      await this.seedUOMs(tenantClient);
      await this.seedCategories(tenantClient);
      await this.seedCompanies(tenantClient);
      await this.seedAdminUser(tenantClient, adminEmail, adminPassword);

      this.logger.log('✅ Seed completed successfully');
    } catch (error: any) {
      this.logger.error(`❌ Seed failed: ${error.message}`);
      throw new Error(`Failed to seed tenant database: ${error.message}`);
    }
  }

  /**
   * Seed default Units of Measurement (UOMs)
   */
  private async seedUOMs(client: PrismaClient): Promise<void> {
    this.logger.log('Seeding UOMs...');

    const defaultUOMs = [
      { name: 'Piece', symbol: 'PCS', description: 'Individual pieces or units' },
      { name: 'Kilogram', symbol: 'KG', description: 'Weight in kilograms' },
      { name: 'Gram', symbol: 'G', description: 'Weight in grams' },
      { name: 'Liter', symbol: 'L', description: 'Volume in liters' },
      { name: 'Milliliter', symbol: 'ML', description: 'Volume in milliliters' },
      { name: 'Meter', symbol: 'M', description: 'Length in meters' },
      { name: 'Centimeter', symbol: 'CM', description: 'Length in centimeters' },
      { name: 'Box', symbol: 'BOX', description: 'Box of items' },
      { name: 'Pack', symbol: 'PACK', description: 'Pack of items' },
      { name: 'Carton', symbol: 'CTN', description: 'Carton of items' },
      { name: 'Dozen', symbol: 'DZ', description: 'Dozen items' },
      { name: 'Pair', symbol: 'PR', description: 'Pair of items' },
    ];

    for (const uom of defaultUOMs) {
      await client.uOM.upsert({
        where: { symbol: uom.symbol },
        update: {},
        create: {
          name: uom.name,
          symbol: uom.symbol,
          description: uom.description,
          isActive: true,
        },
      });
    }

    this.logger.log(`✅ Seeded ${defaultUOMs.length} UOMs`);
  }

  /**
   * Seed default Categories
   */
  private async seedCategories(client: PrismaClient): Promise<void> {
    this.logger.log('Seeding Categories...');

    const defaultCategories = [
      { name: 'Electronics', description: 'Electronic items and devices' },
      { name: 'Clothing', description: 'Clothing and apparel' },
      { name: 'Food & Beverages', description: 'Food and beverage items' },
      { name: 'Home & Garden', description: 'Home and garden products' },
      { name: 'Sports & Outdoors', description: 'Sports and outdoor equipment' },
      { name: 'Books', description: 'Books and publications' },
      { name: 'Toys & Games', description: 'Toys and games' },
      { name: 'Health & Beauty', description: 'Health and beauty products' },
      { name: 'Automotive', description: 'Automotive parts and accessories' },
      { name: 'Office Supplies', description: 'Office supplies and equipment' },
    ];

    for (const category of defaultCategories) {
      await client.category.upsert({
        where: { name: category.name },
        update: {},
        create: {
          name: category.name,
          description: category.description,
          isActive: true,
        },
      });
    }

    this.logger.log(`✅ Seeded ${defaultCategories.length} Categories`);
  }

  /**
   * Seed default Companies
   */
  private async seedCompanies(client: PrismaClient): Promise<void> {
    this.logger.log('Seeding Companies...');

    const defaultCompanies = [
      { name: 'Default Company', code: 'DEF001' },
    ];

    for (const company of defaultCompanies) {
      await client.company.upsert({
        where: { name: company.name },
        update: {},
        create: {
          name: company.name,
          code: company.code,
          isActive: true,
        },
      });
    }

    this.logger.log(`✅ Seeded ${defaultCompanies.length} Companies`);
  }

  /**
   * Seed admin user for tenant
   */
  private async seedAdminUser(
    client: PrismaClient,
    email: string,
    password: string,
  ): Promise<void> {
    this.logger.log('Seeding Admin User...');

    const passwordHash = await bcrypt.hash(password, 10);

    await client.user.upsert({
      where: { email },
      update: {
        passwordHash,
        role: 'ADMIN',
      },
      create: {
        name: 'Admin User',
        email,
        passwordHash,
        role: 'ADMIN',
      },
    });

    this.logger.log(`✅ Seeded Admin User: ${email}`);
  }
}

