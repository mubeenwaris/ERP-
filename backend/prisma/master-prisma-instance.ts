import { PrismaClient } from './generated/master-client';

const masterPrisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.MASTER_DATABASE_URL,
        },
    },
});

export default masterPrisma;
