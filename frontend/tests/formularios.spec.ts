import { expect, test } from '@playwright/test';
import { iniciarSesion, irA } from './auxiliares';

const casos = [
  { pagina: 'Libros', abrir: 'Nuevo libro', boton: 'Guardar libro', mensajes: ['El ISBN es obligatorio', 'El título es obligatorio', 'Seleccione al menos un autor'] },
  { pagina: 'Autores', boton: 'Guardar autor', mensajes: ['El nombre es obligatorio'] },
  { pagina: 'Lectores', boton: 'Guardar lector', mensajes: ['La matrícula es obligatoria', 'El nombre es obligatorio', 'El correo institucional es obligatorio'] },
  { pagina: 'Préstamos', boton: 'Registrar préstamo', mensajes: ['Seleccione un lector', 'Seleccione un libro', 'La fecha de devolución es obligatoria'] }
];

for (const { pagina, abrir, boton, mensajes } of casos) {
  test(`${pagina}: no envía un formulario vacío`, async ({ page }) => {
    const peticiones = await iniciarSesion(page);
    await irA(page, pagina);
    if (abrir) {
      await page.getByRole('button', { name: abrir }).click();
    }
    await page.getByRole('button', { name: boton }).click();
    for (const mensaje of mensajes) {
      await expect(page.getByRole('alert').filter({ hasText: mensaje })).toBeVisible();
    }
    // La única escritura permitida es la del inicio de sesión
    expect(peticiones.filter((p) => p.method() !== 'GET')).toHaveLength(1);
  });
}
