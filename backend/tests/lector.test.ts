import { prismaMock } from './ayudantes/prismaMock';
import { comoBibliotecario, errorPrisma } from './ayudantes/http';

const lector = {
  id: 1,
  matricula: 'LEC01',
  nombre: 'Ana Diaz',
  gradoCurso: null,
  correoInstitucional: 'ana@colegio.edu',
  sancionado: false
};
const nuevo = { matricula: 'LEC01', nombre: 'Ana Diaz', correoInstitucional: 'ana@colegio.edu' };

describe('Pruebas unitarias para el módulo de Lector (/api/lectores)', () => {
  test('POST /api/lectores - Debe registrar un lector exitosamente (201)', async () => {
    prismaMock.lector.create.mockResolvedValue(lector);
    const res = await comoBibliotecario.post('/api/lectores').send(nuevo);
    expect(res.status).toBe(201);
    expect(res.body.exito).toBe(true);
    expect(res.body.datos).toEqual(lector);
  });

  test('POST /api/lectores - Debe retornar 400 ante error de validación', async () => {
    const res = await comoBibliotecario.post('/api/lectores').send({});
    expect(res.status).toBe(400);
    expect(res.body.exito).toBe(false);
    expect(prismaMock.lector.create).not.toHaveBeenCalled();
  });

  test('POST /api/lectores - Debe retornar 409 si la matrícula o correo ya existen', async () => {
    prismaMock.lector.create.mockRejectedValue(errorPrisma('P2002'));
    const res = await comoBibliotecario.post('/api/lectores').send(nuevo);
    expect(res.status).toBe(409);
    expect(res.body.exito).toBe(false);
  });

  test('GET /api/lectores - Debe listar todos los lectores registrados (200)', async () => {
    prismaMock.lector.findMany.mockResolvedValue([lector]);
    const res = await comoBibliotecario.get('/api/lectores');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.datos).toEqual([lector]);
  });

  test('GET /api/lectores - Debe filtrar lectores según query params (200)', async () => {
    prismaMock.lector.findMany.mockResolvedValue([lector]);
    const res = await comoBibliotecario.get('/api/lectores?sancionado=false');
    expect(res.status).toBe(200);
    expect(prismaMock.lector.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { sancionado: false } })
    );
  });

  test('GET /api/lectores/:id - Debe obtener un lector existente por su ID (200)', async () => {
    prismaMock.lector.findUnique.mockResolvedValue(lector);
    const res = await comoBibliotecario.get('/api/lectores/1');
    expect(res.status).toBe(200);
    expect(res.body.datos).toEqual(lector);
  });

  test('GET /api/lectores/:id - Debe retornar 404 si el lector no existe', async () => {
    prismaMock.lector.findUnique.mockResolvedValue(null);
    const res = await comoBibliotecario.get('/api/lectores/1');
    expect(res.status).toBe(404);
    expect(res.body.mensaje).toBe('Lector no encontrado');
  });

  test('GET /api/lectores/:id - Debe retornar 400 si el ID tiene formato inválido', async () => {
    const res = await comoBibliotecario.get('/api/lectores/id-invalido');
    expect(res.status).toBe(400);
    expect(res.body.mensaje).toBe('ID con formato inválido');
  });

  test('PUT /api/lectores/:id - Debe actualizar los datos del lector exitosamente (200)', async () => {
    prismaMock.lector.update.mockResolvedValue({ ...lector, nombre: 'Ana Gómez' });
    const res = await comoBibliotecario.put('/api/lectores/1').send({ nombre: 'Ana Gómez' });
    expect(res.status).toBe(200);
    expect(res.body.datos.nombre).toBe('Ana Gómez');
    expect(prismaMock.usuario.updateMany).toHaveBeenCalled();
  });

  test('PUT /api/lectores/:id - Debe retornar 404 si el lector a actualizar no existe', async () => {
    prismaMock.lector.update.mockRejectedValue(errorPrisma('P2025'));
    const res = await comoBibliotecario.put('/api/lectores/1').send({ nombre: 'Ana' });
    expect(res.status).toBe(404);
    expect(res.body.mensaje).toBe('Lector no encontrado para actualizar');
  });

  test('PATCH /api/lectores/:id/sancion - Debe cambiar la sanción (200)', async () => {
    prismaMock.lector.update.mockResolvedValue({ ...lector, sancionado: true });
    const res = await comoBibliotecario.patch('/api/lectores/1/sancion').send({ sancionado: true });
    expect(res.status).toBe(200);
    expect(res.body.mensaje).toBe('Estado de sanción actualizado a: true');
  });

  test('DELETE /api/lectores/:id - Debe eliminar un lector existente (200)', async () => {
    prismaMock.prestamo.count.mockResolvedValue(0);
    prismaMock.lector.delete.mockResolvedValue(lector);
    const res = await comoBibliotecario.delete('/api/lectores/1');
    expect(res.status).toBe(200);
    expect(res.body.mensaje).toBe('Lector eliminado exitosamente');
  });

  test('DELETE /api/lectores/:id - Debe retornar 404 si el lector a eliminar no existe', async () => {
    prismaMock.prestamo.count.mockResolvedValue(0);
    prismaMock.lector.delete.mockRejectedValue(errorPrisma('P2025'));
    const res = await comoBibliotecario.delete('/api/lectores/1');
    expect(res.status).toBe(404);
    expect(res.body.mensaje).toBe('Lector no encontrado para eliminar');
  });

  test('DELETE /api/lectores/:id - Debe retornar 409 si el lector tiene préstamos', async () => {
    prismaMock.prestamo.count.mockResolvedValue(2);
    const res = await comoBibliotecario.delete('/api/lectores/1');
    expect(res.status).toBe(409);
  });
});
