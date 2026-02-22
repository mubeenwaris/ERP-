const { execSync } = require("child_process");

console.log("🚀 Starting Prisma setup...");

try {
    // generate clients
    console.log("📦 Generating Prisma clients...");
    execSync("npx prisma generate", { stdio: "inherit" });
    execSync("npx prisma generate --schema=prisma/master/schema.prisma", {
        stdio: "inherit",
    });

    // apply normal migrations
    console.log("🔄 Applying main database migrations...");
    execSync("npx prisma migrate deploy", { stdio: "inherit" });

    if (process.env.BOOTSTRAP_DB === "true") {
        console.log("⚠️ BOOTSTRAP MODE: allowing schema sync with data loss");
        execSync(
            "npx prisma db push --accept-data-loss --schema=prisma/master/schema.prisma",
            { stdio: "inherit" }
        );
    } else {
        console.log("✅ PRODUCTION MODE: safe schema sync (NO DATA LOSS)");
        execSync(
            "npx prisma db push --schema=prisma/master/schema.prisma",
            { stdio: "inherit" }
        );
    }

    // start app
    console.log("🟢 Starting NestJS application...");
    execSync("node dist/main.js", { stdio: "inherit" });
} catch (error) {
    console.error("❌ Prisma Setup Failed:");
    console.error(error);
    process.exit(1);
}
