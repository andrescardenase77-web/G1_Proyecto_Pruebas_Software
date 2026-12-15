import { Autor, EstadoPrestamo, Libro, Prisma } from '@prisma/client';
import { DatosLibro } from '../utils/esquemas';
import { ErrorApp, traducirError } from '../utils/ErrorApp';
import { prisma } from '../utils/prisma';

const ISBN_DUPLICADO = 'Ya existe un libro con ese ISBN';
const conAutores = { autores: { include: { autor: true } } };

type LibroConVinculos = Libro & { autores?: { autor: Autor }[] };

// La tabla intermedia no se expone: el API entrega la lista de autores directamente
const presentar = ({ autores = [], ...libro }: LibroConVinculos) => ({
  ...libro,
  autores: autores.map((vinculo) => vinculo.autor)
});

const validarAutores = async (autorIds: number[]): Promise<number[]> => {
  const ids = [...new Set(autorIds)];
  const encontrados = await prisma.autor.findMany({ where: { id: { in: ids } }, select: { id: true } });
  if (encontrados.length !== ids.length) {
    throw new ErrorApp(404, 'El autor especificado no existe');
  }
  return ids;
};

export const listar = async (filtros: { autorId?: number; isbn?: string; titulo?: string }) => {
  const where: Prisma.LibroWhereInput = {};
  if (filtros.autorId) {
    where.autores = { some: { autorId: filtros.autorId } };
  }
  if (filtros.isbn) {
    where.isbn = filtros.isbn;
  }
  if (filtros.titulo) {
    where.titulo = { contains: filtros.titulo, mode: 'insensitive' };
  }
  const libros = await prisma.libro.findMany({ where, include: conAutores, orderBy: { titulo: 'asc' } });
  return libros.map(presentar);
};

export const buscarPorId = async (id: number) => {
  const libro = await prisma.libro.findUnique({ where: { id }, include: conAutores });
  if (!libro) {
    throw new ErrorApp(404, 'Libro no encontrado');
  }
  return presentar(libro);
};

export const crear = async ({ autorIds, ...datos }: DatosLibro) => {
  const ids = await validarAutores(autorIds);
  const libro = await prisma.libro
    .create({
      data: { ...datos, autores: { create: ids.map((autorId) => ({ autorId })) } },
      include: conAutores
    })
    .catch(traducirError('P2002', 409, ISBN_DUPLICADO));
  return presentar(libro);
};

export const actualizar = async (id: number, { autorIds, ...datos }: Partial<DatosLibro>) => {
  const data: Prisma.LibroUpdateInput = { ...datos };
  if (autorIds) {
    const ids = await validarAutores(autorIds);
    // El borrado y la creación de vínculos ocurren en la misma escritura anidada (atómica)
    data.autores = { deleteMany: {}, create: ids.map((autorId) => ({ autor: { connect: { id: autorId } } })) };
  }
  const libro = await prisma.libro
    .update({ where: { id }, data, include: conAutores })
    .catch(traducirError('P2002', 409, ISBN_DUPLICADO))
    .catch(traducirError('P2025', 404, 'Libro no encontrado para actualizar'));
  return presentar(libro);
};

export const eliminar = async (id: number) => {
  const libro = await prisma.libro.findUnique({ where: { id } });
  if (!libro) {
    throw new ErrorApp(404, 'Libro no encontrado para eliminar');
  }
  const pendientes = await prisma.prestamo.count({
    where: { libroId: id, estado: { in: [EstadoPrestamo.ACTIVO, EstadoPrestamo.RETRASADO] } }
  });
  if (pendientes > 0) {
    throw new ErrorApp(409, 'No se puede eliminar un libro con préstamos activos o retrasados');
  }
  if ((await prisma.prestamo.count({ where: { libroId: id } })) > 0) {
    throw new ErrorApp(409, 'No se puede eliminar un libro que tiene historial de préstamos');
  }
  await prisma.libro.delete({ where: { id } });
  return libro;
};
