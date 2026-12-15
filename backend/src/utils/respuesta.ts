import { Response } from 'express';

interface Contenido {
  datos?: unknown;
  total?: number;
  mensaje?: string;
}

export const responderExito = (res: Response, estado: number, contenido: Contenido) =>
  res.status(estado).json({ exito: true, ...contenido });

export const responderLista = (res: Response, datos: unknown[]) =>
  responderExito(res, 200, { total: datos.length, datos });
