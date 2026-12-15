import { Request, Response } from 'express';
import * as libroModelo from '../models/libroModelo';
import { esquemaFiltroLibros } from '../utils/esquemas';
import { parsearId } from '../utils/parsearId';
import { responderExito, responderLista } from '../utils/respuesta';

export const obtenerLibros = async (req: Request, res: Response) => {
  const { autorId, isbn, titulo } = esquemaFiltroLibros.parse(req.query);
  const libros = await libroModelo.listar({
    autorId: autorId ? parsearId(autorId, 'ID de autor inválido para filtrar') : undefined,
    isbn,
    titulo
  });
  responderLista(res, libros);
};

export const obtenerLibroPorId = async (req: Request, res: Response) => {
  responderExito(res, 200, { datos: await libroModelo.buscarPorId(parsearId(req.params.id)) });
};

export const crearLibro = async (req: Request, res: Response) => {
  const datos = await libroModelo.crear(req.body);
  responderExito(res, 201, { mensaje: 'Libro registrado exitosamente', datos });
};

export const actualizarLibro = async (req: Request, res: Response) => {
  const datos = await libroModelo.actualizar(parsearId(req.params.id), req.body);
  responderExito(res, 200, { mensaje: 'Libro actualizado exitosamente', datos });
};

export const eliminarLibro = async (req: Request, res: Response) => {
  const datos = await libroModelo.eliminar(parsearId(req.params.id));
  responderExito(res, 200, { mensaje: 'Libro eliminado exitosamente', datos });
};
