import { FormEvent, useState } from 'react';
import { pedir } from '../api';
import { Aviso, Campo, Pagina } from '../componentes/comunes';
import { TablaPrestamos } from '../componentes/TablaPrestamos';
import { Lector, Libro, Prestamo } from '../tipos';
import { useAccion, useLista } from '../utiles/useDatos';

const VACIO = { lectorId: '', libroId: '', fecha: '' };

export function Prestamos() {
  const [soloRetrasados, setSoloRetrasados] = useState(false);
  const prestamos = useLista<Prestamo>(soloRetrasados ? '/prestamos/retrasados' : '/prestamos');
  const libros = useLista<Libro>('/libros');
  const lectores = useLista<Lector>('/lectores');
  const accion = useAccion();
  const [v, setV] = useState(VACIO);
  const [errores, setErrores] = useState<Record<string, string>>({});

  const recargar = () => {
    prestamos.recargar();
    libros.recargar();
    lectores.recargar();
  };

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const nuevos: Record<string, string> = {};
    if (!v.lectorId) nuevos.lector = 'Seleccione un lector';
    if (!v.libroId) nuevos.libro = 'Seleccione un libro';
    if (!v.fecha) nuevos.fecha = 'La fecha de devolución es obligatoria';
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      return;
    }
    const ok = await accion.ejecutar(() =>
      pedir('/prestamos', 'POST', {
        lectorId: Number(v.lectorId),
        libroId: Number(v.libroId),
        fechaDevolucionEstimada: v.fecha
      })
    );
    if (ok) {
      setV(VACIO);
      recargar();
    }
  };

  const devolver = async (p: Prestamo) => {
    const ok = await accion.ejecutar(async () => {
      const r = await pedir<{ detalle: string }>(`/prestamos/${p.id}/devolucion`, 'POST');
      return { mensaje: `${r.mensaje}. ${r.datos.detalle}` };
    });
    if (ok) {
      recargar();
    }
  };

  return (
    <Pagina titulo="Préstamos">
      <Aviso error={prestamos.error || libros.error || lectores.error || accion.error} exito={accion.exito} />
      <form onSubmit={enviar} noValidate aria-label="Nuevo préstamo" className="tarjeta grid gap-3 sm:grid-cols-3">
        <h2 className="sm:col-span-3">Nuevo préstamo</h2>
        <Selector id="lector" etiqueta="Lector" valor={v.lectorId} error={errores.lector} cambiar={(lectorId) => setV({ ...v, lectorId })}
          opciones={lectores.datos.map((l) => [l.id, `${l.nombre}${l.sancionado ? ' (sancionado)' : ''}`])} />
        <Selector id="libro" etiqueta="Libro" valor={v.libroId} error={errores.libro} cambiar={(libroId) => setV({ ...v, libroId })}
          opciones={libros.datos.map((l) => [l.id, `${l.titulo} (${l.ejemplaresDisponibles} disponibles)`])} />
        <Campo etiqueta="Fecha de devolución" type="date" value={v.fecha} error={errores.fecha} onChange={(e) => setV({ ...v, fecha: e.target.value })} />
        <div className="sm:col-span-3">
          <button type="submit" className="boton" disabled={accion.ocupado}>Registrar préstamo</button>
        </div>
      </form>

      <label htmlFor="retrasados" className="flex items-center gap-2">
        <input id="retrasados" type="checkbox" checked={soloRetrasados} onChange={(e) => setSoloRetrasados(e.target.checked)} />
        Ver solo retrasados
      </label>

      <TablaPrestamos
        prestamos={prestamos.datos}
        acciones={(p) =>
          p.estado !== 'DEVUELTO' && (
            <button type="button" className="boton-secundario" disabled={accion.ocupado} aria-label={`Devolver ${p.libro.titulo} de ${p.lector.nombre}`} onClick={() => devolver(p)}>
              Devolver
            </button>
          )
        }
      />
    </Pagina>
  );
}

interface PropsSelector {
  id: string;
  etiqueta: string;
  valor: string;
  error?: string;
  opciones: [number, string][];
  cambiar: (valor: string) => void;
}

function Selector({ id, etiqueta, valor, error, opciones, cambiar }: PropsSelector) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{etiqueta}</label>
      <select id={id} value={valor} aria-invalid={!!error} onChange={(e) => cambiar(e.target.value)}>
        <option value="">Seleccione…</option>
        {opciones.map(([clave, texto]) => (
          <option key={clave} value={clave}>{texto}</option>
        ))}
      </select>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}
