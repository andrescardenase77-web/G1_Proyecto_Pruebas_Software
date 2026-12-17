import { APIRequestContext, expect, Page, request, test as base } from '@playwright/test';

const URL_API = 'http://localhost:3000/api';

/** Todo lo que crean las pruebas empieza así. La limpieza solo borra lo que lleve este prefijo. */
export const PREFIJO = '[E2E]';

export interface Cuenta {
  correo: string;
  contrasena: string;
}

export const bibliotecario: Cuenta = {
  correo: process.env.E2E_CORREO ?? 'bibliotecario@biblioteca.edu',
  contrasena: process.env.E2E_CONTRASENA ?? 'Biblioteca123'
};

interface Libro {
  id: number;
  titulo: string;
  ejemplaresDisponibles: number;
  autores: { id: number }[];
}

interface Autor {
  id: number;
  nombre: string;
}

interface Lector extends Cuenta {
  id: number;
  nombre: string;
  sancionado: boolean;
}

interface Prestamo {
  id: number;
  fechaPrestamo: string;
  estado: string;
  libro: { titulo: string };
}

const sufijo = () => Math.random().toString(36).slice(2, 8).toUpperCase();
export const isbnAleatorio = () => '978' + String(Math.floor(Math.random() * 1e10)).padStart(10, '0');

/** Prepara, consulta y borra datos de prueba hablando con el backend real. */
export class Datos {
  private constructor(private api: APIRequestContext) {}

  static async conectar() {
    const anonimo = await request.newContext();
    const respuesta = await anonimo.post(`${URL_API}/autenticacion/iniciar-sesion`, { data: bibliotecario });
    expect(respuesta.ok(), 'No se pudo iniciar sesión como bibliotecario en el backend').toBeTruthy();
    const { datos } = await respuesta.json();
    await anonimo.dispose();
    return new Datos(await request.newContext({ extraHTTPHeaders: { Authorization: `Bearer ${datos.token}` } }));
  }

  cerrar() {
    return this.api.dispose();
  }

  private async pedir<T>(metodo: string, ruta: string, cuerpo?: object): Promise<T> {
    const respuesta = await this.api.fetch(URL_API + ruta, { method: metodo, data: cuerpo });
    expect(respuesta.ok(), `${metodo} ${ruta} respondió ${respuesta.status()}: ${await respuesta.text()}`).toBeTruthy();
    return (await respuesta.json()).datos as T;
  }

  autores = () => this.pedir<Autor[]>('GET', '/autores');
  libros = () => this.pedir<Libro[]>('GET', '/libros');
  libro = (id: number) => this.pedir<Libro>('GET', `/libros/${id}`);
  lector = (id: number) => this.pedir<Omit<Lector, 'contrasena' | 'correo'>>('GET', `/lectores/${id}`);

  crearAutor() {
    return this.pedir<Autor>('POST', '/autores', { nombre: `${PREFIJO} Autor ${sufijo()}` });
  }

  async crearLibro(ejemplares = 2) {
    const autor = await this.crearAutor();
    return this.pedir<Libro>('POST', '/libros', {
      isbn: isbnAleatorio(),
      titulo: `${PREFIJO} Libro ${sufijo()}`,
      ejemplaresDisponibles: ejemplares,
      autorIds: [autor.id]
    });
  }

  async crearLector(): Promise<Lector> {
    const codigo = sufijo();
    const cuenta = { correo: `e2e-${codigo.toLowerCase()}@pruebas.test`, contrasena: `Clave-${codigo}` };
    const ficha = await this.pedir<{ id: number; nombre: string; sancionado: boolean }>('POST', '/lectores', {
      matricula: `E2E-${codigo}`,
      nombre: `${PREFIJO} Lector ${codigo}`,
      correoInstitucional: cuenta.correo,
      contrasena: cuenta.contrasena
    });
    return { ...ficha, ...cuenta };
  }

  crearPrestamo(libro: { id: number }, lector: { id: number }) {
    const enUnaSemana = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    return this.pedir<Prestamo>('POST', '/prestamos', {
      libroId: libro.id,
      lectorId: lector.id,
      fechaDevolucionEstimada: enUnaSemana
    });
  }

  /** Mueve el vencimiento a un segundo después de haberse prestado, para que la devolución sea tardía. */
  async vencer(prestamo: Prestamo) {
    const vence = new Date(prestamo.fechaPrestamo).getTime() + 1000;
    await this.pedir('PUT', `/prestamos/${prestamo.id}`, { fechaDevolucionEstimada: new Date(vence).toISOString() });
    await new Promise((listo) => setTimeout(listo, Math.max(0, vence + 1000 - Date.now())));
  }

  /** Borra todo lo que tenga el prefijo, en el orden que permiten las claves foráneas. */
  async limpiar() {
    const esDePrueba = (texto: string) => texto.startsWith(PREFIJO);

    const prestamos = await this.pedir<Prestamo[]>('GET', '/prestamos');
    for (const p of prestamos.filter((p) => esDePrueba(p.libro.titulo))) {
      await this.pedir('DELETE', `/prestamos/${p.id}`);
    }
    for (const l of (await this.libros()).filter((l) => esDePrueba(l.titulo))) {
      await this.pedir('DELETE', `/libros/${l.id}`);
    }
    for (const a of (await this.autores()).filter((a) => esDePrueba(a.nombre))) {
      await this.pedir('DELETE', `/autores/${a.id}`);
    }
    const lectores = await this.pedir<{ id: number; nombre: string }[]>('GET', '/lectores');
    for (const l of lectores.filter((l) => esDePrueba(l.nombre))) {
      await this.pedir('DELETE', `/lectores/${l.id}`);
    }
  }
}

/**
 * `test` con el accesorio `datos`: limpia antes (por si una corrida anterior se cortó)
 * y limpia después, pase o falle la prueba.
 */
export const test = base.extend<{ datos: Datos }>({
  datos: async ({}, use) => {
    const datos = await Datos.conectar();
    try {
      await datos.limpiar();
      await use(datos);
    } finally {
      await datos.limpiar();
      await datos.cerrar();
    }
  }
});

export { expect };

export async function iniciarSesion(page: Page, cuenta: Cuenta = bibliotecario) {
  await page.goto('/ingresar');
  await page.getByLabel('Correo').fill(cuenta.correo);
  await page.getByLabel('Contraseña').fill(cuenta.contrasena);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('heading', { name: 'Catálogo de libros' })).toBeVisible();
}

/** Registra las peticiones que la página envíe al API desde este momento. */
export function escucharApi(page: Page) {
  const peticiones: string[] = [];
  page.on('request', (p) => {
    if (p.url().startsWith(URL_API) && p.method() !== 'OPTIONS') {
      peticiones.push(`${p.method()} ${p.url()}`);
    }
  });
  return peticiones;
}

/** Navega por el menú, sin recargar la página. */
export const irA = (page: Page, nombre: string) =>
  page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: nombre, exact: true }).click();
