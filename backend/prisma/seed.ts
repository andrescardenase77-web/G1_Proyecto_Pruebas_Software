// Datos de ejemplo para desarrollo local. No ejecutar contra una base con datos reales.
import { EstadoPrestamo, PrismaClient, Rol } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const hace = (dias: number) => new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
const dentroDe = (dias: number) => hace(-dias);

async function sembrar() {
  if ((await prisma.usuario.count()) > 0) {
    process.stdout.write('La base ya tiene datos: no se cambia nada.\n');
    return;
  }

  await prisma.usuario.create({
    data: {
      correo: 'bibliotecario@biblioteca.edu',
      nombre: 'Bibliotecario Principal',
      rol: Rol.BIBLIOTECARIO,
      contrasenaHash: await bcrypt.hash('Biblioteca123', 10)
    }
  });

  const crearLector = async (matricula: string, nombre: string, correo: string, gradoCurso: string) =>
    prisma.lector.create({
      data: {
        matricula,
        nombre,
        gradoCurso,
        correoInstitucional: correo,
        usuario: {
          create: { correo, nombre, rol: Rol.LECTOR, contrasenaHash: await bcrypt.hash('Lector123', 10) }
        }
      }
    });
  const ana = await crearLector('LEC001', 'Ana Díaz', 'ana@colegio.edu', 'Décimo A');
  const luis = await crearLector('LEC002', 'Luis Pérez', 'luis@colegio.edu', 'Noveno B');

  const gabo = await prisma.autor.create({
    data: { nombre: 'Gabriel García Márquez', nacionalidad: 'Colombiana', anioNacimiento: 1927 }
  });
  const isabel = await prisma.autor.create({
    data: { nombre: 'Isabel Allende', nacionalidad: 'Chilena', anioNacimiento: 1942 }
  });

  const cienAnios = await prisma.libro.create({
    data: {
      isbn: '9780307474728',
      titulo: 'Cien años de soledad',
      anio: 1967,
      ejemplaresDisponibles: 3,
      autores: { create: [{ autorId: gabo.id }] }
    }
  });
  const casa = await prisma.libro.create({
    data: {
      isbn: '9781501117015',
      titulo: 'La casa de los espíritus',
      anio: 1982,
      ejemplaresDisponibles: 1,
      autores: { create: [{ autorId: isabel.id }] }
    }
  });

  await prisma.prestamo.create({
    data: {
      libroId: cienAnios.id,
      lectorId: ana.id,
      fechaPrestamo: hace(2),
      fechaDevolucionEstimada: dentroDe(10)
    }
  });
  await prisma.prestamo.create({
    data: {
      libroId: casa.id,
      lectorId: luis.id,
      fechaPrestamo: hace(20),
      fechaDevolucionEstimada: hace(5),
      estado: EstadoPrestamo.RETRASADO
    }
  });
  process.stdout.write('Datos de ejemplo creados.\n');
}

sembrar()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
