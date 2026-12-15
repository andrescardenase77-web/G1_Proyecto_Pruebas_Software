import { ReactNode } from 'react';
import { Prestamo } from '../tipos';

const ESTADOS = { ACTIVO: 'Activo', RETRASADO: 'Retrasado', DEVUELTO: 'Devuelto' };

const formatear = (fecha: string) => new Date(fecha).toLocaleDateString('es-EC');

interface Props {
  prestamos: Prestamo[];
  acciones?: (prestamo: Prestamo) => ReactNode;
}

export function TablaPrestamos({ prestamos, acciones }: Props) {
  if (prestamos.length === 0) {
    return <p>No hay préstamos para mostrar.</p>;
  }
  return (
    <table>
      <thead>
        <tr>
          <th>Libro</th>{acciones && <th>Lector</th>}<th>Prestado</th><th>Vence</th><th>Estado</th>
          {acciones && <th>Acciones</th>}
        </tr>
      </thead>
      <tbody>
        {prestamos.map((p) => (
          <tr key={p.id}>
            <td>{p.libro.titulo}</td>
            {acciones && <td>{p.lector.nombre}</td>}
            <td>{formatear(p.fechaPrestamo)}</td>
            <td>{formatear(p.fechaDevolucionEstimada)}</td>
            <td>{ESTADOS[p.estado]}</td>
            {acciones && <td>{acciones(p)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
