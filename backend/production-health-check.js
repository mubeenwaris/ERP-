const { PrismaClient } = require('@prisma/client');

class ProductionHealthCheck {
  constructor() {
    this.masterPrisma = new PrismaClient({
      datasources: {
        db: {
          url: process.env.MASTER_DATABASE_URL || process.env.DATABASE_URL
        }
      }
    });
    
    this.tenantPrisma = new PrismaClient({
      datasources: {
        db: {
          url: process.env.DATABASE_URL
        }
      }
    });
  }

  async checkMasterDatabase() {
    console.log('🔍 Checking master database health...');
    
    try {
      // Test connection
      await this.masterPrisma.$queryRaw`SELECT 1 as test`;
      console.log('✅ Master database connection OK');

      // Check tenant count
      const tenantCount = await this.masterPrisma.tenant.count();
      console.log(`📊 Found ${tenantCount} tenants`);

      // Check for critical tables
      const requiredTables = ['tenants', 'super_admin_users', 'subscriptions'];
      for (const table of requiredTables) {
        const exists = await this.masterPrisma.$queryRaw`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = ${table}
          ) as exists;
        `;
        
        if (exists[0].exists) {
          console.log(`✅ Table ${table} exists`);
        } else {
          console.log(`❌ Table ${table} missing`);
        }
      }

      return true;
    } catch (error) {
      console.error('❌ Master database health check failed:', error.message);
      return false;
    }
  }

  async checkTenantDatabase() {
    console.log('\n🔍 Checking tenant database health...');
    
    try {
      // Test connection
      await this.tenantPrisma.$queryRaw`SELECT 1 as test`;
      console.log('✅ Tenant database connection OK');

      // Check for critical tables
      const requiredTables = ['users', 'hr_tax_rules'];
      for (const table of requiredTables) {
        const exists = await this.tenantPrisma.$queryRaw`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = ${table}
          ) as exists;
        `;
        
        if (exists[0].exists) {
          console.log(`✅ Table ${table} exists`);
        } else {
          console.log(`❌ Table ${table} missing - this will cause login issues`);
        }
      }

      // Check user count
      const userCount = await this.tenantPrisma.user.count();
      console.log(`📊 Found ${userCount} users`);

      return true;
    } catch (error) {
      console.error('❌ Tenant database health check failed:', error.message);
      return false;
    }
  }

  async checkTenantResolution() {
    console.log('\n🔍 Checking tenant resolution...');
    
    try {
      // Test resolving tenant 8549
      const tenant = await this.masterPrisma.tenant.findUnique({
        where: { id: '8549' },
        select: { 
          id: true, 
          name: true, 
          isActive: true, 
          isSuspended: true,
          shortTenantId: true
        }
      });

      if (tenant) {
        console.log('✅ Tenant 8549 resolution OK:', tenant);
        
        if (!tenant.isActive) {
          console.log('⚠️  Tenant 8549 is INACTIVE');
        }
        
        if (tenant.isSuspended) {
          console.log('⚠️  Tenant 8549 is SUSPENDED');
        }
        
        return true;
      } else {
        console.log('❌ Tenant 8549 not found - this is the root cause of login issues');
        return false;
      }
    } catch (error) {
      console.error('❌ Tenant resolution check failed:', error.message);
      return false;
    }
  }

  async generateHealthReport() {
    console.log('\n📋 Generating production health report...\n');
    
    const masterHealth = await this.checkMasterDatabase();
    const tenantHealth = await this.checkTenantDatabase();
    const resolutionHealth = await this.checkTenantResolution();
    
    console.log('\n🎯 Health Summary:');
    console.log(`Master Database: ${masterHealth ? '✅ HEALTHY' : '❌ UNHEALTHY'}`);
    console.log(`Tenant Database: ${tenantHealth ? '✅ HEALTHY' : '❌ UNHEALTHY'}`);
    console.log(`Tenant Resolution: ${resolutionHealth ? '✅ HEALTHY' : '❌ UNHEALTHY'}`);
    
    const overallHealth = masterHealth && tenantHealth && resolutionHealth;
    console.log(`\nOverall Status: ${overallHealth ? '✅ HEALTHY' : '❌ NEEDS ATTENTION'}`);
    
    if (!overallHealth) {
      console.log('\n🚨 Immediate Actions Required:');
      
      if (!resolutionHealth) {
        console.log('1. Run: node fix-production-login.js');
      }
      
      if (!tenantHealth) {
        console.log('2. Run database migrations: npx prisma db push');
        console.log('3. Run: node verify-tenant-users.js');
      }
      
      if (!masterHealth) {
        console.log('4. Check MASTER_DATABASE_URL environment variable');
        console.log('5. Run master migrations: npx prisma db push --schema=./prisma/master/schema.prisma');
      }
    }
    
    return overallHealth;
  }

  async setupMonitoring() {
    console.log('\n🔧 Setting up monitoring alerts...');
    
    // This would typically integrate with your monitoring system
    const monitoringConfig = {
      checks: [
        {
          name: 'tenant_resolution',
          endpoint: '/api/health/tenant-resolution',
          expectedStatus: 200,
          frequency: '5m'
        },
        {
          name: 'database_connectivity',
          endpoint: '/api/health/database',
          expectedStatus: 200,
          frequency: '1m'
        }
      ],
      alerts: [
        {
          condition: 'tenant_resolution != 200',
          severity: 'critical',
          message: 'Tenant resolution failed - users cannot login'
        },
        {
          condition: 'database_connectivity != 200',
          severity: 'high',
          message: 'Database connectivity issue'
        }
      ]
    };
    
    console.log('✅ Monitoring configuration generated');
    return monitoringConfig;
  }

  async cleanup() {
    await this.masterPrisma.$disconnect();
    await this.tenantPrisma.$disconnect();
  }
}

async function main() {
  const healthCheck = new ProductionHealthCheck();
  
  try {
    const isHealthy = await healthCheck.generateHealthReport();
    
    if (!isHealthy) {
      console.log('\n💡 Run this script regularly to monitor system health');
      console.log('Consider setting up a cron job: */5 * * * * cd /app && node production-health-check.js');
    }
    
    await healthCheck.setupMonitoring();
    
  } catch (error) {
    console.error('❌ Health check failed:', error);
  } finally {
    await healthCheck.cleanup();
  }
}

// Export for use in other scripts
module.exports = ProductionHealthCheck;

// Run if called directly
if (require.main === module) {
  main();
}
