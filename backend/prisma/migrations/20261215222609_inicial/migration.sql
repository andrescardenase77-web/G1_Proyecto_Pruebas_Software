-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('BIBLIOTECARIO', 'LECTOR');

-- CreateEnum
CREATE TYPE "EstadoPrestamo" AS ENUM ('ACTIVO', 'RETRASADO', 'DEVUELTO');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" SERIAL NOT NULL,
    "correo" VARCHAR(100) NOT NULL,
    "contrasenaHash" TEXT NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "rol" "Rol" NOT NULL,
    "lectorId" INTEGER,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "autores" (
    "id" SERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "nacionalidad" VARCHAR(50),
    "sitioWeb" VARCHAR(150),
    "anioNacimiento" INTEGER,

    CONSTRAINT "autores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "libros" (
    "id" SERIAL NOT NULL,
    "isbn" VARCHAR(20) NOT NULL,
    "titulo" VARCHAR(150) NOT NULL,
    "anio" INTEGER,
    "ejemplaresDisponibles" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "libros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "libros_autores" (
    "libroId" INTEGER NOT NULL,
    "autorId" INTEGER NOT NULL,

    CONSTRAINT "libros_autores_pkey" PRIMARY KEY ("libroId","autorId")
);

-- CreateTable
CREATE TABLE "lectores" (
    "id" SERIAL NOT NULL,
    "matricula" VARCHAR(20) NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "gradoCurso" VARCHAR(50),
    "correoInstitucional" VARCHAR(100) NOT NULL,
    "sancionado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "lectores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prestamos" (
    "id" SERIAL NOT NULL,
    "libroId" INTEGER NOT NULL,
    "lectorId" INTEGER NOT NULL,
    "fechaPrestamo" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaDevolucionEstimada" TIMESTAMP(3) NOT NULL,
    "fechaDevolucionReal" TIMESTAMP(3),
    "estado" "EstadoPrestamo" NOT NULL DEFAULT 'ACTIVO',
    "observaciones" TEXT NOT NULL DEFAULT '',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prestamos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_correo_key" ON "usuarios"("correo");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_lectorId_key" ON "usuarios"("lectorId");

-- CreateIndex
CREATE UNIQUE INDEX "libros_isbn_key" ON "libros"("isbn");

-- CreateIndex
CREATE INDEX "libros_titulo_idx" ON "libros"("titulo");

-- CreateIndex
CREATE INDEX "libros_autores_autorId_idx" ON "libros_autores"("autorId");

-- CreateIndex
CREATE UNIQUE INDEX "lectores_matricula_key" ON "lectores"("matricula");

-- CreateIndex
CREATE UNIQUE INDEX "lectores_correoInstitucional_key" ON "lectores"("correoInstitucional");

-- CreateIndex
CREATE INDEX "lectores_gradoCurso_idx" ON "lectores"("gradoCurso");

-- CreateIndex
CREATE INDEX "prestamos_lectorId_estado_idx" ON "prestamos"("lectorId", "estado");

-- CreateIndex
CREATE INDEX "prestamos_estado_fechaDevolucionEstimada_idx" ON "prestamos"("estado", "fechaDevolucionEstimada");

-- CreateIndex
CREATE INDEX "prestamos_libroId_estado_idx" ON "prestamos"("libroId", "estado");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_lectorId_fkey" FOREIGN KEY ("lectorId") REFERENCES "lectores"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "libros_autores" ADD CONSTRAINT "libros_autores_libroId_fkey" FOREIGN KEY ("libroId") REFERENCES "libros"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "libros_autores" ADD CONSTRAINT "libros_autores_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "autores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prestamos" ADD CONSTRAINT "prestamos_libroId_fkey" FOREIGN KEY ("libroId") REFERENCES "libros"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prestamos" ADD CONSTRAINT "prestamos_lectorId_fkey" FOREIGN KEY ("lectorId") REFERENCES "lectores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Restricciones que Prisma no puede declarar en el esquema
ALTER TABLE "libros" ADD CONSTRAINT "libros_ejemplares_no_negativos" CHECK ("ejemplaresDisponibles" >= 0);
ALTER TABLE "prestamos" ADD CONSTRAINT "prestamos_fecha_estimada_posterior" CHECK ("fechaDevolucionEstimada" > "fechaPrestamo");
CREATE UNIQUE INDEX "autores_nombre_sin_mayusculas" ON "autores" (lower("nombre"));
