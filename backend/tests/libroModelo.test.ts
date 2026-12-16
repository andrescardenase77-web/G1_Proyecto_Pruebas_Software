import { prismaMock } from './ayudantes/prismaMock';
import { errorPrisma } from './ayudantes/http';
import * as libroModelo from '../src/models/libroModelo';

const autor = { id: 1, nombre: 'Homero', nacionalidad: null, sitioWeb: null, anioNacimiento: null };
const libro = {
  id: 1,
  isbn: '9780140449136',
  titulo: 'La Odisea',
  anio: 1999,
  ejemplaresDisponibles: 2
};
const libroConVinculo = { ...libro, autores: [{ libroId: 1, autorId: 1, autor }] };
const nuevo = { isbn: libro.isbn, titulo: libro.titulo, ejemplaresDisponibles: 2, autorIds: [1] };

// Pruebas unitarias del modelo: se llaman las funciones directamente, sin pasar por HTTP
describe('libroModelo', () => {
  describe('listar', () => {
    test('sin filtros consulta todo y entrega los autores sin la tabla intermedia', async () => {
      // Arrange
      prismaMock.libro.findMany.mockResolvedValue([libroConVinculo]);

      // Act
      const resultado = await libroModelo.listar({});

      // Assert
      expect(resultado).toEqual([{ ...libro, autores: [autor] }]);
      expect(prismaMock.libro.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
    });

    test('combina los filtros de autor, ISBN y título', async () => {
      // Arrange
      prismaMock.libro.findMany.mockResolvedValue([]);

      // Act
      await libroModelo.listar({ autorId: 1, isbn: libro.isbn, titulo: 'odisea' });

      // Assert
      expect(prismaMock.libro.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            autores: { some: { autorId: 1 } },
            isbn: libro.isbn,
            titulo: { contains: 'odisea', mode: 'insensitive' }
          }
        })
      );
    });
  });

  describe('buscarPorId', () => {
    test('devuelve el libro con sus autores', async () => {
      // Arrange
      prismaMock.libro.findUnique.mockResolvedValue(libroConVinculo);

      // Act
      const resultado = await libroModelo.buscarPorId(1);

      // Assert
      expect(resultado.autores).toEqual([autor]);
    });

    test('lanza 404 si el libro no existe', async () => {
      // Arrange
      prismaMock.libro.findUnique.mockResolvedValue(null);

      // Act
      const operacion = libroModelo.buscarPorId(99);

      // Assert
      await expect(operacion).rejects.toMatchObject({ estado: 404, message: 'Libro no encontrado' });
    });
  });

  describe('crear', () => {
    test('vincula una sola vez a un autor repetido', async () => {
      // Arrange
      prismaMock.autor.findMany.mockResolvedValue([autor]);
      prismaMock.libro.create.mockResolvedValue(libroConVinculo);

      // Act
      await libroModelo.crear({ ...nuevo, autorIds: [1, 1] });

      // Assert
      expect(prismaMock.libro.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ autores: { create: [{ autorId: 1 }] } }) })
      );
    });

    test('traduce el ISBN duplicado a 409', async () => {
      // Arrange
      prismaMock.autor.findMany.mockResolvedValue([autor]);
      prismaMock.libro.create.mockRejectedValue(errorPrisma('P2002'));

      // Act
      const operacion = libroModelo.crear(nuevo);

      // Assert
      await expect(operacion).rejects.toMatchObject({ estado: 409, message: 'Ya existe un libro con ese ISBN' });
    });
  });

  describe('actualizar', () => {
    test('sin autorIds no toca los autores', async () => {
      // Arrange
      prismaMock.libro.update.mockResolvedValue(libroConVinculo);

      // Act
      await libroModelo.actualizar(1, { titulo: 'Otro título' });

      // Assert
      expect(prismaMock.autor.findMany).not.toHaveBeenCalled();
      expect(prismaMock.libro.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { titulo: 'Otro título' } })
      );
    });

    test('con autorIds reemplaza los vínculos anteriores', async () => {
      // Arrange
      prismaMock.autor.findMany.mockResolvedValue([autor]);
      prismaMock.libro.update.mockResolvedValue(libroConVinculo);

      // Act
      await libroModelo.actualizar(1, { autorIds: [1] });

      // Assert
      expect(prismaMock.libro.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { autores: { deleteMany: {}, create: [{ autor: { connect: { id: 1 } } }] } }
        })
      );
    });

    test.each([
      ['P2002', 409, 'Ya existe un libro con ese ISBN'],
      ['P2025', 404, 'Libro no encontrado para actualizar']
    ])('traduce el error %s de Prisma a %i', async (codigo, estado, mensaje) => {
      // Arrange
      prismaMock.libro.update.mockRejectedValue(errorPrisma(codigo));

      // Act
      const operacion = libroModelo.actualizar(1, { titulo: 'Otro título' });

      // Assert
      await expect(operacion).rejects.toMatchObject({ estado, message: mensaje });
    });
  });

  describe('eliminar', () => {
    test('lanza 404 si el libro no existe', async () => {
      // Arrange
      prismaMock.libro.findUnique.mockResolvedValue(null);

      // Act
      const operacion = libroModelo.eliminar(99);

      // Assert
      await expect(operacion).rejects.toMatchObject({ estado: 404 });
      expect(prismaMock.libro.delete).not.toHaveBeenCalled();
    });

    test.each([
      ['préstamos pendientes', [1], /activos o retrasados/],
      ['historial de préstamos', [0, 3], /historial/]
    ])('lanza 409 si tiene %s', async (_caso, conteos, mensaje) => {
      // Arrange
      prismaMock.libro.findUnique.mockResolvedValue(libro);
      conteos.forEach((conteo) => prismaMock.prestamo.count.mockResolvedValueOnce(conteo));

      // Act
      const operacion = libroModelo.eliminar(1);

      // Assert
      await expect(operacion).rejects.toThrow(mensaje);
      expect(prismaMock.libro.delete).not.toHaveBeenCalled();
    });

    test('elimina y devuelve el libro sin préstamos', async () => {
      // Arrange
      prismaMock.libro.findUnique.mockResolvedValue(libro);
      prismaMock.prestamo.count.mockResolvedValue(0);

      // Act
      const resultado = await libroModelo.eliminar(1);

      // Assert
      expect(resultado).toEqual(libro);
      expect(prismaMock.libro.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});
