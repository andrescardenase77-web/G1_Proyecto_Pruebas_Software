import { Rol } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { entorno } from './entorno';

export interface UsuarioAutenticado {
  id: number;
  rol: Rol;
  lectorId: number | null;
}

export const firmarToken = ({ id, rol, lectorId }: UsuarioAutenticado): string =>
  jwt.sign({ rol, lectorId }, entorno.jwtSecreto, {
    subject: String(id),
    expiresIn: '8h',
    algorithm: 'HS256'
  });

export const verificarToken = (token: string): UsuarioAutenticado => {
  const contenido = jwt.verify(token, entorno.jwtSecreto, { algorithms: ['HS256'] }) as jwt.JwtPayload;
  return { id: Number(contenido.sub), rol: contenido.rol, lectorId: contenido.lectorId ?? null };
};
