import { prismaMock } from './ayudantes/prismaMock';
import { comoBibliotecario, errorPrisma } from './ayudantes/http';
import { esquemaAutor } from '../src/utils/esquemas';

const autor = { id: 1, nombre: 'Nuevo', nacionalidad: null, sitioWeb: null, anioNacimiento: null };

const errores = (datos: unknown) =>
  esquemaAutor.safeParse(datos).error?.issues.map((problema) => problema.message) ?? [];

describe('Validación de Autor', () => {
  test('es válido con datos correctos', () => {
    expect(
      errores({
        nombre: 'Gabriel García Márquez',
        nacionalidad: 'Colombiana',
        sitioWeb: 'https://gabo.com',
        anioNacimiento: 1927
      })
    ).toEqual([]);
  });

  test('falla si no tiene nombre', () => {
    expect(errores({ nacionalidad: 'Peruana' })).toContain('El nombre es obligatorio');
  });

  test('falla si el sitio web no empieza con http:// o https://', () => {
    expect(errores({ nombre: 'Autor', sitioWeb: 'autor.com' })).toContain(
      'El sitio web debe ser una URL válida (http:// o https://)'
    );
  });

  test('falla si el año de nacimiento es futuro', () => {
    expect(errores({ nombre: 'Autor', anioNacimiento: 3000 })).toContain(
      'El año de nacimiento no puede ser futuro'
    );
  });
});

describe('Controlador Autor', () => {
  test('listarAutores responde 200 con la lista de autores', async () => {
    prismaMock.autor.findMany.mockResolvedValue([autor, { ...autor, id: 2 }]);
    const res = await comoBibliotecario.get('/api/autores');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
  });

  test('obtenerAutor responde 400 si el ID no es válido', async () => {
    const res = await comoBibliotecario.get('/api/autores/abc');
    expect(res.status).toBe(400);
  });

  test('obtenerAutor responde 404 si el autor no existe', async () => {
    prismaMock.autor.findUnique.mockResolvedValue(null);
    const res = await comoBibliotecario.get('/api/autores/99');
    expect(res.status).toBe(404);
  });

  test('crearAutor responde 201 cuando se crea el autor', async () => {
    prismaMock.autor.create.mockResolvedValue(autor);
    const res = await comoBibliotecario.post('/api/autores').send({ nombre: 'Nuevo' });
    expect(res.status).toBe(201);
  });

  test('crearAutor responde 409 si el nombre ya existe', async () => {
    prismaMock.autor.create.mockRejectedValue(errorPrisma('P2002'));
    const res = await comoBibliotecario.post('/api/autores').send({ nombre: 'Repetido' });
    expect(res.status).toBe(409);
    expect(res.body.mensaje).toBe('Ya existe un autor con ese nombre');
  });

  test('actualizarAutor responde 200 cuando se actualiza', async () => {
    prismaMock.autor.update.mockResolvedValue({ ...autor, nacionalidad: 'Chilena' });
    const res = await comoBibliotecario.put('/api/autores/1').send({ nacionalidad: 'Chilena' });
    expect(res.status).toBe(200);
  });

  test('eliminarAutor responde 409 si el autor tiene libros', async () => {
    prismaMock.libroAutor.count.mockResolvedValue(1);
    const res = await comoBibliotecario.delete('/api/autores/1');
    expect(res.status).toBe(409);
    expect(prismaMock.autor.delete).not.toHaveBeenCalled();
  });

  test('eliminarAutor responde 200 cuando se elimina', async () => {
    prismaMock.libroAutor.count.mockResolvedValue(0);
    prismaMock.autor.delete.mockResolvedValue(autor);
    const res = await comoBibliotecario.delete('/api/autores/1');
    expect(res.status).toBe(200);
  });
});
