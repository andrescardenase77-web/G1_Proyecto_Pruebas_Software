import { Request, Response } from 'express';
import * as autorModelo from '../models/autorModelo';
import { parsearId } from '../utils/parsearId';
import { responderExito, responderLista } from '../utils/respuesta';

export const listarAutores = async (_req: Request, res: Response) => {
  responderLista(res, await autorModelo.listar());
};

export const obtenerAutor = async (req: Request, res: Response) => {
  responderExito(res, 200, { datos: await autorModelo.buscarPorId(parsearId(req.params.id)) });
};

export const crearAutor = async (req: Request, res: Response) => {
  const datos = await autorModelo.crear(req.body);
  responderExito(res, 201, { mensaje: 'Autor registrado exitosamente', datos });
};

export const actualizarAutor = async (req: Request, res: Response) => {
  const datos = await autorModelo.actualizar(parsearId(req.params.id), req.body);
  responderExito(res, 200, { mensaje: 'Autor actualizado exitosamente', datos });
};

export const eliminarAutor = async (req: Request, res: Response) => {
  await autorModelo.eliminar(parsearId(req.params.id));
  responderExito(res, 200, { mensaje: 'Autor eliminado exitosamente' });
};
