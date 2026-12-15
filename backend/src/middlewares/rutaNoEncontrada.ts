import { Request, Response } from 'express';

export const rutaNoEncontrada = (_req: Request, res: Response) => {
  res.status(404).json({ exito: false, mensaje: 'Ruta no encontrada' });
};
