export type Rol = 'BIBLIOTECARIO' | 'LECTOR';
export type EstadoPrestamo = 'ACTIVO' | 'RETRASADO' | 'DEVUELTO';

export interface Usuario {
  id: number;
  correo: string;
  nombre: string;
  rol: Rol;
  lectorId: number | null;
}

export interface Autor {
  id: number;
  nombre: string;
  nacionalidad: string | null;
  sitioWeb: string | null;
  anioNacimiento: number | null;
}

export interface Libro {
  id: number;
  isbn: string;
  titulo: string;
  anio: number | null;
  ejemplaresDisponibles: number;
  autores: Autor[];
}

export interface Lector {
  id: number;
  matricula: string;
  nombre: string;
  gradoCurso: string | null;
  correoInstitucional: string;
  sancionado: boolean;
}

export interface Prestamo {
  id: number;
  fechaPrestamo: string;
  fechaDevolucionEstimada: string;
  estado: EstadoPrestamo;
  libro: Pick<Libro, 'id' | 'titulo' | 'isbn'>;
  lector: Pick<Lector, 'id' | 'nombre' | 'matricula'>;
}
