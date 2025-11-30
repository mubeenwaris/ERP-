import { Injectable, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Service for running Prisma migrations on tenant databases
 */
@Injectable()
export class TenantMigrationService {
  private readonly logger = new Logger(TenantMigrationService.name);

  /**
   * Run all pending migrations on a tenant database
   * @param connectionString - Database connection string
   * @returns Promise<void>
   */
  async runMigrations(connectionString: string): Promise<void> {
    this.logger.log('Starting migrations on tenant database...');

    try {
      try {
        await this.runPrismaCommand('npx prisma migrate deploy', connectionString);
      } catch (error: any) {
        if (this.isFailedMigrationError(error)) {
          this.logger.warn('Detected failed migration state. Attempting automated recovery...');
          await this.handleFailedMigration(connectionString, error);
        } else {
          throw error;
        }
      }

      const schemaVerified = await this.verifyCoreSchema(connectionString);

      if (!schemaVerified) {
        this.logger.warn('Migration verification failed. Attempting automatic reset and re-apply...');
        await this.runPrismaCommand('npx prisma migrate reset --force --skip-seed', connectionString);
        await this.runPrismaCommand('npx prisma migrate deploy', connectionString);

        const verifiedAfterReset = await this.verifyCoreSchema(connectionString);
        if (!verifiedAfterReset) {
          throw new Error('Schema verification failed after automatic reset. Please ensure the database is empty and try again.');
        }
      }

      this.logger.log('✅ Migrations completed successfully');
    } catch (error: any) {
      this.logger.error(`❌ Migration failed: ${error.message}`);
      if (error.stdout) {
        this.logger.error(`Migration stdout: ${error.stdout}`);
      }
      if (error.stderr) {
        this.logger.error(`Migration stderr: ${error.stderr}`);
      }
      throw new Error(`Failed to run migrations: ${error.message}`);
    }
  }

  /**
   * Check if database has been migrated
   * @param connectionString - Database connection string
   * @returns Promise<boolean>
   */
  async isMigrated(connectionString: string): Promise<boolean> {
    const tempClient = new PrismaClient({
      datasources: {
        db: {
          url: connectionString,
        },
      },
    });

    try {
      await this.ensureCoreTables(tempClient);
      return true;
    } catch (error) {
      this.logger.debug('Migration check detected missing tables; migrations will run.');
      return false;
    } finally {
      await tempClient.$disconnect().catch(() => undefined);
    }
  }

  private async runPrismaCommand(command: string, connectionString: string): Promise<void> {
    const env = {
      ...process.env,
      DATABASE_URL: connectionString,
    };

    const { stdout, stderr } = await execAsync(command, {
      env,
      cwd: process.cwd(),
    });

    if (stderr && !stderr.includes('warn')) {
      this.logger.warn(`Prisma command warnings (${command}): ${stderr}`);
    }

    if (stdout) {
      this.logger.debug(`Prisma command output (${command}): ${stdout}`);
    }
  }

  private async verifyCoreSchema(connectionString: string): Promise<boolean> {
    const tempClient = new PrismaClient({
      datasources: {
        db: {
          url: connectionString,
        },
      },
    });

    try {
      await this.ensureCoreTables(tempClient);
      return true;
    } catch (error) {
      this.logger.warn('Core tenant tables are missing.');
      return false;
    } finally {
      await tempClient.$disconnect().catch(() => undefined);
    }
  }

  private async ensureCoreTables(client: PrismaClient): Promise<void> {
    await client.user.count();
    await client.uOM.count();
    await client.permission.count();
  }

  private isFailedMigrationError(error: any): boolean {
    return Boolean(error?.message?.includes('P3009'));
  }

  private async handleFailedMigration(connectionString: string, originalError: any): Promise<void> {
    try {
      const failedMigration = this.extractFailedMigrationName(originalError?.message);

      if (failedMigration) {
        this.logger.warn(`Marking migration ${failedMigration} as rolled back...`);
        await this.runPrismaCommand(`npx prisma migrate resolve --rolled-back ${failedMigration}`, connectionString);
      }

      this.logger.warn('Resetting tenant database and reapplying migrations...');
      await this.runPrismaCommand('npx prisma migrate reset --force --skip-seed', connectionString);
      await this.runPrismaCommand('npx prisma migrate deploy', connectionString);
    } catch (recoveryError: any) {
      throw new Error(`Failed to recover from migration error: ${recoveryError.message}`);
    }
  }

  private extractFailedMigrationName(message?: string): string | null {
    if (!message) {
      return null;
    }

    const match = message.match(/The `(\w+)` migration/);
    return match?.[1] || null;
  }
}

