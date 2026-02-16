
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.DATABASE_URL || "postgresql://postgres:password@localhost:5434/inventory?schema=public"
        }
    }
});

async function main() {
    console.log('--- Setting up test data for Broker Module ---');

    const timestamp = Date.now();

    // 1. Ensure a Location exists
    let location = await prisma.location.findFirst();
    if (!location) {
        location = await prisma.location.create({
            data: {
                name: 'Test Store',
                address: '123 Test St',
            }
        });
        console.log('Created Location:', location.id);
    }

    // 2. Ensure a Warehouse exists
    let warehouse = await prisma.warehouse.findFirst();
    if (!warehouse) {
        warehouse = await prisma.warehouse.create({
            data: {
                name: 'Main Warehouse',
                locationId: location.id,
            }
        });
        console.log('Created Warehouse:', warehouse.id);
    }

    // 3. Ensure a Customer exists
    let customer = await prisma.customer.findFirst();
    if (!customer) {
        customer = await prisma.customer.create({
            data: {
                name: 'Test Customer',
                customerNumber: 'CUST-' + timestamp,
                email: 'test' + timestamp + '@example.com',
                phone: '1234567890',
            }
        });
        console.log('Created Customer:', customer.id);
    }

    // 4. Ensure a UOM exists
    let uom = await prisma.uOM.findFirst();
    if (!uom) {
        uom = await prisma.uOM.create({
            data: {
                name: 'Pcs',
            }
        });
    }

    // 5. Create a Category
    const category = await prisma.category.upsert({
        where: { name: 'Apparel' },
        update: {},
        create: { name: 'Apparel' }
    });

    // 6. Create a Product
    const product = await prisma.product.create({
        data: {
            name: 'Polo Shirt ' + timestamp,
            sku: 'POLO-' + timestamp,
            categoryId: category.id,
            costPrice: 500,
            sellingPrice: 1200,
            uomId: uom.id,
        }
    });
    console.log('Created Product:', product.id);

    // 7. Create a Broker
    const broker = await prisma.broker.create({
        data: {
            name: 'John Broker ' + timestamp,
            email: `john${timestamp}@broker.com`,
            commissionRate: 5.0,
            status: 'ACTIVE',
            brokerCode: 'BRK' + timestamp,
        }
    });
    console.log('Created Broker:', broker.id);

    // 8. Assign Product to Broker with special rate
    await prisma.brokerProduct.create({
        data: {
            brokerId: broker.id,
            productId: product.id,
            categoryId: category.id,
            commissionRate: 7.5,
        }
    });
    console.log('Assigned Product to Broker with 7.5% rate');

    console.log('\n--- Setup Complete ---');

    await prisma.$disconnect();
}

main().catch(console.error);
