import { FormEvent, useState } from 'react';
import { pedir } from '../api';
import { Aviso, Campo, Pagina } from '../componentes/comunes';
import { Autor } from '../tipos';
import { useAccion, useLista } from '../utiles/useDatos';

const VACIO = { nombre: '', nacionalidad: '', sitioWeb: '', anioNacimiento: '' };

export function Autores() {
  const autores = useLista<Autor>('/autores');
  const accion = useAccion();
  const [editando, setEditando] = useState<number | null>(null);
  const [v, setV] = useState(VACIO);
  const [errorNombre, setErrorNombre] = useState('');

  const limpiar = () => {
    setEditando(null);
    setV(VACIO);
    setErrorNombre('');
  };

  const editar = (a: Autor) => {
    setEditando(a.id);
    setErrorNombre('');
    setV({
      nombre: a.nombre,
      nacionalidad: a.nacionalidad ?? '',
      sitioWeb: a.sitioWeb ?? '',
      anioNacimiento: String(a.anioNacimiento ?? '')
    });
  };

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (!v.nombre.trim()) {
      setErrorNombre('El nombre es obligatorio');
      return;
    }
    setErrorNombre('');
    const cuerpo = {
      nombre: v.nombre,
      nacionalidad: v.nacionalidad || null,
      sitioWeb: v.sitioWeb || null,
      anioNacimiento: v.anioNacimiento ? Number(v.anioNacimiento) : null
    };
    const ok = await accion.ejecutar(() =>
      pedir(editando ? `/autores/${editando}` : '/autores', editando ? 'PUT' : 'POST', cuerpo)
    );
    if (ok) {
      limpiar();
      autores.recargar();
    }
  };

  const eliminar = async (a: Autor) => {
    if (window.confirm(`¿Eliminar al autor "${a.nombre}"?`)) {
      if (await accion.ejecutar(() => pedir(`/autores/${a.id}`, 'DELETE'))) {
        autores.recargar();
      }
    }
  };

  const titulo = editando ? 'Editar autor' : 'Nuevo autor';

  return (
    <Pagina titulo="Autores">
      <Aviso error={autores.error || accion.error} exito={accion.exito} />
      <form onSubmit={enviar} noValidate aria-label={titulo} className="tarjeta grid gap-3 sm:grid-cols-2">
        <h2 className="sm:col-span-2">{titulo}</h2>
        <Campo etiqueta="Nombre" value={v.nombre} error={errorNombre} onChange={(e) => setV({ ...v, nombre: e.target.value })} />
        <Campo etiqueta="Nacionalidad" value={v.nacionalidad} onChange={(e) => setV({ ...v, nacionalidad: e.target.value })} />
        <Campo etiqueta="Sitio web" type="url" value={v.sitioWeb} onChange={(e) => setV({ ...v, sitioWeb: e.target.value })} />
        <Campo etiqueta="Año de nacimiento" type="number" value={v.anioNacimiento} onChange={(e) => setV({ ...v, anioNacimiento: e.target.value })} />
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" className="boton" disabled={accion.ocupado}>Guardar autor</button>
          {editando && <button type="button" className="boton-secundario" onClick={limpiar}>Cancelar</button>}
        </div>
      </form>
      <table>
        <thead>
          <tr><th>Nombre</th><th>Nacionalidad</th><th>Nacimiento</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {autores.datos.map((a) => (
            <tr key={a.id}>
              <td>{a.nombre}</td>
              <td>{a.nacionalidad ?? '—'}</td>
              <td>{a.anioNacimiento ?? '—'}</td>
              <td className="space-x-2">
                <button type="button" className="boton-secundario" aria-label={`Editar ${a.nombre}`} onClick={() => editar(a)}>Editar</button>
                <button type="button" className="boton-peligro" aria-label={`Eliminar ${a.nombre}`} onClick={() => eliminar(a)}>Eliminar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Pagina>
  );
}
