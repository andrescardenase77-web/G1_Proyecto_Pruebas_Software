import { Aviso, Pagina } from '../componentes/comunes';
import { TablaPrestamos } from '../componentes/TablaPrestamos';
import { Prestamo } from '../tipos';
import { useLista } from '../utiles/useDatos';

export function MisPrestamos() {
  const prestamos = useLista<Prestamo>('/prestamos/mis-prestamos');
  return (
    <Pagina titulo="Mis préstamos">
      <Aviso error={prestamos.error} />
      {prestamos.cargando ? <p>Cargando…</p> : <TablaPrestamos prestamos={prestamos.datos} />}
    </Pagina>
  );
}
