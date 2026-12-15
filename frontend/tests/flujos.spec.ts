import { expect, test } from '@playwright/test';
import { autor, bibliotecario, exito, fallo, ficha, iniciarSesion, irA, lector, libro, prestamo } from './auxiliares';

test('registra un libro y lo muestra en el catálogo', async ({ page }) => {
  const nuevo = { ...libro, id: 2, titulo: 'El coronel no tiene quien le escriba', isbn: '9780307475466' };
  let libros = [libro];
  const peticiones = await iniciarSesion(page, bibliotecario, {
    'GET /libros': () => exito(libros),
    'POST /libros': () => {
      libros = [libro, nuevo];
      return exito(nuevo, 'Libro registrado exitosamente', 201);
    }
  });

  await page.getByRole('button', { name: 'Nuevo libro' }).click();
  await page.getByLabel('ISBN').fill(nuevo.isbn);
  await page.getByLabel('Título', { exact: true }).fill(nuevo.titulo);
  await page.getByLabel(autor.nombre).check();
  await page.getByRole('button', { name: 'Guardar libro' }).click();

  await expect(page.getByRole('status')).toHaveText('Libro registrado exitosamente');
  await expect(page.getByRole('cell', { name: nuevo.titulo, exact: true })).toBeVisible();
  const envio = peticiones.find((p) => p.method() === 'POST' && p.url().endsWith('/libros'));
  expect(envio?.postDataJSON()).toMatchObject({ isbn: nuevo.isbn, autorIds: [1], ejemplaresDisponibles: 1 });
});

test('muestra el error del servidor al eliminar un libro prestado', async ({ page }) => {
  await iniciarSesion(page, bibliotecario, {
    'DELETE /libros/1': fallo(409, 'No se puede eliminar un libro con préstamos activos o retrasados')
  });
  page.on('dialog', (dialogo) => dialogo.accept());
  await page.getByRole('button', { name: `Eliminar ${libro.titulo}` }).click();
  await expect(page.getByRole('alert')).toContainText('préstamos activos');
});

test('registra un préstamo', async ({ page }) => {
  const peticiones = await iniciarSesion(page, bibliotecario, {
    'POST /prestamos': exito(prestamo, 'Préstamo registrado exitosamente', 201)
  });
  await irA(page, 'Préstamos');
  await page.getByLabel('Lector').selectOption(String(ficha.id));
  await page.getByLabel('Libro').selectOption(String(libro.id));
  await page.getByLabel('Fecha de devolución').fill('2027-01-15');
  await page.getByRole('button', { name: 'Registrar préstamo' }).click();

  await expect(page.getByRole('status')).toHaveText('Préstamo registrado exitosamente');
  const envio = peticiones.find((p) => p.method() === 'POST' && p.url().endsWith('/prestamos'));
  expect(envio?.postDataJSON()).toEqual({ lectorId: 1, libroId: 1, fechaDevolucionEstimada: '2027-01-15' });
});

test('devuelve un libro e informa la sanción', async ({ page }) => {
  let estado = 'ACTIVO';
  await iniciarSesion(page, bibliotecario, {
    'GET /prestamos': () => exito([{ ...prestamo, estado }]),
    'POST /prestamos/1/devolucion': () => {
      estado = 'DEVUELTO';
      return exito({ detalle: 'Devolución fuera de plazo: se aplicó una sanción al lector.' }, 'Devolución procesada con éxito');
    }
  });
  await irA(page, 'Préstamos');
  await page.getByRole('button', { name: `Devolver ${libro.titulo} de ${ficha.nombre}` }).click();

  await expect(page.getByRole('status')).toContainText('se aplicó una sanción');
  await expect(page.getByRole('cell', { name: 'Devuelto', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Devolver/ })).toHaveCount(0);
});

test('sanciona a un lector', async ({ page }) => {
  let sancionado = false;
  await iniciarSesion(page, bibliotecario, {
    'GET /lectores': () => exito([{ ...ficha, sancionado }]),
    'PATCH /lectores/1/sancion': () => {
      sancionado = true;
      return exito(ficha, 'Estado de sanción actualizado a: true');
    }
  });
  await irA(page, 'Lectores');
  await page.getByRole('button', { name: `Sancionar a ${ficha.nombre}` }).click();
  await expect(page.getByRole('cell', { name: 'Sancionado', exact: true })).toBeVisible();
});

test('un lector consulta sus préstamos', async ({ page }) => {
  await iniciarSesion(page, lector);
  await irA(page, 'Mis préstamos');
  await expect(page.getByRole('heading', { name: 'Mis préstamos' })).toBeVisible();
  await expect(page.getByRole('cell', { name: libro.titulo, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Devolver/ })).toHaveCount(0);
});
