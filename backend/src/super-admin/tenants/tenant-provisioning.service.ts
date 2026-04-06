import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { Client as PgClient } from "pg";
import { TenantMigrationService } from "./tenant-migration.service";
import { TenantSeedService } from "./tenant-seed.service";
import { EncryptionService } from "../../prisma/encryption.service";

/**
 * Service for provisioning tenant databases
 *
 * This service:
 * 1. Validates database connection string
 * 2. Tests database connectivity
 * 3. Runs Prisma migrations
 * 4. Seeds default data
 * 5. Creates tenant admin user
 *
 * Note: Database must be created manually by the user
 */
@Injectable()
export class TenantProvisioningService {
  private readonly logger = new Logger(TenantProvisioningService.name);
  private readonly idempotencyCache = new Map<
    string,
    { encryptedUrl: string; databaseName: string; databaseUrl: string }
  >();

  constructor(
    private readonly migrationService: TenantMigrationService,
    private readonly seedService: TenantSeedService,
    private readonly encryptionService: EncryptionService,
  ) { }

  /**
   * Ensure that the target database in the connection string exists.
   * If it does not exist, create it using a superuser connection to the same host.
   *
   * This removes the manual "CREATE DATABASE" step when onboarding a new tenant.
   */
  private async ensureDatabaseExists(connectionString: string): Promise<{
    databaseName: string;
    created: boolean;
  }> {
    const url = new URL(connectionString);

    // Extract database name from path: "/dbname?schema=public"
    const path = url.pathname.startsWith("/") ? url.pathname.substring(1) : url.pathname;
    const [databaseName] = path.split("?");

    // Build an admin connection string that points to the default "postgres" database
    const adminUrl = new URL(connectionString);
    adminUrl.pathname = "/postgres";

    const adminClient = new PgClient({
      connectionString: adminUrl.toString(),
    });

    await adminClient.connect();

    try {
      this.logger.log(`Checking if tenant database "${databaseName}" exists...`);

      const result = await adminClient.query(
        "SELECT 1 FROM pg_database WHERE datname = $1",
        [databaseName],
      );

      if (result.rowCount && result.rowCount > 0) {
        this.logger.log(`Tenant database "${databaseName}" already exists.`);
        return { databaseName, created: false };
      }

      this.logger.log(`Creating tenant database "${databaseName}"...`);
      // Use identifier quoting to support dashes etc.
      await adminClient.query(`CREATE DATABASE "${databaseName}"`);
      this.logger.log(`✅ Tenant database created: "${databaseName}"`);

      return { databaseName, created: true };
    } finally {
      await adminClient.end().catch(() => undefined);
    }
  }

  private buildTenantConnectionString(
    baseConnectionString: string,
    databaseName: string,
  ): string {
    const url = new URL(baseConnectionString);
    url.pathname = `/${databaseName}`;
    return url.toString();
  }

  private generateDatabaseName(seed: string): string {
    const normalized = seed.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    return `tenant_${normalized || "org"}_${suffix}`.slice(0, 63);
  }

  private async dropDatabaseIfExists(connectionString: string, databaseName: string) {
    const url = new URL(connectionString);
    const adminUrl = new URL(connectionString);
    adminUrl.pathname = "/postgres";

    const adminClient = new PgClient({
      connectionString: adminUrl.toString(),
    });

    await adminClient.connect();

    try {
      this.logger.warn(`Rolling back tenant provisioning. Dropping database "${databaseName}" if it exists...`);

      // Terminate existing connections then drop DB
      await adminClient.query(
        `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1`,
        [databaseName],
      );
      await adminClient.query(`DROP DATABASE IF EXISTS "${databaseName}"`);

      this.logger.warn(`✅ Tenant database "${databaseName}" dropped as part of rollback.`);
    } catch (error: any) {
      this.logger.error(
        `Failed to drop tenant database "${databaseName}" during rollback: ${error.message}`,
      );
    } finally {
      await adminClient.end().catch(() => undefined);
    }
  }

  /**
   * Validate database connection string format
   * @param connectionString - Database connection string
   * @returns { valid: boolean; message?: string }
   */
  validateConnectionString(connectionString: string): {
    valid: boolean;
    message?: string;
  } {
    if (!connectionString || typeof connectionString !== "string") {
      return { valid: false, message: "Connection string is required" };
    }

    // Check if it's a valid PostgreSQL connection string
    const postgresPattern = /^postgresql:\/\/.+/i;
    if (!postgresPattern.test(connectionString)) {
      return {
        valid: false,
        message:
          "Invalid connection string format. Must start with postgresql://",
      };
    }

    // Check for common issues
    // Check for unencoded spaces (spaces should be URL-encoded as %20)
    if (connectionString.includes(" ") && !connectionString.includes("%20")) {
      return {
        valid: false,
        message:
          "Connection string contains unencoded spaces. Database names with spaces should be URL-encoded (%20) or better yet, rename the database to use underscores (tenant_example instead of tenant example). Recommended: Rename database in pgAdmin to use underscore.",
      };
    }

    if (!connectionString.includes("schema=public")) {
      this.logger.warn(
        "Connection string does not specify schema=public. This may cause issues.",
      );
    }

    return { valid: true };
  }

  /**
   * Test database connectivity
   * @param connectionString - Database connection string
   * @returns Promise<boolean>
   */
  async testConnection(connectionString: string): Promise<boolean> {
    this.logger.log("Testing database connection...");

    let client: PrismaClient | null = null;

    try {
      // Create a temporary Prisma client
      client = new PrismaClient({
        datasources: {
          db: {
            url: connectionString,
          },
        },
      } as any);

      // Try to connect
      await client.$connect();

      // Try a simple query
      await client.$queryRaw`SELECT 1`;

      this.logger.log("✅ Database connection successful");
      return true;
    } catch (error: any) {
      this.logger.error(`❌ Database connection failed: ${error.message}`);

      // Provide more helpful error messages
      if (error.message?.includes("Authentication failed")) {
        this.logger.error(
          "💡 Tip: Check your PostgreSQL username and password in the connection string",
        );
      } else if (error.message?.includes("does not exist")) {
        this.logger.error(
          "💡 Tip: The database does not exist. Please create it first using: CREATE DATABASE database_name;",
        );
      } else if (error.message?.includes("ECONNREFUSED")) {
        this.logger.error(
          "💡 Tip: PostgreSQL server is not running or not accessible at the specified host/port",
        );
      }

      return false;
    } finally {
      // Always disconnect
      if (client) {
        await client.$disconnect().catch(() => { });
      }
    }
  }

  /**
   * Complete provisioning workflow for a tenant database
   * @param connectionString - Database connection string
   * @param adminEmail - Email for tenant admin user
   * @param adminPassword - Password for tenant admin user
   * @returns Promise<{ encryptedUrl: string }>
   */
  async provisionTenant(
    baseConnectionString: string,
    tenantName: string,
    adminEmail: string,
    adminPassword: string,
    requestId?: string,
  ): Promise<{ encryptedUrl: string; databaseName: string; databaseUrl: string }> {
    this.logger.log("Starting tenant provisioning...");
    if (requestId && this.idempotencyCache.has(requestId)) {
      return this.idempotencyCache.get(requestId)!;
    }
    const databaseName = this.generateDatabaseName(tenantName);
    const connectionString = this.buildTenantConnectionString(
      baseConnectionString,
      databaseName,
    );

    // Step 1: Validate connection string
    const validation = this.validateConnectionString(connectionString);
    if (!validation.valid) {
      throw new BadRequestException(
        validation.message ||
        "Invalid database connection string format. Must be a PostgreSQL connection string.",
      );
    }

    // Step 2: Ensure database exists (create it if necessary)
    const { databaseName: ensuredDatabaseName, created } = await this.ensureDatabaseExists(
      connectionString,
    );

    // Step 3: Test connection to the freshly created (or existing) database
    const isConnected = await this.testConnection(connectionString);
    if (!isConnected) {
      throw new BadRequestException(
        "Failed to connect to database. Please verify the connection string and ensure the database exists.",
      );
    }

    // Step 4: Check if already migrated
    const isMigrated = await this.migrationService.isMigrated(connectionString);
    if (isMigrated) {
      this.logger.warn(
        "Database appears to be already migrated. Skipping migrations...",
      );
    } else {
      // Step 5: Run migrations
      this.logger.log("Running migrations...");
      await this.migrationService.runMigrations(connectionString);
    }

    // Step 6: Create tenant client for seeding
    const tenantClient = new PrismaClient({
      datasources: {
        db: {
          url: connectionString,
        },
      },
    } as any);

    try {
      await tenantClient.$connect();

      // Step 7: Seed default data
      this.logger.log("Seeding default data...");
      await this.seedService.seedDefaultData(
        tenantClient,
        adminEmail,
        adminPassword,
      );

      // Step 8: Encrypt connection string for storage
      const encryptedUrl = this.encryptionService.encrypt(connectionString);

      this.logger.log("✅ Tenant provisioning completed successfully");

      const result = { encryptedUrl, databaseName, databaseUrl: connectionString };
      if (requestId) {
        this.idempotencyCache.set(requestId, result);
      }
      return result;
    } catch (error: any) {
      this.logger.error(`❌ Provisioning failed: ${error.message}`);
      if (created) {
        // Only attempt rollback DB drop if we created it in this run
        await this.dropDatabaseIfExists(connectionString, ensuredDatabaseName);
      }
      throw new BadRequestException(
        `Failed to provision tenant: ${error.message}`,
      );
    } finally {
      // Always disconnect
      await tenantClient.$disconnect().catch(() => { });
    }
  }

  /**
   * Validate and test connection without provisioning
   * Useful for validating connection string before creating tenant
   * @param connectionString - Database connection string
   * @returns Promise<{ valid: boolean; message: string }>
   */
  async validateAndTestConnection(
    connectionString: string,
  ): Promise<{ valid: boolean; message: string }> {
    // Validate format
    const formatValidation = this.validateConnectionString(connectionString);
    if (!formatValidation.valid) {
      return {
        valid: false,
        message:
          formatValidation.message ||
          "Invalid connection string format. Must be a PostgreSQL connection string (postgresql://...)",
      };
    }

    // Test connection
    const isConnected = await this.testConnection(connectionString);
    if (!isConnected) {
      return {
        valid: false,
        message:
          "Failed to connect to database. Please verify the connection string and ensure the database exists and is accessible.",
      };
    }

    return {
      valid: true,
      message: "Connection string is valid and database is accessible.",
    };
  }
}
