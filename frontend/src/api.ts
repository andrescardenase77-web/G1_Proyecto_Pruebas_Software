const URL_API = import.meta.env.VITE_URL_API ?? 'http://localhost:3000/api';

export const CLAVE_SESION = 'biblioteca.sesion';
export const EVENTO_SESION_EXPIRADA = 'sesion-expirada';

export interface Respuesta<T> {
  exito: boolean;
  datos: T;
  mensaje?: string;
}

const leerToken = (): string | null => {
  const guardada = sessionStorage.getItem(CLAVE_SESION);
  return guardada ? JSON.parse(guardada).token : null;
};

export async function pedir<T>(ruta: string, metodo = 'GET', cuerpo?: unknown): Promise<Respuesta<T>> {
  const token = leerToken();
  let respuesta: Response;
  try {
    respuesta = await fetch(URL_API + ruta, {
      method: metodo,
      headers: {
        ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor');
  }

  const contenido = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    // Con un token presente, un 401 significa que la sesión dejó de ser válida
    if (respuesta.status === 401 && token) {
      window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
    }
    throw new Error(contenido?.mensaje ?? 'Ocurrió un error inesperado');
  }
  return contenido;
}
