import { PrismaClient } from '@prisma/client';
import { DeepMockProxy, mockReset } from 'jest-mock-extended';
import { prisma } from '../../src/utils/prisma';

jest.mock('../../src/utils/prisma', () => ({
  prisma: jest.requireActual('jest-mock-extended').mockDeep()
}));

export const prismaMock = prisma as unknown as DeepMockProxy<PrismaClient>;

beforeEach(() => {
  mockReset(prismaMock);
  // La transacción ejecuta el código real de los modelos contra el mismo cliente simulado
  (prismaMock.$transaction as unknown as jest.Mock).mockImplementation(
    (operacion: (tx: unknown) => unknown) => operacion(prismaMock)
  );
});
