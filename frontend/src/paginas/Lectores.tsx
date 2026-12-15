import { FormEvent, useState } from 'react';
import { pedir } from '../api';
import { Aviso, Campo, Pagina } from '../componentes/comunes';
import { Lector } from '../tipos';
import { useAccion, useLista } from '../utiles/useDatos';

const VACIO = { matricula: '', nombre: '', correo: '', grado: '', contrasena: '' };

export function Lectores() {
  const lectores = useLista<Lector>('/lectores');
  const accion = useAccion();
  const [editando, setEditando] = useState<number | null>(null);
  const [v, setV] = useState(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});

  const limpiar = () => {
    setEditando(null);
    setV(VACIO);
    setErrores({});
  };

  const editar = (l: Lector) => {
    setEditando(l.id);
    setErrores({});
    setV({ matricula: l.matricula, nombre: l.nombre, correo: l.correoInstitucional, grado: l.gradoCurso ?? '', contrasena: '' });
  };

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const nuevos: Record<string, string> = {};
    if (!v.matricula.trim()) nuevos.matricula = 'La matrícula es obligatoria';
    if (!v.nombre.trim()) nuevos.nombre = 'El nombre es obligatorio';
    if (!v.correo.trim()) nuevos.correo = 'El correo institucional es obligatorio';
    if (v.contrasena && v.contrasena.length < 8) nuevos.contrasena = 'La contraseña debe tener al menos 8 caracteres';
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      return;
    }
    const cuerpo = {
      matricula: v.matricula,
      nombre: v.nombre,
      correoInstitucional: v.correo,
      gradoCurso: v.grado || null,
      ...(!editando && v.contrasena ? { contrasena: v.contrasena } : {})
    };
    const ok = await accion.ejecutar(() =>
      pedir(editando ? `/lectores/${editando}` : '/lectores', editando ? 'PUT' : 'POST', cuerpo)
    );
    if (ok) {
      limpiar();
      lectores.recargar();
    }
  };

  const operar = async (ruta: string, metodo: string, cuerpo?: unknown) => {
    if (await accion.ejecutar(() => pedir(ruta, metodo, cuerpo))) {
      lectores.recargar();
    }
  };

  const titulo = editando ? 'Editar lector' : 'Nuevo lector';

  return (
    <Pagina titulo="Lectores">
      <Aviso error={lectores.error || accion.error} exito={accion.exito} />
      <form onSubmit={enviar} noValidate aria-label={titulo} className="tarjeta grid gap-3 sm:grid-cols-2">
        <h2 className="sm:col-span-2">{titulo}</h2>
        <Campo etiqueta="Matrícula" value={v.matricula} error={errores.matricula} onChange={(e) => setV({ ...v, matricula: e.target.value })} />
        <Campo etiqueta="Nombre completo" value={v.nombre} error={errores.nombre} onChange={(e) => setV({ ...v, nombre: e.target.value })} />
        <Campo etiqueta="Correo institucional" type="email" value={v.correo} error={errores.correo} onChange={(e) => setV({ ...v, correo: e.target.value })} />
        <Campo etiqueta="Grado o curso" value={v.grado} onChange={(e) => setV({ ...v, grado: e.target.value })} />
        {!editando && (
          <Campo etiqueta="Contraseña de acceso (opcional)" type="password" autoComplete="new-password" value={v.contrasena} error={errores.contrasena} onChange={(e) => setV({ ...v, contrasena: e.target.value })} />
        )}
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" className="boton" disabled={accion.ocupado}>Guardar lector</button>
          {editando && <button type="button" className="boton-secundario" onClick={limpiar}>Cancelar</button>}
        </div>
      </form>
      <table>
        <thead>
          <tr><th>Matrícula</th><th>Nombre</th><th>Correo</th><th>Estado</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {lectores.datos.map((l) => (
            <tr key={l.id}>
              <td>{l.matricula}</td>
              <td>{l.nombre}</td>
              <td>{l.correoInstitucional}</td>
              <td>{l.sancionado ? 'Sancionado' : 'Habilitado'}</td>
              <td className="space-x-2">
                <button type="button" className="boton-secundario" aria-label={`Editar ${l.nombre}`} onClick={() => editar(l)}>Editar</button>
                <button type="button" className="boton-secundario" aria-label={`${l.sancionado ? 'Levantar sanción a' : 'Sancionar a'} ${l.nombre}`} onClick={() => operar(`/lectores/${l.id}/sancion`, 'PATCH', { sancionado: !l.sancionado })}>
                  {l.sancionado ? 'Levantar sanción' : 'Sancionar'}
                </button>
                <button type="button" className="boton-peligro" aria-label={`Eliminar ${l.nombre}`} onClick={() => window.confirm(`¿Eliminar al lector "${l.nombre}"?`) && operar(`/lectores/${l.id}`, 'DELETE')}>Eliminar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Pagina>
  );
}
