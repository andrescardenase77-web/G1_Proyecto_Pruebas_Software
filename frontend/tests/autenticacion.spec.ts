import { bibliotecario, escucharApi, expect, iniciarSesion, irA, test } from './auxiliares';

test.describe('Inicio de sesión', () => {
  test('muestra la interfaz de ingreso', async ({ page }) => {
    await page.goto('/ingresar');
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    await expect(page.getByLabel('Correo')).toBeVisible();
    await expect(page.getByLabel('Contraseña')).toHaveAttribute('type', 'password');
    await expect(page.getByRole('button', { name: 'Ingresar' })).toBeEnabled();
  });

  test('valida el formulario vacío sin llamar al API', async ({ page }) => {
    const peticiones = escucharApi(page);
    await page.goto('/ingresar');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByText('El correo es obligatorio')).toBeVisible();
    await expect(page.getByText('La contraseña es obligatoria')).toBeVisible();
    expect(peticiones).toHaveLength(0);
  });

  test('informa las credenciales inválidas', async ({ page }) => {
    await page.goto('/ingresar');
    await page.getByLabel('Correo').fill(bibliotecario.correo);
    await page.getByLabel('Contraseña').fill('incorrecta');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByRole('alert')).toHaveText('Correo o contraseña incorrectos');
    await expect(page).toHaveURL(/\/ingresar$/);
  });

  test('ingresa con credenciales válidas y cierra sesión', async ({ page }) => {
    await iniciarSesion(page);
    await expect(page.getByRole('link', { name: 'Préstamos' })).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  });
});

test.describe('Rutas protegidas', () => {
  test('sin sesión redirige al ingreso', async ({ page }) => {
    await page.goto('/prestamos');
    await expect(page).toHaveURL(/\/ingresar$/);
  });

  test('un lector no puede abrir la gestión de lectores', async ({ page, datos }) => {
    const lector = await datos.crearLector();
    await iniciarSesion(page, lector);
    await expect(page.getByRole('link', { name: 'Lectores' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Nuevo libro' })).toHaveCount(0);
    await page.goto('/lectores');
    await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible();
  });

  test('cierra la sesión cuando el API responde 401', async ({ page }) => {
    await iniciarSesion(page);
    // Se daña el token guardado: la siguiente petición la rechaza el backend de verdad
    await page.evaluate(() => {
      const sesion = JSON.parse(sessionStorage.getItem('biblioteca.sesion')!);
      sessionStorage.setItem('biblioteca.sesion', JSON.stringify({ ...sesion, token: 'token-invalido' }));
    });
    const rechazo = page.waitForResponse((r) => r.url().endsWith('/api/autores') && r.status() === 401);
    await irA(page, 'Autores');
    await rechazo;
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  });
});
