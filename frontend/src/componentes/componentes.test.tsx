import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Ingresar } from '../paginas/Ingresar';
import { ProveedorSesion } from '../sesion';
import { Prestamo } from '../tipos';
import { TablaPrestamos } from './TablaPrestamos';
import { Aviso, Pagina } from './comunes';

const prestamo = (id: number, titulo: string): Prestamo => ({
  id,
  fechaPrestamo: '2026-12-01T12:00:00.000Z',
  fechaDevolucionEstimada: '2026-12-15T12:00:00.000Z',
  estado: 'ACTIVO',
  libro: { id, titulo, isbn: '9780140449136' },
  lector: { id: 1, nombre: 'Ana', matricula: 'M-001' }
});

describe('Componentes React', () => {
  const peticion = vi.fn<typeof fetch>();

  beforeEach(() => {
    peticion.mockReset();
    vi.stubGlobal('fetch', peticion);
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('1. Pagina muestra el título en un encabezado', () => {
    // Arrange
    const titulo = 'Libros';

    // Act
    render(<Pagina titulo={titulo}>contenido</Pagina>);

    // Assert
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(titulo);
  });

  it('2. TablaPrestamos lista los préstamos en orden', () => {
    // Arrange
    const prestamos = [prestamo(1, 'La Odisea'), prestamo(2, 'Rayuela'), prestamo(3, 'Hamlet')];

    // Act
    const { container } = render(<TablaPrestamos prestamos={prestamos} />);

    // Assert
    const titulos = [...container.querySelectorAll('tbody tr td:first-child')].map((celda) => celda.textContent);
    expect(titulos).toHaveLength(3);
    expect(titulos).toEqual(['La Odisea', 'Rayuela', 'Hamlet']);
  });

  it('3. Aviso solo existe cuando hay un mensaje', () => {
    // Arrange
    const { rerender } = render(<Aviso />);
    expect(screen.queryByRole('alert')).toBeNull();

    // Act
    rerender(<Aviso error="Libro no encontrado" />);

    // Assert
    expect(screen.getByRole('alert').textContent).toContain('no encontrado');
  });

  it('4. Ingresar marca los campos vacíos y no llama al servidor', () => {
    // Arrange
    render(<ProveedorSesion><Ingresar /></ProveedorSesion>);

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    // Assert
    expect(screen.getByLabelText('Correo').getAttribute('aria-invalid')).toBe('true');
    expect(screen.getAllByRole('alert').map((aviso) => aviso.textContent)).toEqual([
      'El correo es obligatorio',
      'La contraseña es obligatoria'
    ]);
    expect(peticion).not.toHaveBeenCalled();
  });

  it('5. Ingresar bloquea el botón mientras envía y muestra el error del servidor', async () => {
    // Arrange
    peticion.mockResolvedValue(new Response(JSON.stringify({ mensaje: 'Credenciales incorrectas' }), { status: 401 }));
    render(<ProveedorSesion><Ingresar /></ProveedorSesion>);
    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'ana@colegio.edu' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'incorrecta' } });
    const boton = screen.getByRole<HTMLButtonElement>('button', { name: 'Ingresar' });

    // Act
    fireEvent.click(boton);

    // Assert
    expect(boton.disabled).toBe(true);
    expect((await screen.findByRole('alert')).textContent).toBe('Credenciales incorrectas');
    expect(boton.disabled).toBe(false);
  });
});
