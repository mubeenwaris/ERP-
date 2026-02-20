import { NestFactory } from "@nestjs/core";
import { ValidationPipe, Logger } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import { ValidationExceptionFilter } from "./common/filters/validation-exception.filter";
import { AllExceptionsFilter } from "./common/filters/http-exception.filter";
import { PrismaExceptionFilter } from "./common/filters/prisma-exception.filter";
import { ResponseInterceptor } from "./common/interceptors/response.interceptor";
import { loggerConfig } from "./config/logger.config";

/**
 * Validate required environment variables on startup
 */
function validateEnvironmentVariables() {
  const logger = new Logger("Bootstrap");
  const requiredVars = ["JWT_SECRET", "ENCRYPTION_KEY"];
  const dbVars = ["MASTER_DATABASE_URL", "DATABASE_PUBLIC_URL", "DATABASE_URL"];

  const hasDb = dbVars.some(v => process.env[v]);
  const missing: string[] = [];
  const warnings: string[] = [];

  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  if (!hasDb) {
    missing.push("MASTER_DATABASE_URL (or DATABASE_URL)");
  }

  // Check for production-unsafe defaults
  if (
    process.env.JWT_SECRET ===
    "your-super-secret-jwt-key-change-this-in-production"
  ) {
    warnings.push("JWT_SECRET is using default value - change in production!");
  }

  if (
    process.env.ENCRYPTION_KEY ===
    "change-this-to-a-strong-random-encryption-key-in-production"
  ) {
    warnings.push(
      "ENCRYPTION_KEY is using default value - change in production!",
    );
  }

  if (process.env.NODE_ENV === "production") {
    if (process.env.CORS_ORIGIN?.includes("localhost")) {
      warnings.push(
        "CORS_ORIGIN includes localhost in production - this is unsafe!",
      );
    }
  }

  if (missing.length > 0) {
    logger.error(
      `❌ Missing required environment variables: ${missing.join(", ")}`,
    );
    logger.error("Please set these variables in your .env file");
    process.exit(1);
  }

  if (warnings.length > 0) {
    warnings.forEach((warning) => logger.warn(`⚠️  ${warning}`));
  }

  logger.log("✅ Environment variables validated");
}

async function bootstrap() {
  const logger = new Logger("Bootstrap");

  try {
    // 1. Synchronize Database URLs for Railway (ensure DATABASE_URL is set)
    if (!process.env.DATABASE_URL && process.env.DATABASE_PUBLIC_URL) {
      process.env.DATABASE_URL = process.env.DATABASE_PUBLIC_URL;
      logger.log("🔗 Synced DATABASE_URL from DATABASE_PUBLIC_URL");
    }

    // 2. Validate environment variables before starting
    validateEnvironmentVariables();

    const app = await NestFactory.create(AppModule, {
      logger: loggerConfig,
    });

    // Set global prefix
    app.setGlobalPrefix("api");

    // Enable CORS
    const corsOrigins = process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(",")
      : ["http://localhost:3000"];

    app.enableCors({
      origin: corsOrigins,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Tenant-Id",
        "x-tenant-id",
      ],
    });

    // Global validation pipe
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        disableErrorMessages: false,
        validationError: {
          target: false,
          value: false,
        },
      }),
    );

    // Global response interceptor (standardizes API responses)
    app.useGlobalInterceptors(new ResponseInterceptor());

    // Global exception filters (order matters: specific to general)
    app.useGlobalFilters(
      new PrismaExceptionFilter(),
      new ValidationExceptionFilter(),
      new AllExceptionsFilter(),
    );

    // Swagger documentation
    const config = new DocumentBuilder()
      .setTitle("Inventory Management API")
      .setDescription("Complete Stock Management System API")
      .setVersion("1.0")
      .addBearerAuth()
      .addApiKey(
        {
          type: "apiKey",
          name: "X-Tenant-Id",
          in: "header",
          description:
            "Tenant ID (UUID or 4-digit code). Required for multi-tenant operations.",
        },
        "X-Tenant-Id",
      )
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup("api/docs", app, document);

    const port = parseInt(process.env.PORT || "5000", 10);
    if (isNaN(port) || port < 1 || port > 65535) {
      logger.error(
        `❌ Invalid PORT value: ${process.env.PORT}. Must be a number between 1 and 65535`,
      );
      process.exit(1);
    }

    await app.listen(port, "0.0.0.0");

    logger.log(`🚀 Application is running on port: ${port}`);
    logger.log(`✅ Health check: /api/health`);
  } catch (error) {
    logger.error("❌ CRITICAL ERROR DURING BOOTSTRAP:");
    logger.error(error.message);
    logger.error(error.stack);
    // Exit with 1 so Railway knows it failed
    process.exit(1);
  }
}

bootstrap();
