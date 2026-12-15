import { DatosAutor } from '../utils/esquemas';
import { ErrorApp, traducirError } from '../utils/ErrorApp';
import { prisma } from '../utils/prisma';

const NOMBRE_DUPLICADO = 'Ya existe un autor con ese nombre';
const NO_ENCONTRADO = 'Autor no encontrado';

export const listar = () => prisma.autor.findMany({ orderBy: { nombre: 'asc' } });

export const buscarPorId = async (id: number) => {
  const autor = await prisma.autor.findUnique({ where: { id } });
  if (!autor) {
    throw new ErrorApp(404, NO_ENCONTRADO);
  }
  return autor;
};

export const crear = (datos: DatosAutor) =>
  prisma.autor.create({ data: datos }).catch(traducirError('P2002', 409, NOMBRE_DUPLICADO));

export const actualizar = (id: number, datos: Partial<DatosAutor>) =>
  prisma.autor
    .update({ where: { id }, data: datos })
    .catch(traducirError('P2002', 409, NOMBRE_DUPLICADO))
    .catch(traducirError('P2025', 404, NO_ENCONTRADO));

export const eliminar = async (id: number) => {
  const totalLibros = await prisma.libroAutor.count({ where: { autorId: id } });
  if (totalLibros > 0) {
    throw new ErrorApp(409, 'No se puede eliminar un autor que tiene libros registrados');
  }
  await prisma.autor.delete({ where: { id } }).catch(traducirError('P2025', 404, NO_ENCONTRADO));
};
