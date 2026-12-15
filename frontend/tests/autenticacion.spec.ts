import { expect, test } from '@playwright/test';
import { bibliotecario, fallo, iniciarSesion, irA, lector, simularApi } from './auxiliares';

test.describe('Inicio de sesión', () => {
  test('muestra la interfaz de ingreso', async ({ page }) => {
    await page.goto('/ingresar');
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    await expect(page.getByLabel('Correo')).toBeVisible();
    await expect(page.getByLabel('Contraseña')).toHaveAttribute('type', 'password');
    await expect(page.getByRole('button', { name: 'Ingresar' })).toBeEnabled();
  });

  test('valida el formulario vacío sin llamar al API', async ({ page }) => {
    const peticiones = await simularApi(page);
    await page.goto('/ingresar');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByText('El correo es obligatorio')).toBeVisible();
    await expect(page.getByText('La contraseña es obligatoria')).toBeVisible();
    expect(peticiones).toHaveLength(0);
  });

  test('informa las credenciales inválidas', async ({ page }) => {
    await simularApi(page, { 'POST /autenticacion/iniciar-sesion': fallo(401, 'Correo o contraseña incorrectos') });
    await page.goto('/ingresar');
    await page.getByLabel('Correo').fill('ana@colegio.edu');
    await page.getByLabel('Contraseña').fill('incorrecta');
    await page.getByRole('button', { name: 'Ingresar' }).click();
    await expect(page.getByRole('alert')).toHaveText('Correo o contraseña incorrectos');
    await expect(page).toHaveURL(/\/ingresar$/);
  });

  test('ingresa con credenciales válidas y cierra sesión', async ({ page }) => {
    await iniciarSesion(page);
    await expect(page.getByText(bibliotecario.nombre)).toBeVisible();
    await page.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  });
});

test.describe('Rutas protegidas', () => {
  test('sin sesión redirige al ingreso', async ({ page }) => {
    await page.goto('/prestamos');
    await expect(page).toHaveURL(/\/ingresar$/);
  });

  test('un lector no puede abrir la gestión de lectores', async ({ page }) => {
    await iniciarSesion(page, lector);
    await expect(page.getByRole('link', { name: 'Lectores' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Nuevo libro' })).toHaveCount(0);
    await page.goto('/lectores');
    await expect(page.getByRole('heading', { name: 'Acceso denegado' })).toBeVisible();
  });

  test('cierra la sesión cuando el API responde 401', async ({ page }) => {
    await iniciarSesion(page, bibliotecario, { 'GET /autores': fallo(401, 'La sesión no es válida o ha expirado') });
    await irA(page, 'Autores');
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  });
});
