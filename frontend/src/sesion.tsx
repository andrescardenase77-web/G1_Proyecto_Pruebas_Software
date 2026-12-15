import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { CLAVE_SESION, EVENTO_SESION_EXPIRADA, pedir } from './api';
import { Usuario } from './tipos';

interface Sesion {
  token: string;
  usuario: Usuario;
}

interface Contexto {
  usuario: Usuario | null;
  ingresar: (correo: string, contrasena: string) => Promise<void>;
  salir: () => void;
}

const ContextoSesion = createContext<Contexto | null>(null);

const leer = (): Sesion | null => {
  const guardada = sessionStorage.getItem(CLAVE_SESION);
  return guardada ? JSON.parse(guardada) : null;
};

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion | null>(leer);

  const salir = () => {
    sessionStorage.removeItem(CLAVE_SESION);
    setSesion(null);
  };

  const ingresar = async (correo: string, contrasena: string) => {
    const { datos } = await pedir<Sesion>('/autenticacion/iniciar-sesion', 'POST', { correo, contrasena });
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(datos));
    setSesion(datos);
  };

  useEffect(() => {
    window.addEventListener(EVENTO_SESION_EXPIRADA, salir);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, salir);
  }, []);

  return (
    <ContextoSesion.Provider value={{ usuario: sesion?.usuario ?? null, ingresar, salir }}>
      {children}
    </ContextoSesion.Provider>
  );
}

export const useSesion = () => useContext(ContextoSesion)!;
