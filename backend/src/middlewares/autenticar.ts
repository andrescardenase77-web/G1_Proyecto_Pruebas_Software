import { Rol } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { ErrorApp } from '../utils/ErrorApp';
import { UsuarioAutenticado, verificarToken } from '../utils/jwt';
import { asignarUsuario } from '../utils/usuarioActual';

export const autenticar = (req: Request, _res: Response, next: NextFunction) => {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    throw new ErrorApp(401, 'Debe iniciar sesión');
  }

  let usuario: UsuarioAutenticado;
  try {
    usuario = verificarToken(token);
  } catch {
    throw new ErrorApp(401, 'La sesión no es válida o ha expirado');
  }

  if (usuario.rol === Rol.LECTOR && !usuario.lectorId) {
    throw new ErrorApp(403, 'La cuenta no está asociada a un lector');
  }
  asignarUsuario(req, usuario);
  next();
};
