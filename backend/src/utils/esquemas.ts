import { EstadoPrestamo } from '@prisma/client';
import { z } from 'zod';
import { ID_MAXIMO } from './parsearId';

z.config(z.locales.es());

const texto = (campo: string, mensajeObligatorio: string) =>
  z
    .string({
      error: (problema) =>
        problema.input === undefined ? mensajeObligatorio : `${campo} debe ser texto`
    })
    .trim();

const textoObligatorio = (campo: string, mensajeObligatorio: string, maximo: number) =>
  texto(campo, mensajeObligatorio)
    .min(1, mensajeObligatorio)
    .max(maximo, `${campo} no puede exceder los ${maximo} caracteres`);

const textoOpcional = (campo: string, maximo: number) =>
  texto(campo, `${campo} debe ser texto`)
    .max(maximo, `${campo} no puede exceder los ${maximo} caracteres`)
    .nullish();

const entero = (mensaje: string) => z.number({ error: mensaje }).int(mensaje);

const id = (mensaje: string) => entero(mensaje).positive(mensaje).max(ID_MAXIMO, mensaje);

const anioNoFuturo = (mensajeEntero: string, mensajeFuturo: string) =>
  entero(mensajeEntero)
    .refine((anio) => anio <= new Date().getFullYear(), mensajeFuturo)
    .nullish();

const correo = (mensajeObligatorio: string, mensajeFormato: string) =>
  textoObligatorio('El correo', mensajeObligatorio, 100)
    .regex(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, mensajeFormato)
    .toLowerCase();

// Una fecha sin hora (AAAA-MM-DD) vence al final de ese día en la hora local del servidor
const fecha = z
  .union([z.iso.date(), z.iso.datetime({ offset: true })], {
    error: (problema) =>
      problema.input === undefined
        ? 'La fecha estimada de devolución es obligatoria'
        : 'La fecha estimada de devolución no tiene un formato válido'
  })
  .transform((valor) => new Date(valor.length === 10 ? `${valor}T23:59:59.999` : valor));

export const esquemaInicioSesion = z.strictObject({
  correo: correo('El correo es obligatorio', 'Formato de correo inválido'),
  contrasena: z
    .string({ error: 'La contraseña es obligatoria' })
    .min(1, 'La contraseña es obligatoria')
});

export const esquemaAutor = z.strictObject({
  nombre: texto('El nombre', 'El nombre es obligatorio')
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(100, 'El nombre no puede superar 100 caracteres'),
  nacionalidad: textoOpcional('La nacionalidad', 50),
  sitioWeb: texto('El sitio web', 'El sitio web debe ser texto')
    .max(150, 'El sitio web no puede superar 150 caracteres')
    // el punto se separa de los demás caracteres para evitar backtracking (regla de SonarQube)
    .regex(
      /^https?:\/\/[^\s.]+(?:\.[^\s.]+)+$/,
      'El sitio web debe ser una URL válida (http:// o https://)'
    )
    .nullish(),
  anioNacimiento: anioNoFuturo(
    'El año de nacimiento debe ser un número entero',
    'El año de nacimiento no puede ser futuro'
  )
});

export const esquemaLibro = z.strictObject({
  isbn: textoObligatorio('El ISBN', 'El ISBN es obligatorio', 20).refine(
    (valor) => /^(\d{10}|\d{13}|\d{9}[\dXx])$/.test(valor.replace(/[-\s]/g, '')),
    'El ISBN debe tener 10 o 13 dígitos y máximo 20 caracteres'
  ),
  titulo: textoObligatorio('El título', 'El título es obligatorio', 150),
  anio: anioNoFuturo(
    'El año debe ser un número entero',
    'El año debe ser un número entero y no puede ser un año futuro'
  ),
  ejemplaresDisponibles: entero('Los ejemplares disponibles deben ser un número entero')
    .min(0, 'Los ejemplares disponibles deben ser mayores o iguales a 0')
    .max(ID_MAXIMO, 'La cantidad de ejemplares es demasiado grande')
    .optional(),
  autorIds: z
    .array(id('ID de autor con formato inválido'), {
      error: 'El autor es obligatorio y debe contener al menos un autor'
    })
    .min(1, 'El autor es obligatorio y debe contener al menos un autor')
});

export const esquemaLector = z.strictObject({
  matricula: textoObligatorio('La matrícula', 'La matrícula es obligatoria', 20).toUpperCase(),
  nombre: textoObligatorio('El nombre', 'El nombre es obligatorio', 100),
  gradoCurso: textoOpcional('El grado o curso', 50),
  correoInstitucional: correo(
    'El correo institucional es obligatorio',
    'Formato de correo institucional inválido'
  ),
  sancionado: z.boolean({ error: 'El campo \'sancionado\' debe ser booleano (true o false)' }).optional()
});

export const esquemaNuevoLector = esquemaLector.extend({
  contrasena: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'La contraseña no puede exceder los 72 caracteres')
    .optional()
});

export const esquemaSancion = z.strictObject({
  sancionado: z.boolean({ error: 'El campo \'sancionado\' debe ser booleano (true o false)' })
});

const observaciones = z
  .string()
  .trim()
  .max(500, 'Las observaciones no pueden exceder los 500 caracteres');

export const esquemaNuevoPrestamo = z.strictObject({
  libroId: id('ID de libro con formato inválido'),
  lectorId: id('ID de lector con formato inválido'),
  fechaDevolucionEstimada: fecha.refine(
    (valor) => valor > new Date(),
    'La fecha de devolución estimada debe ser estrictamente posterior a la fecha actual'
  ),
  observaciones: observaciones.optional()
});

export const esquemaCambiosPrestamo = z.strictObject({
  fechaDevolucionEstimada: fecha.optional(),
  observaciones: observaciones.optional()
});

export const esquemaFiltroLibros = z.object({
  autorId: z.string().optional(),
  isbn: z.string().trim().optional(),
  titulo: z.string().trim().optional()
});

export const esquemaFiltroLectores = z.object({
  sancionado: z.enum(['true', 'false']).optional(),
  gradoCurso: z.string().trim().optional()
});

export const esquemaFiltroPrestamos = z.object({
  estado: z.enum(EstadoPrestamo).optional()
});

export type DatosAutor = z.infer<typeof esquemaAutor>;
export type DatosLibro = z.infer<typeof esquemaLibro>;
export type DatosLector = z.infer<typeof esquemaLector>;
export type DatosNuevoLector = z.infer<typeof esquemaNuevoLector>;
export type DatosNuevoPrestamo = z.infer<typeof esquemaNuevoPrestamo>;
export type CambiosPrestamo = z.infer<typeof esquemaCambiosPrestamo>;
