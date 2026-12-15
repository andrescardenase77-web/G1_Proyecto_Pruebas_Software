import { Request } from 'express';
import { ErrorApp } from './ErrorApp';
import { UsuarioAutenticado } from './jwt';

const usuarios = new WeakMap<Request, UsuarioAutenticado>();

export const asignarUsuario = (req: Request, usuario: UsuarioAutenticado): void => {
  usuarios.set(req, usuario);
};

export const obtenerUsuario = (req: Request): UsuarioAutenticado => {
  const usuario = usuarios.get(req);
  if (!usuario) {
    throw new ErrorApp(401, 'Debe iniciar sesión');
  }
  return usuario;
};
