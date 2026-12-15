import { prismaMock } from './ayudantes/prismaMock';
import { comoBibliotecario } from './ayudantes/http';

const libro = {
  id: 1,
  isbn: '9780140449136',
  titulo: 'La Odisea',
  anio: 1999,
  ejemplaresDisponibles: 2
};
const nuevo = { isbn: '9780140449136', titulo: 'La Odisea', anio: 1999, autorIds: [1] };

describe('Pruebas Unitarias - Módulo de Libros (/api/libros)', () => {
  test('1. GET /api/libros debe fallar con 400 si el filtro autorId tiene formato inválido', async () => {
    const res = await comoBibliotecario.get('/api/libros?autorId=id-no-valido');
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('exito', false);
    expect(res.body.mensaje).toMatch(/inválido/i);
  });

  test('2. POST /api/libros debe fallar con 400 si el cuerpo de la petición está vacío', async () => {
    const res = await comoBibliotecario.post('/api/libros').send({});
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('exito', false);
  });

  test.each([
    ['3. falta el título', { isbn: '9780140449137', titulo: undefined }, /título/i],
    ['4. el ISBN tiene un formato inválido', { isbn: 'isbn-invalido-123' }, /ISBN/i],
    ['5. el autor tiene formato inválido', { autorIds: ['id-autor-no-valido'] }, /formato inválido/i],
    ['6. el año de publicación es futuro', { anio: 2099 }, /año|futuro/i]
  ])('POST /api/libros debe fallar con 400 si %s', async (_caso, cambios, mensaje) => {
    const res = await comoBibliotecario.post('/api/libros').send({ ...nuevo, ...cambios });
    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('exito', false);
    expect(res.body.mensaje).toMatch(mensaje);
    expect(prismaMock.libro.create).not.toHaveBeenCalled();
  });

  test.each([
    ['7. tiene formato inválido', 'id-formato-incorrecto'],
    ['8. no es un entero positivo', '-12345'],
    ['9. contiene caracteres especiales', '@id-invalido!']
  ])('GET /api/libros/:id debe fallar con 400 si el ID %s', async (_caso, id) => {
    const res = await comoBibliotecario.get(`/api/libros/${id}`);
    expect(res.statusCode).toBe(400);
    expect(res.body.mensaje).toMatch(/formato inválido/i);
  });

  test('10. PUT /api/libros/:id debe fallar con 400 si el ID enviado tiene formato inválido', async () => {
    const res = await comoBibliotecario
      .put('/api/libros/id-invalido-actualizar')
      .send({ titulo: 'Intento Actualización' });
    expect(res.statusCode).toBe(400);
    expect(res.body.mensaje).toMatch(/formato inválido/i);
  });

  test('11. DELETE /api/libros/:id debe fallar con 400 si el ID enviado tiene formato inválido', async () => {
    const res = await comoBibliotecario.delete('/api/libros/id-invalido-eliminar');
    expect(res.statusCode).toBe(400);
    expect(res.body.mensaje).toMatch(/formato inválido/i);
  });

  test('12. POST /api/libros debe responder 404 si el autor no existe', async () => {
    prismaMock.autor.findMany.mockResolvedValue([]);
    const res = await comoBibliotecario.post('/api/libros').send(nuevo);
    expect(res.statusCode).toBe(404);
    expect(res.body.mensaje).toBe('El autor especificado no existe');
  });

  test('13. POST /api/libros debe registrar el libro (201)', async () => {
    prismaMock.autor.findMany.mockResolvedValue([{ id: 1 } as never]);
    prismaMock.libro.create.mockResolvedValue(libro);
    const res = await comoBibliotecario.post('/api/libros').send(nuevo);
    expect(res.statusCode).toBe(201);
    expect(res.body.datos.autores).toEqual([]);
  });

  test('14. DELETE /api/libros/:id debe responder 409 si tiene préstamos pendientes', async () => {
    prismaMock.libro.findUnique.mockResolvedValue(libro);
    prismaMock.prestamo.count.mockResolvedValue(1);
    const res = await comoBibliotecario.delete('/api/libros/1');
    expect(res.statusCode).toBe(409);
    expect(prismaMock.libro.delete).not.toHaveBeenCalled();
  });
});
