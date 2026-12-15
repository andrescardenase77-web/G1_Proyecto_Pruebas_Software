import { prismaMock } from './ayudantes/prismaMock';
import { comoBibliotecario, errorPrisma } from './ayudantes/http';

const dias = (cantidad: number) => new Date(Date.now() + cantidad * 24 * 60 * 60 * 1000);

const prestamo = {
  id: 1,
  libroId: 1,
  lectorId: 1,
  fechaPrestamo: dias(-1),
  fechaDevolucionEstimada: dias(3),
  fechaDevolucionReal: null,
  estado: 'ACTIVO' as const,
  observaciones: '',
  creadoEn: dias(-1),
  actualizadoEn: dias(-1),
  lector: { id: 1, sancionado: false }
};
const nuevo = { libroId: 1, lectorId: 1, fechaDevolucionEstimada: dias(7).toISOString() };

const simularLector = (sancionado = false) =>
  prismaMock.$queryRaw.mockResolvedValue([{ id: 1, sancionado }]);

describe('Pruebas unitarias controladas - prestamoController', () => {
  test('GET /api/prestamos - debe responder con listado general (200)', async () => {
    prismaMock.prestamo.findMany.mockResolvedValue([prestamo]);
    const res = await comoBibliotecario.get('/api/prestamos');
    expect(res.status).toBe(200);
    expect(res.body.exito).toBe(true);
  });

  test('GET /api/prestamos/retrasados - debe retornar préstamos en mora (200)', async () => {
    prismaMock.prestamo.findMany.mockResolvedValue([prestamo]);
    const res = await comoBibliotecario.get('/api/prestamos/retrasados');
    expect(res.status).toBe(200);
    expect(prismaMock.prestamo.updateMany).toHaveBeenCalled();
    expect(prismaMock.prestamo.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { estado: 'RETRASADO' } })
    );
  });

  test('GET /api/prestamos/lector/:lectorId - debe retornar historial (200)', async () => {
    prismaMock.prestamo.findMany.mockResolvedValue([prestamo]);
    const res = await comoBibliotecario.get('/api/prestamos/lector/1');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
  });

  test('GET /api/prestamos/lector/:lectorId - debe rechazar ID inválido (400)', async () => {
    const res = await comoBibliotecario.get('/api/prestamos/lector/id-invalido-123');
    expect(res.status).toBe(400);
  });

  test('GET /api/prestamos/:id - debe obtener préstamo por ID (200)', async () => {
    prismaMock.prestamo.findUnique.mockResolvedValue(prestamo);
    const res = await comoBibliotecario.get('/api/prestamos/1');
    expect(res.status).toBe(200);
  });

  test('GET /api/prestamos/:id - debe retornar 404 si no existe', async () => {
    prismaMock.prestamo.findUnique.mockResolvedValue(null);
    const res = await comoBibliotecario.get('/api/prestamos/1');
    expect(res.status).toBe(404);
  });

  test.each([
    ['no válida', 'fecha-erronea'],
    ['en el pasado', '2020-01-01']
  ])('POST /api/prestamos - debe rechazar fecha %s (400)', async (_caso, fecha) => {
    const res = await comoBibliotecario
      .post('/api/prestamos')
      .send({ ...nuevo, fechaDevolucionEstimada: fecha });
    expect(res.status).toBe(400);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  test('POST /api/prestamos - debe rechazar a un lector sancionado (403)', async () => {
    simularLector(true);
    const res = await comoBibliotecario.post('/api/prestamos').send(nuevo);
    expect(res.status).toBe(403);
  });

  test('POST /api/prestamos - debe rechazar el cuarto préstamo (400)', async () => {
    simularLector();
    prismaMock.prestamo.count.mockResolvedValue(3);
    const res = await comoBibliotecario.post('/api/prestamos').send(nuevo);
    expect(res.status).toBe(400);
    expect(res.body.mensaje).toMatch(/límite máximo/);
  });

  test('POST /api/prestamos - debe rechazar si no hay stock del libro (400)', async () => {
    simularLector();
    prismaMock.prestamo.count.mockResolvedValue(0);
    prismaMock.libro.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.libro.findUnique.mockResolvedValue({ id: 1 } as never);
    const res = await comoBibliotecario.post('/api/prestamos').send(nuevo);
    expect(res.status).toBe(400);
    expect(prismaMock.prestamo.create).not.toHaveBeenCalled();
  });

  test('POST /api/prestamos - debe registrar préstamo exitosamente (201)', async () => {
    simularLector();
    prismaMock.prestamo.count.mockResolvedValue(1);
    prismaMock.libro.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.prestamo.create.mockResolvedValue(prestamo);
    const res = await comoBibliotecario
      .post('/api/prestamos')
      .send({ ...nuevo, observaciones: 'Prueba de laboratorio' });
    expect(res.status).toBe(201);
    expect(res.body.exito).toBe(true);
  });

  test('POST /api/prestamos/:id/devolucion - debe procesar devolución a tiempo (200)', async () => {
    prismaMock.prestamo.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.prestamo.findUnique.mockResolvedValue(prestamo);
    const res = await comoBibliotecario.post('/api/prestamos/1/devolucion');
    expect(res.status).toBe(200);
    expect(res.body.mensaje).toBe('Devolución procesada con éxito');
    expect(prismaMock.lector.update).not.toHaveBeenCalled();
  });

  test('POST /api/prestamos/:id/devolucion - debe sancionar si está fuera de plazo (200)', async () => {
    prismaMock.prestamo.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.prestamo.findUnique.mockResolvedValue({
      ...prestamo,
      fechaDevolucionEstimada: dias(-1)
    });
    const res = await comoBibliotecario.post('/api/prestamos/1/devolucion');
    expect(res.body.datos.lector.sancionado).toBe(true);
    expect(prismaMock.lector.update).toHaveBeenCalled();
  });

  test('POST /api/prestamos/:id/devolucion - debe rechazar si ya fue devuelto (400)', async () => {
    prismaMock.prestamo.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.prestamo.findUnique.mockResolvedValue({ ...prestamo, estado: 'DEVUELTO' as never });
    const res = await comoBibliotecario.post('/api/prestamos/1/devolucion');
    expect(res.status).toBe(400);
    expect(prismaMock.libro.update).not.toHaveBeenCalled();
  });

  test('PUT /api/prestamos/:id - debe actualizar préstamo (200)', async () => {
    prismaMock.prestamo.findUnique.mockResolvedValue(prestamo);
    prismaMock.prestamo.update.mockResolvedValue({ ...prestamo, observaciones: 'Nota actualizada' });
    const res = await comoBibliotecario
      .put('/api/prestamos/1')
      .send({ observaciones: 'Nota actualizada' });
    expect(res.status).toBe(200);
  });

  test('PUT /api/prestamos/:id - no debe permitir cambiar el estado (400)', async () => {
    const res = await comoBibliotecario.put('/api/prestamos/1').send({ estado: 'DEVUELTO' });
    expect(res.status).toBe(400);
    expect(prismaMock.prestamo.update).not.toHaveBeenCalled();
  });

  test('DELETE /api/prestamos/:id - debe eliminar préstamo (200)', async () => {
    prismaMock.prestamo.delete.mockResolvedValue(prestamo);
    const res = await comoBibliotecario.delete('/api/prestamos/1');
    expect(res.status).toBe(200);
    expect(prismaMock.libro.update).toHaveBeenCalled();
  });

  test('DELETE /api/prestamos/:id - debe retornar 404 si no existe', async () => {
    prismaMock.prestamo.delete.mockRejectedValue(errorPrisma('P2025'));
    const res = await comoBibliotecario.delete('/api/prestamos/1');
    expect(res.status).toBe(404);
  });
});
