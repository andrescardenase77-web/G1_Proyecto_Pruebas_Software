# Biblioteca escolar — G1 Pruebas de Software

Sistema para gestionar autores, libros, lectores y préstamos de una biblioteca escolar.

- **Backend:** Express 5, TypeScript, Prisma 6 y PostgreSQL.
- **Frontend:** React 19, TypeScript, Vite y Tailwind CSS.
- **Pruebas:** Jest (backend) y Playwright (interfaz).

## Estructura

```
backend/
  prisma/            esquema, migraciones y datos de ejemplo (seed.ts)
  src/
    routes/          rutas HTTP y permisos por rol
    middlewares/     autenticación, validación y manejo de errores
    controllers/     leen la petición y arman la respuesta
    models/          acceso a datos y reglas de negocio
    utils/           esquemas de validación, JWT, errores y Prisma
    app.ts           configuración de Express
    servidor.ts      punto de entrada
  tests/             pruebas Jest
frontend/
  src/
    paginas/         una por pantalla
    componentes/     piezas reutilizables
    api.ts           cliente del backend
    sesion.tsx       sesión del usuario
    App.tsx          menú y rutas protegidas por rol
  tests/             pruebas Playwright
  playwright.config.js
```

## Arquitectura

El backend sigue MVC; la vista es el frontend, una aplicación aparte.

```
Navegador (React)
   │  HTTP + JSON, con Authorization: Bearer <token>
   ▼
routes → middlewares → controllers → models → Prisma → PostgreSQL
```

El esquema de datos está en `backend/prisma/schema.prisma`; `src/models` contiene las consultas y las reglas.

Todas las respuestas tienen la forma `{ exito, datos, total?, mensaje? }`.

### Reglas de negocio

- Un lector puede tener hasta 3 préstamos sin devolver (los retrasados cuentan).
- Un lector sancionado no puede pedir préstamos.
- Devolver fuera de plazo sanciona al lector.
- No se presta un libro sin ejemplares disponibles.
- No se eliminan autores con libros, ni libros o lectores con historial de préstamos.

### Roles

| Pantalla | Bibliotecario | Lector |
|---|---|---|
| Libros | Gestiona | Consulta |
| Autores, lectores y préstamos | Gestiona | Sin acceso |
| Mis préstamos | Sin acceso | Consulta |

### Rutas del API (prefijo `/api`)

| Recurso | Rutas |
|---|---|
| Autenticación | `POST /autenticacion/iniciar-sesion`, `GET /autenticacion/perfil` |
| Autores y libros | `GET`, `POST`, `PUT /:id`, `DELETE /:id` sobre `/autores` y `/libros` |
| Lectores | `GET`, `POST`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/sancion` sobre `/lectores` |
| Préstamos | `GET`, `POST`, `PUT /:id`, `DELETE /:id`, `POST /:id/devolucion` sobre `/prestamos` |
| Consultas de préstamos | `GET /prestamos/retrasados`, `/prestamos/lector/:lectorId`, `/prestamos/mis-prestamos` |

## Ejecución local

Requisitos: Node.js 22.12 o superior y PostgreSQL.

### 1. Crear la base de datos

```sql
CREATE DATABASE biblioteca_escolar;
```

### 2. Backend (http://localhost:3000)

```bash
cd backend
npm install
copy .env.example .env    # en Linux o macOS: cp
```

Complete en `.env` la contraseña de PostgreSQL y un `JWT_SECRETO` largo y aleatorio. Después:

```bash
npm run bd:generar
npm run bd:migrar
npm run bd:semilla
npm run dev
```

### 3. Frontend (http://localhost:5173)

En otra terminal:

```bash
cd frontend
npm install
npm run dev
```

El frontend usa `http://localhost:3000/api`. Para cambiarlo, copie `.env.example` a `.env` y ajuste `VITE_URL_API`.

### Usuarios de ejemplo (solo desarrollo local)

| Rol | Correo | Contraseña |
|---|---|---|
| Bibliotecario | bibliotecario@biblioteca.edu | Biblioteca123 |
| Lector | ana@colegio.edu | Lector123 |
| Lector | luis@colegio.edu | Lector123 |

## Pruebas de Playwright

No necesitan el backend ni PostgreSQL: el API se simula con `page.route()`.

```bash
cd frontend
npx playwright install chromium firefox   # solo la primera vez
npm run test:e2e                          # compila y prueba en ambos navegadores
npx playwright show-report                # abre el informe HTML
```

`npx playwright test` por sí solo usa la última compilación (`npm run preview`), así que ejecute antes `npm run build` si cambió el código.

| Archivo | Qué comprueba |
|---|---|
| `autenticacion.spec.ts` | Interfaz de ingreso, credenciales válidas e inválidas, rutas protegidas |
| `formularios.spec.ts` | Los formularios vacíos no se envían |
| `flujos.spec.ts` | Libros, préstamos, devoluciones, sanciones y vista del lector |
| `auxiliares.ts` | Función de inicio de sesión y simulación del API |

## Otras verificaciones

| Carpeta | Comandos |
|---|---|
| `backend/` | `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` |
| `frontend/` | `npm run typecheck`, `npm run build` |
