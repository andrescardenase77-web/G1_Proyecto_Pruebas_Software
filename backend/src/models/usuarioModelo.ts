import { prisma } from '../utils/prisma';

export const buscarPorCorreo = (correo: string) => prisma.usuario.findUnique({ where: { correo } });

export const buscarPorId = (id: number) =>
  prisma.usuario.findUnique({
    where: { id },
    select: { id: true, correo: true, nombre: true, rol: true, lectorId: true }
  });
