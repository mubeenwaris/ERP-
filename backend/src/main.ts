import { NestFactory } from "@nestjs/core";
import { ValidationPipe, Logger } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import { ValidationExceptionFilter } from "./common/filters/validation-exception.filter";
import { AllExceptionsFilter } from "./common/filters/http-exception.filter";
import { PrismaExceptionFilter } from "./common/filters/prisma-exception.filter";
import { ResponseInterceptor } from "./common/interceptors/response.interceptor";
import { loggerConfig } from "./config/logger.config";

// --- EARLY ENVIRONMENT SYNC (Must be before any NestJS imports) ---
console.log("🚀 [System] Starting backend initialization...");
// #region agent log
fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'main.ts:13',message:'Main.ts startup - checking Prisma engine env vars',data:{PRISMA_CLIENT_ENGINE_TYPE:process.env.PRISMA_CLIENT_ENGINE_TYPE,NODE_ENV:process.env.NODE_ENV},timestamp:Date.now(),runId:'run1',hypothesisId:'A'})}).catch(()=>{});
// #endregion
// Force binary engine type for Railway compatibility
if (!process.env.PRISMA_CLIENT_ENGINE_TYPE) {
  process.env.PRISMA_CLIENT_ENGINE_TYPE = 'binary';
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/56a9e1c9-01c1-40be-a4cd-798dd9e71b5f',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'main.ts:18',message:'Main.ts - setting PRISMA_CLIENT_ENGINE_TYPE=binary',data:{action:'set_env_var'},timestamp:Date.now(),runId:'run1',hypothesisId:'A'})}).catch(()=>{});
  // #endregion
}
if (!process.env.DATABASE_URL && process.env.DATABASE_PUBLIC_URL) {
  process.env.DATABASE_URL = process.env.DATABASE_PUBLIC_URL;
  console.log("🔗 [System] Synced DATABASE_URL from DATABASE_PUBLIC_URL");
}
if (!process.env.MASTER_DATABASE_URL && process.env.DATABASE_URL) {
  process.env.MASTER_DATABASE_URL = process.env.DATABASE_URL;
  console.log("🔗 [System] Synced MASTER_DATABASE_URL from DATABASE_URL");
}

/**
 * Validate required environment variables on startup
 */
function validateEnvironmentVariables() {
  const logger = new Logger("Bootstrap");
  const requiredVars = ["JWT_SECRET", "ENCRYPTION_KEY"];

  const missing: string[] = [];
  const warnings: string[] = [];

  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  if (!process.env.MASTER_DATABASE_URL && !process.env.DATABASE_URL) {
    missing.push("MASTER_DATABASE_URL (or DATABASE_URL)");
  }

  if (missing.length > 0) {
    logger.error(`❌ CRITICAL: Missing required variables: ${missing.join(", ")}`);
    process.exit(1);
  }
}

async function bootstrap() {
  const logger = new Logger("Bootstrap");

  try {
    validateEnvironmentVariables();

    const app = await NestFactory.create(AppModule, {
      logger: loggerConfig,
      abortOnError: false, // Prevents silent crashes during init
    });

    app.setGlobalPrefix("api");

    // CORS configuration
    app.enableCors({
      origin: [
        "http://localhost:3000",
        "https://factory-distribution-system-jxak.vercel.app",
        process.env.CORS_ORIGIN,
      ].filter(Boolean) as string[],
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "X-Tenant-Id",
        "x-tenant-id",
      ],
    });

    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalInterceptors(new ResponseInterceptor());
    app.useGlobalFilters(
      new PrismaExceptionFilter(),
      new ValidationExceptionFilter(),
      new AllExceptionsFilter(),
    );

    const config = new DocumentBuilder()
      .setTitle("Inventory Management API")
      .setVersion("1.0")
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup("api/docs", app, document);

    const port = process.env.PORT || 5000;
    await app.listen(port, "0.0.0.0");

    logger.log(`🚀 ONLINE: Application is running on port: ${port}`);
    logger.log(`✅ READY: Health check endpoint /api/health is live`);
  } catch (error) {
    console.error("❌ FATAL STARTUP ERROR:");
    console.error(error);
    process.exit(1);
  }
}

bootstrap();
