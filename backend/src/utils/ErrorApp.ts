import { Prisma } from '@prisma/client';

export class ErrorApp extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string
  ) {
    super(mensaje);
    this.name = 'ErrorApp';
  }
}

const tieneCodigo = (error: unknown, codigo: string): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === codigo;

/** Traduce un código de error de Prisma a un ErrorApp; cualquier otro error se propaga igual. */
export const traducirError = (codigo: 'P2002' | 'P2025', estado: number, mensaje: string) =>
  (error: unknown): never => {
    if (tieneCodigo(error, codigo)) {
      throw new ErrorApp(estado, mensaje);
    }
    throw error;
  };
