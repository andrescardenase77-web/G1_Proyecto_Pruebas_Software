import { expect, Page, Request } from '@playwright/test';

export const bibliotecario = { id: 1, correo: 'bibliotecario@biblioteca.edu', nombre: 'Bibliotecario Principal', rol: 'BIBLIOTECARIO', lectorId: null as number | null };
export const lector = { id: 2, correo: 'ana@colegio.edu', nombre: 'Ana Díaz', rol: 'LECTOR', lectorId: 1 as number | null };

export const autor = { id: 1, nombre: 'Gabriel García Márquez', nacionalidad: 'Colombiana', sitioWeb: null, anioNacimiento: 1927 };
export const libro = { id: 1, isbn: '9780307474728', titulo: 'Cien años de soledad', anio: 1967, ejemplaresDisponibles: 3, autores: [autor] };
export const ficha = { id: 1, matricula: 'LEC001', nombre: 'Ana Díaz', gradoCurso: 'Décimo A', correoInstitucional: 'ana@colegio.edu', sancionado: false };
export const prestamo = {
  id: 1,
  fechaPrestamo: '2026-12-01T15:00:00.000Z',
  fechaDevolucionEstimada: '2026-12-20T15:00:00.000Z',
  estado: 'ACTIVO',
  libro: { id: 1, titulo: libro.titulo, isbn: libro.isbn },
  lector: { id: 1, nombre: ficha.nombre, matricula: ficha.matricula }
};

interface Simulada {
  estado?: number;
  cuerpo: object;
}

type Rutas = Record<string, Simulada | (() => Simulada)>;

export const exito = (datos: unknown, mensaje?: string, estado = 200): Simulada => ({
  estado,
  cuerpo: { exito: true, datos, mensaje }
});

export const fallo = (estado: number, mensaje: string): Simulada => ({ estado, cuerpo: { exito: false, mensaje } });

const predeterminadas: Rutas = {
  'GET /libros': exito([libro]),
  'GET /autores': exito([autor]),
  'GET /lectores': exito([ficha]),
  'GET /prestamos': exito([prestamo]),
  'GET /prestamos/mis-prestamos': exito([prestamo])
};

/**
 * Simula el API completo: ninguna prueba depende del backend ni de la base de datos.
 * Las claves tienen la forma "MÉTODO /ruta". Devuelve las peticiones recibidas.
 */
export async function simularApi(page: Page, rutas: Rutas = {}) {
  const peticiones: Request[] = [];
  const todas = { ...predeterminadas, ...rutas };

  await page.route('http://localhost:3000/api/**', async (ruta) => {
    const peticion = ruta.request();
    const cabeceras = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE'
    };
    if (peticion.method() === 'OPTIONS') {
      return ruta.fulfill({ status: 204, headers: cabeceras });
    }
    peticiones.push(peticion);
    const camino = new URL(peticion.url()).pathname.replace('/api', '');
    const definida = todas[`${peticion.method()} ${camino}`] ?? fallo(404, 'Ruta sin simular');
    const { estado = 200, cuerpo } = typeof definida === 'function' ? definida() : definida;
    await ruta.fulfill({ status: estado, headers: cabeceras, json: cuerpo });
  });

  return peticiones;
}

export async function iniciarSesion(page: Page, usuario = bibliotecario, rutas: Rutas = {}) {
  const peticiones = await simularApi(page, {
    'POST /autenticacion/iniciar-sesion': exito({ token: 'token-de-prueba', usuario }),
    ...rutas
  });
  await page.goto('/ingresar');
  await page.getByLabel('Correo').fill(usuario.correo);
  await page.getByLabel('Contraseña').fill('Clave12345');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('heading', { name: 'Catálogo de libros' })).toBeVisible();
  return peticiones;
}

/** Navega por el menú, sin recargar la página. */
export const irA = (page: Page, nombre: string) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: nombre, exact: true }).click();
