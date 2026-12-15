import { prismaMock } from './ayudantes/prismaMock';
import { cabecera } from './ayudantes/http';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../src/app';

const usuario = {
  id: 1,
  correo: 'ana@colegio.edu',
  nombre: 'Ana Díaz',
  rol: 'LECTOR' as const,
  lectorId: 1,
  contrasenaHash: bcrypt.hashSync('Lector123', 4),
  creadoEn: new Date()
};

const iniciar = (contrasena: string) =>
  request(app)
    .post('/api/autenticacion/iniciar-sesion')
    .send({ correo: 'ana@colegio.edu', contrasena });

describe('Autenticación y permisos', () => {
  test('entrega un token sin exponer el hash de la contraseña', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(usuario);
    const res = await iniciar('Lector123');
    expect(res.status).toBe(200);
    expect(res.body.datos.token).toEqual(expect.any(String));
    expect(res.body.datos.usuario).not.toHaveProperty('contrasenaHash');
  });

  test('rechaza una contraseña incorrecta (401)', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(usuario);
    expect((await iniciar('incorrecta')).status).toBe(401);
  });

  test('rechaza un correo desconocido con el mismo mensaje (401)', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(null);
    const res = await iniciar('Lector123');
    expect(res.body.mensaje).toBe('Correo o contraseña incorrectos');
  });

  test('exige token (401)', async () => {
    expect((await request(app).get('/api/libros')).status).toBe(401);
  });

  test('rechaza un token alterado (401)', async () => {
    const res = await request(app).get('/api/libros').set({ Authorization: 'Bearer falso' });
    expect(res.status).toBe(401);
  });

  test('impide que un lector gestione lectores (403)', async () => {
    const res = await request(app).get('/api/lectores').set(cabecera('LECTOR', 1));
    expect(res.status).toBe(403);
  });

  test('un lector solo consulta sus préstamos', async () => {
    prismaMock.prestamo.findMany.mockResolvedValue([]);
    await request(app).get('/api/prestamos/mis-prestamos?lectorId=2').set(cabecera('LECTOR', 1));
    expect(prismaMock.prestamo.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { lectorId: 1 } })
    );
  });

  test('un lector no ve préstamos ajenos (404)', async () => {
    prismaMock.prestamo.findUnique.mockResolvedValue({ id: 5, lectorId: 2 } as never);
    const res = await request(app).get('/api/prestamos/5').set(cabecera('LECTOR', 1));
    expect(res.status).toBe(404);
  });

  test('las rutas desconocidas responden 404', async () => {
    expect((await request(app).get('/no-existe')).status).toBe(404);
  });
});
