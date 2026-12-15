import { FormEvent, useState } from 'react';
import { pedir } from '../api';
import { Aviso, Campo, Pagina } from '../componentes/comunes';
import { useSesion } from '../sesion';
import { Autor, Libro } from '../tipos';
import { useAccion, useLista } from '../utiles/useDatos';

const VACIO = { isbn: '', titulo: '', anio: '', ejemplares: '1', autorIds: [] as number[] };

export function Libros() {
  const esBibliotecario = useSesion().usuario?.rol === 'BIBLIOTECARIO';
  const [busqueda, setBusqueda] = useState('');
  const libros = useLista<Libro>(`/libros${busqueda ? `?titulo=${encodeURIComponent(busqueda)}` : ''}`);
  const accion = useAccion();
  const [editando, setEditando] = useState<number | null>(null);
  const [formulario, setFormulario] = useState<typeof VACIO | null>(null);

  const abrir = (libro?: Libro) => {
    setEditando(libro?.id ?? null);
    setFormulario(
      libro
        ? {
            isbn: libro.isbn,
            titulo: libro.titulo,
            anio: String(libro.anio ?? ''),
            ejemplares: String(libro.ejemplaresDisponibles),
            autorIds: libro.autores.map((a) => a.id)
          }
        : VACIO
    );
  };

  const eliminar = async (libro: Libro) => {
    if (window.confirm(`¿Eliminar el libro "${libro.titulo}"?`)) {
      if (await accion.ejecutar(() => pedir(`/libros/${libro.id}`, 'DELETE'))) {
        libros.recargar();
      }
    }
  };

  return (
    <Pagina titulo="Catálogo de libros">
      <Aviso error={libros.error || accion.error} exito={accion.exito} />
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-60 flex-1">
          <Campo etiqueta="Buscar por título" type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        </div>
        {esBibliotecario && <button type="button" className="boton" onClick={() => abrir()}>Nuevo libro</button>}
      </div>

      {formulario && (
        <FormularioLibro
          key={editando ?? 'nuevo'}
          inicial={formulario}
          titulo={editando ? 'Editar libro' : 'Nuevo libro'}
          ocupado={accion.ocupado}
          cancelar={() => setFormulario(null)}
          guardar={async (cuerpo) => {
            const ok = await accion.ejecutar(() =>
              pedir(editando ? `/libros/${editando}` : '/libros', editando ? 'PUT' : 'POST', cuerpo)
            );
            if (ok) {
              setFormulario(null);
              libros.recargar();
            }
          }}
        />
      )}

      {libros.cargando ? (
        <p>Cargando…</p>
      ) : libros.datos.length === 0 ? (
        <p>No hay libros para mostrar.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Título</th><th>Autores</th><th>ISBN</th><th>Año</th><th>Disponibles</th>
              {esBibliotecario && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {libros.datos.map((libro) => (
              <tr key={libro.id}>
                <td>{libro.titulo}</td>
                <td>{libro.autores.map((a) => a.nombre).join(', ')}</td>
                <td>{libro.isbn}</td>
                <td>{libro.anio ?? '—'}</td>
                <td>{libro.ejemplaresDisponibles}</td>
                {esBibliotecario && (
                  <td className="space-x-2">
                    <button type="button" className="boton-secundario" aria-label={`Editar ${libro.titulo}`} onClick={() => abrir(libro)}>Editar</button>
                    <button type="button" className="boton-peligro" aria-label={`Eliminar ${libro.titulo}`} onClick={() => eliminar(libro)}>Eliminar</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Pagina>
  );
}

interface PropsFormulario {
  inicial: typeof VACIO;
  titulo: string;
  ocupado: boolean;
  guardar: (cuerpo: unknown) => void;
  cancelar: () => void;
}

function FormularioLibro({ inicial, titulo, ocupado, guardar, cancelar }: PropsFormulario) {
  const autores = useLista<Autor>('/autores');
  const [v, setV] = useState(inicial);
  const [errores, setErrores] = useState<Record<string, string>>({});

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    const nuevos: Record<string, string> = {};
    if (!v.isbn.trim()) nuevos.isbn = 'El ISBN es obligatorio';
    if (!v.titulo.trim()) nuevos.titulo = 'El título es obligatorio';
    if (v.ejemplares === '' || Number(v.ejemplares) < 0) nuevos.ejemplares = 'Indique cuántos ejemplares hay (0 o más)';
    if (v.autorIds.length === 0) nuevos.autores = 'Seleccione al menos un autor';
    setErrores(nuevos);
    if (Object.keys(nuevos).length === 0) {
      guardar({
        isbn: v.isbn,
        titulo: v.titulo,
        anio: v.anio ? Number(v.anio) : null,
        ejemplaresDisponibles: Number(v.ejemplares),
        autorIds: v.autorIds
      });
    }
  };

  const alternar = (id: number) =>
    setV({ ...v, autorIds: v.autorIds.includes(id) ? v.autorIds.filter((a) => a !== id) : [...v.autorIds, id] });

  return (
    <form onSubmit={enviar} noValidate aria-label={titulo} className="tarjeta grid gap-3 sm:grid-cols-2">
      <h2 className="sm:col-span-2">{titulo}</h2>
      <Campo etiqueta="ISBN" value={v.isbn} error={errores.isbn} onChange={(e) => setV({ ...v, isbn: e.target.value })} />
      <Campo etiqueta="Título" value={v.titulo} error={errores.titulo} onChange={(e) => setV({ ...v, titulo: e.target.value })} />
      <Campo etiqueta="Año de publicación" type="number" value={v.anio} onChange={(e) => setV({ ...v, anio: e.target.value })} />
      <Campo etiqueta="Ejemplares disponibles" type="number" min={0} value={v.ejemplares} error={errores.ejemplares} onChange={(e) => setV({ ...v, ejemplares: e.target.value })} />
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-medium">Autores</legend>
        {autores.datos.map((a) => (
          <label key={a.id} htmlFor={`autor-${a.id}`} className="mr-4 inline-flex items-center gap-1">
            <input id={`autor-${a.id}`} type="checkbox" checked={v.autorIds.includes(a.id)} onChange={() => alternar(a.id)} />
            {a.nombre}
          </label>
        ))}
        {errores.autores && <p role="alert" className="text-sm text-red-700">{errores.autores}</p>}
      </fieldset>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className="boton" disabled={ocupado}>Guardar libro</button>
        <button type="button" className="boton-secundario" onClick={cancelar}>Cancelar</button>
      </div>
    </form>
  );
}
