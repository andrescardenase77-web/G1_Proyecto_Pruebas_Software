import { expect, iniciarSesion, irA, isbnAleatorio, PREFIJO, test } from './auxiliares';

test('registra un libro y lo muestra en el catálogo', async ({ page, datos }) => {
  const autor = await datos.crearAutor();
  const titulo = `${PREFIJO} Libro registrado desde la interfaz`;

  await iniciarSesion(page);
  await page.getByRole('button', { name: 'Nuevo libro' }).click();
  await page.getByLabel('ISBN').fill(isbnAleatorio());
  await page.getByLabel('Título', { exact: true }).fill(titulo);
  await page.getByLabel(autor.nombre).check();
  await page.getByRole('button', { name: 'Guardar libro' }).click();

  await expect(page.getByRole('status')).toHaveText('Libro registrado exitosamente');
  await expect(page.getByRole('cell', { name: titulo, exact: true })).toBeVisible();
  // Se comprueba que de verdad quedó en la base
  const guardado = (await datos.libros()).find((l) => l.titulo === titulo);
  expect(guardado?.autores.map((a) => a.id)).toEqual([autor.id]);
});

test('muestra el error del servidor al eliminar un libro prestado', async ({ page, datos }) => {
  const libro = await datos.crearLibro();
  await datos.crearPrestamo(libro, await datos.crearLector());

  await iniciarSesion(page);
  page.on('dialog', (dialogo) => dialogo.accept());
  await page.getByRole('button', { name: `Eliminar ${libro.titulo}` }).click();

  await expect(page.getByRole('alert')).toContainText('préstamos activos');
  expect((await datos.libro(libro.id)).titulo).toBe(libro.titulo);
});

test('registra un préstamo', async ({ page, datos }) => {
  const libro = await datos.crearLibro(2);
  const lector = await datos.crearLector();

  await iniciarSesion(page);
  await irA(page, 'Préstamos');
  await page.getByLabel('Lector').selectOption(String(lector.id));
  await page.getByLabel('Libro').selectOption(String(libro.id));
  const enUnMes = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page.getByLabel('Fecha de devolución').fill(enUnMes);
  await page.getByRole('button', { name: 'Registrar préstamo' }).click();

  await expect(page.getByRole('status')).toHaveText('Préstamo registrado exitosamente');
  expect((await datos.libro(libro.id)).ejemplaresDisponibles).toBe(1);
});

test('devuelve un libro e informa la sanción', async ({ page, datos }) => {
  const libro = await datos.crearLibro();
  const lector = await datos.crearLector();
  await datos.vencer(await datos.crearPrestamo(libro, lector));

  await iniciarSesion(page);
  await irA(page, 'Préstamos');
  await page.getByRole('button', { name: `Devolver ${libro.titulo} de ${lector.nombre}` }).click();

  await expect(page.getByRole('status')).toContainText('se aplicó una sanción');
  const fila = page.getByRole('row').filter({ hasText: libro.titulo });
  await expect(fila.getByRole('cell', { name: 'Devuelto', exact: true })).toBeVisible();
  await expect(fila.getByRole('button', { name: /^Devolver/ })).toHaveCount(0);
  expect((await datos.lector(lector.id)).sancionado).toBe(true);
});

test('sanciona a un lector', async ({ page, datos }) => {
  const lector = await datos.crearLector();

  await iniciarSesion(page);
  await irA(page, 'Lectores');
  await page.getByRole('button', { name: `Sancionar a ${lector.nombre}` }).click();

  const fila = page.getByRole('row').filter({ hasText: lector.nombre });
  await expect(fila.getByRole('cell', { name: 'Sancionado', exact: true })).toBeVisible();
  expect((await datos.lector(lector.id)).sancionado).toBe(true);
});

test('un lector consulta sus préstamos', async ({ page, datos }) => {
  const libro = await datos.crearLibro();
  const lector = await datos.crearLector();
  await datos.crearPrestamo(libro, lector);

  await iniciarSesion(page, lector);
  await irA(page, 'Mis préstamos');
  await expect(page.getByRole('heading', { name: 'Mis préstamos' })).toBeVisible();
  await expect(page.getByRole('cell', { name: libro.titulo, exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Devolver/ })).toHaveCount(0);
});
