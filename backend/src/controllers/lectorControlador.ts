import { Request, Response } from 'express';
import * as lectorModelo from '../models/lectorModelo';
import { esquemaFiltroLectores } from '../utils/esquemas';
import { parsearId } from '../utils/parsearId';
import { responderExito, responderLista } from '../utils/respuesta';

export const crearLector = async (req: Request, res: Response) => {
  const datos = await lectorModelo.crear(req.body);
  responderExito(res, 201, { mensaje: 'Lector registrado exitosamente', datos });
};

export const obtenerLectores = async (req: Request, res: Response) => {
  const { sancionado, gradoCurso } = esquemaFiltroLectores.parse(req.query);
  const lectores = await lectorModelo.listar({
    sancionado: sancionado === undefined ? undefined : sancionado === 'true',
    gradoCurso
  });
  responderLista(res, lectores);
};

export const obtenerLectorPorId = async (req: Request, res: Response) => {
  responderExito(res, 200, { datos: await lectorModelo.buscarPorId(parsearId(req.params.id)) });
};

export const actualizarLector = async (req: Request, res: Response) => {
  const datos = await lectorModelo.actualizar(parsearId(req.params.id), req.body);
  responderExito(res, 200, { mensaje: 'Lector actualizado exitosamente', datos });
};

export const cambiarEstadoSancion = async (req: Request, res: Response) => {
  const datos = await lectorModelo.cambiarSancion(parsearId(req.params.id), req.body.sancionado);
  responderExito(res, 200, {
    mensaje: `Estado de sanción actualizado a: ${datos.sancionado}`,
    datos
  });
};

export const eliminarLector = async (req: Request, res: Response) => {
  const datos = await lectorModelo.eliminar(parsearId(req.params.id));
  responderExito(res, 200, { mensaje: 'Lector eliminado exitosamente', datos });
};
