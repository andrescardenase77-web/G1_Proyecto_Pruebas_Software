import { useCallback, useEffect, useState } from 'react';
import { pedir } from '../api';

export function useLista<T>(ruta: string) {
  const [datos, setDatos] = useState<T[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    // Se ignora la respuesta si mientras tanto cambió la consulta
    let vigente = true;
    pedir<T[]>(ruta)
      .then((r) => {
        if (vigente) {
          setDatos(r.datos);
          setError('');
        }
      })
      .catch((e: Error) => vigente && setError(e.message))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, [ruta, version]);

  return { datos, cargando, error, recargar: useCallback(() => setVersion((v) => v + 1), []) };
}

/** Ejecuta una operación de escritura y conserva su mensaje de éxito o de error. */
export function useAccion() {
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const ejecutar = async (operacion: () => Promise<{ mensaje?: string }>): Promise<boolean> => {
    setError('');
    setExito('');
    setOcupado(true);
    try {
      const respuesta = await operacion();
      setExito(respuesta.mensaje ?? 'Operación realizada');
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setOcupado(false);
    }
  };

  return { error, exito, ocupado, ejecutar, setError };
}
