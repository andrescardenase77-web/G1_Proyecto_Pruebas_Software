import { Prisma, Rol } from '@prisma/client';
import request from 'supertest';
import app from '../../src/app';
import { firmarToken } from '../../src/utils/jwt';

export const cabecera = (rol: Rol = Rol.BIBLIOTECARIO, lectorId: number | null = null) => ({
  Authorization: `Bearer ${firmarToken({ id: 1, rol, lectorId })}`
});

// Peticiones autenticadas como bibliotecario
export const comoBibliotecario = {
  get: (ruta: string) => request(app).get(ruta).set(cabecera()),
  post: (ruta: string) => request(app).post(ruta).set(cabecera()),
  put: (ruta: string) => request(app).put(ruta).set(cabecera()),
  patch: (ruta: string) => request(app).patch(ruta).set(cabecera()),
  delete: (ruta: string) => request(app).delete(ruta).set(cabecera())
};

export const errorPrisma = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('error simulado', { code, clientVersion: 'pruebas' });
