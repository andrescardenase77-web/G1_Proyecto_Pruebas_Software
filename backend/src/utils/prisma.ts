import { PrismaClient } from '@prisma/client';

// La base está en la nube: las transacciones necesitan más margen que en local
export const prisma = new PrismaClient({
  transactionOptions: { maxWait: 10000, timeout: 15000 }
});
