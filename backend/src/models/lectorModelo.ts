import { Prisma, Rol } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { DatosLector, DatosNuevoLector } from '../utils/esquemas';
import { ErrorApp, traducirError } from '../utils/ErrorApp';
import { prisma } from '../utils/prisma';

const DUPLICADO = 'Ya existe un lector o una cuenta con esa matrícula o correo';

export const listar = (filtros: { sancionado?: boolean; gradoCurso?: string }) => {
  const where: Prisma.LectorWhereInput = {};
  if (filtros.sancionado !== undefined) {
    where.sancionado = filtros.sancionado;
  }
  if (filtros.gradoCurso) {
    where.gradoCurso = filtros.gradoCurso;
  }
  return prisma.lector.findMany({ where, orderBy: { nombre: 'asc' } });
};

export const buscarPorId = async (id: number) => {
  const lector = await prisma.lector.findUnique({ where: { id } });
  if (!lector) {
    throw new ErrorApp(404, 'Lector no encontrado');
  }
  return lector;
};

export const crear = async ({ contrasena, ...datos }: DatosNuevoLector) => {
  const data: Prisma.LectorCreateInput = { ...datos };
  if (contrasena) {
    data.usuario = {
      create: {
        correo: datos.correoInstitucional,
        nombre: datos.nombre,
        rol: Rol.LECTOR,
        contrasenaHash: await bcrypt.hash(contrasena, 10)
      }
    };
  }
  return prisma.lector.create({ data }).catch(traducirError('P2002', 409, DUPLICADO));
};

export const actualizar = (id: number, datos: Partial<DatosLector>) =>
  prisma
    .$transaction(async (tx) => {
      const lector = await tx.lector.update({ where: { id }, data: datos });
      // La cuenta de acceso usa el mismo nombre y correo que la ficha del lector
      await tx.usuario.updateMany({
        where: { lectorId: id },
        data: { correo: datos.correoInstitucional, nombre: datos.nombre }
      });
      return lector;
    })
    .catch(traducirError('P2002', 409, DUPLICADO))
    .catch(traducirError('P2025', 404, 'Lector no encontrado para actualizar'));

export const cambiarSancion = (id: number, sancionado: boolean) =>
  prisma.lector
    .update({ where: { id }, data: { sancionado } })
    .catch(traducirError('P2025', 404, 'Lector no encontrado'));

export const eliminar = async (id: number) => {
  if ((await prisma.prestamo.count({ where: { lectorId: id } })) > 0) {
    throw new ErrorApp(409, 'No se puede eliminar un lector que tiene préstamos registrados');
  }
  return prisma.lector
    .delete({ where: { id } })
    .catch(traducirError('P2025', 404, 'Lector no encontrado para eliminar'));
};
