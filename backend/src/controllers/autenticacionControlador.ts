import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import * as usuarioModelo from '../models/usuarioModelo';
import { ErrorApp } from '../utils/ErrorApp';
import { firmarToken } from '../utils/jwt';
import { responderExito } from '../utils/respuesta';
import { obtenerUsuario } from '../utils/usuarioActual';

export const iniciarSesion = async (req: Request, res: Response) => {
  const usuario = await usuarioModelo.buscarPorCorreo(req.body.correo);
  if (!usuario || !(await bcrypt.compare(req.body.contrasena, usuario.contrasenaHash))) {
    throw new ErrorApp(401, 'Correo o contraseña incorrectos');
  }

  const { id, correo, nombre, rol, lectorId } = usuario;
  responderExito(res, 200, {
    mensaje: 'Sesión iniciada',
    datos: { token: firmarToken({ id, rol, lectorId }), usuario: { id, correo, nombre, rol, lectorId } }
  });
};

export const obtenerPerfil = async (req: Request, res: Response) => {
  const usuario = await usuarioModelo.buscarPorId(obtenerUsuario(req).id);
  if (!usuario) {
    throw new ErrorApp(401, 'La cuenta ya no existe');
  }
  responderExito(res, 200, { datos: usuario });
};
