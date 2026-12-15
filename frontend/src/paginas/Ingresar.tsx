import { FormEvent, useState } from 'react';
import { Aviso, Campo } from '../componentes/comunes';
import { useSesion } from '../sesion';

export function Ingresar() {
  const { ingresar } = useSesion();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [errores, setErrores] = useState<{ correo?: string; contrasena?: string }>({});
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const nuevos = {
      correo: correo.trim() ? undefined : 'El correo es obligatorio',
      contrasena: contrasena ? undefined : 'La contraseña es obligatoria'
    };
    setErrores(nuevos);
    setError('');
    if (nuevos.correo || nuevos.contrasena) {
      return;
    }
    setOcupado(true);
    try {
      await ingresar(correo.trim(), contrasena);
    } catch (e) {
      setError((e as Error).message);
      setOcupado(false);
    }
  };

  return (
    <div className="tarjeta mx-auto mt-10 max-w-sm space-y-4">
      <h1>Iniciar sesión</h1>
      <Aviso error={error} />
      <form onSubmit={enviar} noValidate className="space-y-3">
        <Campo etiqueta="Correo" type="email" autoComplete="username" value={correo} error={errores.correo} onChange={(e) => setCorreo(e.target.value)} />
        <Campo etiqueta="Contraseña" type="password" autoComplete="current-password" value={contrasena} error={errores.contrasena} onChange={(e) => setContrasena(e.target.value)} />
        <button type="submit" className="boton w-full" disabled={ocupado}>Ingresar</button>
      </form>
    </div>
  );
}
