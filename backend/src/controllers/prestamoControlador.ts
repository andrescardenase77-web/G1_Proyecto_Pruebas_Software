import { EstadoPrestamo, Rol } from '@prisma/client';
import { Request, Response } from 'express';
import * as prestamoModelo from '../models/prestamoModelo';
import { esquemaFiltroPrestamos } from '../utils/esquemas';
import { ErrorApp } from '../utils/ErrorApp';
import { parsearId } from '../utils/parsearId';
import { responderExito, responderLista } from '../utils/respuesta';
import { obtenerUsuario } from '../utils/usuarioActual';

export const obtenerPrestamos = async (req: Request, res: Response) => {
  responderLista(res, await prestamoModelo.listar(esquemaFiltroPrestamos.parse(req.query)));
};

export const obtenerPrestamosRetrasados = async (_req: Request, res: Response) => {
  responderLista(res, await prestamoModelo.listar({ estado: EstadoPrestamo.RETRASADO }));
};

export const obtenerMisPrestamos = async (req: Request, res: Response) => {
  // El identificador sale del token, nunca de un parámetro de la petición
  const lectorId = obtenerUsuario(req).lectorId as number;
  responderLista(res, await prestamoModelo.listar({ lectorId }));
};

export const obtenerHistorialPorLector = async (req: Request, res: Response) => {
  const lectorId = parsearId(req.params.lectorId, 'ID de lector con formato inválido');
  responderLista(res, await prestamoModelo.listar({ lectorId }));
};

export const obtenerPrestamoPorId = async (req: Request, res: Response) => {
  const usuario = obtenerUsuario(req);
  const prestamo = await prestamoModelo.buscarPorId(parsearId(req.params.id));
  // Se responde 404 para no revelar la existencia de préstamos ajenos
  if (usuario.rol === Rol.LECTOR && prestamo.lectorId !== usuario.lectorId) {
    throw new ErrorApp(404, 'Préstamo no encontrado');
  }
  responderExito(res, 200, { datos: prestamo });
};

export const crearPrestamo = async (req: Request, res: Response) => {
  const datos = await prestamoModelo.crear(req.body);
  responderExito(res, 201, { mensaje: 'Préstamo registrado exitosamente', datos });
};

export const devolverLibro = async (req: Request, res: Response) => {
  const datos = await prestamoModelo.devolver(parsearId(req.params.id));
  responderExito(res, 200, { mensaje: 'Devolución procesada con éxito', datos });
};

export const actualizarPrestamo = async (req: Request, res: Response) => {
  const datos = await prestamoModelo.actualizar(parsearId(req.params.id), req.body);
  responderExito(res, 200, { mensaje: 'Préstamo actualizado exitosamente', datos });
};

export const eliminarPrestamo = async (req: Request, res: Response) => {
  await prestamoModelo.eliminar(parsearId(req.params.id));
  responderExito(res, 200, { mensaje: 'Préstamo eliminado exitosamente' });
};
