import { Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ErrorApp } from '../utils/ErrorApp';

const erroresPrisma: Record<string, [number, string]> = {
  P2002: [409, 'Ya existe un registro con ese valor'],
  P2003: [409, 'La operación afecta a registros relacionados'],
  P2025: [404, 'Registro no encontrado'],
  P2034: [409, 'Hubo un conflicto con otra operación; intente nuevamente']
};

const responder = (res: Response, estado: number, mensaje: string, errores?: string[]) => {
  res.status(estado).json({ exito: false, mensaje, errores });
};

export const manejadorErrores = (
  error: unknown,
  _req: Request,
  res: Response,
  // Express reconoce un manejador de errores por sus cuatro parámetros
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  if (error instanceof ZodError) {
    const errores = error.issues.map((problema) => problema.message);
    return responder(res, 400, errores.join(', '), errores);
  }
  if (error instanceof ErrorApp) {
    return responder(res, error.estado, error.message);
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && erroresPrisma[error.code]) {
    return responder(res, ...erroresPrisma[error.code]);
  }

  // Errores del analizador del cuerpo (JSON mal formado, tamaño excedido)
  const { status, type } = (error ?? {}) as { status?: number; type?: string };
  if (type === 'entity.parse.failed') {
    return responder(res, 400, 'El cuerpo de la petición no es un JSON válido');
  }
  if (status && status >= 400 && status < 500) {
    return responder(res, status, 'Petición inválida');
  }

  console.error(error);
  return responder(res, 500, 'Error interno del servidor');
};
