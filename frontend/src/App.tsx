import { ReactNode } from 'react';
import { Link, Navigate, NavLink, Route, Routes } from 'react-router';
import { Autores } from './paginas/Autores';
import { Ingresar } from './paginas/Ingresar';
import { Lectores } from './paginas/Lectores';
import { Libros } from './paginas/Libros';
import { MisPrestamos } from './paginas/MisPrestamos';
import { Prestamos } from './paginas/Prestamos';
import { useSesion } from './sesion';
import { Rol } from './tipos';

const MENU: Record<Rol, [string, string][]> = {
  BIBLIOTECARIO: [
    ['/libros', 'Libros'],
    ['/autores', 'Autores'],
    ['/lectores', 'Lectores'],
    ['/prestamos', 'Préstamos']
  ],
  LECTOR: [
    ['/libros', 'Libros'],
    ['/mis-prestamos', 'Mis préstamos']
  ]
};

function Protegida({ rol, children }: { rol?: Rol; children: ReactNode }) {
  const { usuario } = useSesion();
  if (!usuario) {
    return <Navigate to="/ingresar" replace />;
  }
  if (rol && usuario.rol !== rol) {
    return (
      <section className="space-y-3">
        <h1>Acceso denegado</h1>
        <p role="alert">No tiene permiso para ver esta página.</p>
        <Link to="/libros" className="underline">Volver al catálogo</Link>
      </section>
    );
  }
  return children;
}

export function App() {
  const { usuario, salir } = useSesion();

  return (
    <>
      {usuario && (
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-4 py-3">
            <strong>Biblioteca escolar</strong>
            <nav aria-label="Principal" className="flex gap-3">
              {MENU[usuario.rol].map(([ruta, texto]) => (
                <NavLink key={ruta} to={ruta} className={({ isActive }) => (isActive ? 'font-semibold text-indigo-700' : '')}>
                  {texto}
                </NavLink>
              ))}
            </nav>
            <span className="ml-auto text-sm text-slate-600">{usuario.nombre}</span>
            <button type="button" className="boton-secundario" onClick={salir}>Cerrar sesión</button>
          </div>
        </header>
      )}
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Routes>
          <Route path="/ingresar" element={usuario ? <Navigate to="/libros" replace /> : <Ingresar />} />
          <Route path="/libros" element={<Protegida><Libros /></Protegida>} />
          <Route path="/autores" element={<Protegida rol="BIBLIOTECARIO"><Autores /></Protegida>} />
          <Route path="/lectores" element={<Protegida rol="BIBLIOTECARIO"><Lectores /></Protegida>} />
          <Route path="/prestamos" element={<Protegida rol="BIBLIOTECARIO"><Prestamos /></Protegida>} />
          <Route path="/mis-prestamos" element={<Protegida rol="LECTOR"><MisPrestamos /></Protegida>} />
          <Route path="*" element={<Navigate to="/libros" replace />} />
        </Routes>
      </main>
    </>
  );
}
