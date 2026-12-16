import { NextFunction, Request, Response } from 'express';
import { z, ZodError } from 'zod';
import { manejadorErrores } from '../src/middlewares/manejadorErrores';
import { ErrorApp } from '../src/utils/ErrorApp';
import { errorPrisma } from './ayudantes/http';

// Respuesta de Express simulada: solo registra el estado y el cuerpo
const crearRespuesta = () => {
  const res = { status: jest.fn(), json: jest.fn() };
  res.status.mockReturnValue(res);
  return res;
};

const manejar = (error: unknown) => {
  const res = crearRespuesta();
  manejadorErrores(error, {} as Request, res as unknown as Response, jest.fn() as NextFunction);
  return res;
};

describe('manejadorErrores', () => {
  let consola: jest.SpyInstance;

  beforeEach(() => {
    consola = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    consola.mockRestore();
  });

  test('responde 400 con la lista de problemas de validación', () => {
    // Arrange
    const esquema = z.object({ titulo: z.string('El título es obligatorio') });
    const error = esquema.safeParse({}).error as ZodError;

    // Act
    const res = manejar(error);

    // Assert
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      exito: false,
      mensaje: 'El título es obligatorio',
      errores: ['El título es obligatorio']
    });
  });

  test('respeta el estado y el mensaje de un ErrorApp', () => {
    // Arrange
    const error = new ErrorApp(409, 'El libro no tiene ejemplares');

    // Act
    const res = manejar(error);

    // Assert
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ mensaje: 'El libro no tiene ejemplares' }));
  });

  test.each([
    ['P2002', 409],
    ['P2003', 409],
    ['P2025', 404],
    ['P2034', 409]
  ])('convierte el error %s de Prisma en %i', (codigo, estado) => {
    // Arrange
    const error = errorPrisma(codigo);

    // Act
    const res = manejar(error);

    // Assert
    expect(res.status).toHaveBeenCalledWith(estado);
  });

  test.each([
    ['un JSON mal formado', { type: 'entity.parse.failed', status: 400 }, 400, /JSON válido/],
    ['un cuerpo demasiado grande', { status: 413 }, 413, /Petición inválida/]
  ])('informa %s', (_caso, error, estado, mensaje) => {
    // Act
    const res = manejar(error);

    // Assert
    expect(res.status).toHaveBeenCalledWith(estado);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ mensaje: expect.stringMatching(mensaje) }));
  });

  test.each([
    ['un error inesperado', new Error('contraseña de la base en el detalle')],
    ['un código de Prisma no contemplado', errorPrisma('P9999')],
    ['un valor nulo', null]
  ])('responde 500 sin exponer el detalle ante %s', (_caso, error) => {
    // Act
    const res = manejar(error);

    // Assert
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ exito: false, mensaje: 'Error interno del servidor' });
    expect(consola).toHaveBeenCalledWith(error);
  });
});
