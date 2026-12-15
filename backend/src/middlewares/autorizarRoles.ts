import { Rol } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { ErrorApp } from '../utils/ErrorApp';
import { obtenerUsuario } from '../utils/usuarioActual';

export const autorizarRoles =
  (...roles: Rol[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!roles.includes(obtenerUsuario(req).rol)) {
      throw new ErrorApp(403, 'No tiene permiso para realizar esta acción');
    }
    next();
  };
