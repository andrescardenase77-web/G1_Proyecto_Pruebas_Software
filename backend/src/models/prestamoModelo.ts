import { EstadoPrestamo, Prisma } from '@prisma/client';
import { CambiosPrestamo, DatosNuevoPrestamo } from '../utils/esquemas';
import { ErrorApp, traducirError } from '../utils/ErrorApp';
import { prisma } from '../utils/prisma';

export const MAXIMO_PRESTAMOS = 3;

const PENDIENTES = [EstadoPrestamo.ACTIVO, EstadoPrestamo.RETRASADO];
const NO_ENCONTRADO = 'Préstamo no encontrado';

const detalle = {
  libro: { select: { id: true, titulo: true, isbn: true } },
  lector: {
    select: { id: true, nombre: true, matricula: true, correoInstitucional: true, sancionado: true }
  }
};

// Los préstamos vencidos pasan a RETRASADO justo antes de consultarlos
export const sincronizarRetrasados = () =>
  prisma.prestamo.updateMany({
    where: { estado: EstadoPrestamo.ACTIVO, fechaDevolucionEstimada: { lt: new Date() } },
    data: { estado: EstadoPrestamo.RETRASADO }
  });

export const listar = async (filtros: { estado?: EstadoPrestamo; lectorId?: number }) => {
  await sincronizarRetrasados();
  return prisma.prestamo.findMany({
    where: filtros,
    include: detalle,
    orderBy: { fechaPrestamo: 'desc' }
  });
};

export const buscarPorId = async (id: number) => {
  await sincronizarRetrasados();
  const prestamo = await prisma.prestamo.findUnique({ where: { id }, include: detalle });
  if (!prestamo) {
    throw new ErrorApp(404, NO_ENCONTRADO);
  }
  return prestamo;
};

export const crear = ({
  libroId,
  lectorId,
  fechaDevolucionEstimada,
  observaciones
}: DatosNuevoPrestamo) =>
  prisma.$transaction(async (tx) => {
    // Bloquear la fila del lector serializa sus peticiones simultáneas y respeta el límite
    const lectores = await tx.$queryRaw<{ id: number; sancionado: boolean }[]>(
      Prisma.sql`SELECT id, sancionado FROM lectores WHERE id = ${lectorId} FOR UPDATE`
    );
    const lector = lectores[0];
    if (!lector) {
      throw new ErrorApp(404, 'El lector especificado no existe');
    }
    if (lector.sancionado) {
      throw new ErrorApp(403, 'El lector tiene sanciones activas y no puede solicitar préstamos');
    }

    const pendientes = await tx.prestamo.count({
      where: { lectorId, estado: { in: PENDIENTES } }
    });
    if (pendientes >= MAXIMO_PRESTAMOS) {
      throw new ErrorApp(
        400,
        `El lector ya alcanzó el límite máximo de ${MAXIMO_PRESTAMOS} préstamos activos simultáneos`
      );
    }

    // Descuento condicional en una sola sentencia: el inventario nunca queda negativo
    const { count } = await tx.libro.updateMany({
      where: { id: libroId, ejemplaresDisponibles: { gt: 0 } },
      data: { ejemplaresDisponibles: { decrement: 1 } }
    });
    if (count === 0) {
      const libro = await tx.libro.findUnique({ where: { id: libroId } });
      if (!libro) {
        throw new ErrorApp(404, 'El libro especificado no existe');
      }
      throw new ErrorApp(400, 'No hay ejemplares disponibles de este libro para préstamo');
    }

    return tx.prestamo.create({
      data: { libroId, lectorId, fechaPrestamo: new Date(), fechaDevolucionEstimada, observaciones },
      include: detalle
    });
  });

export const devolver = (id: number) =>
  prisma.$transaction(async (tx) => {
    const ahora = new Date();
    // La condición sobre el estado impide que dos devoluciones sumen dos ejemplares
    const { count } = await tx.prestamo.updateMany({
      where: { id, estado: { in: PENDIENTES } },
      data: { estado: EstadoPrestamo.DEVUELTO, fechaDevolucionReal: ahora }
    });
    const prestamo = await tx.prestamo.findUnique({ where: { id }, include: detalle });
    if (!prestamo) {
      throw new ErrorApp(404, NO_ENCONTRADO);
    }
    if (count === 0) {
      throw new ErrorApp(400, 'Este préstamo ya fue devuelto previamente');
    }

    await tx.libro.update({
      where: { id: prestamo.libroId },
      data: { ejemplaresDisponibles: { increment: 1 } }
    });

    const fueraDePlazo = ahora > prestamo.fechaDevolucionEstimada;
    if (fueraDePlazo) {
      await tx.lector.update({ where: { id: prestamo.lectorId }, data: { sancionado: true } });
    }

    return {
      ...prestamo,
      lector: fueraDePlazo ? { ...prestamo.lector, sancionado: true } : prestamo.lector,
      detalle: fueraDePlazo
        ? 'Devolución fuera de plazo: se aplicó una sanción al lector.'
        : 'Devolución dentro del plazo previsto.'
    };
  });

export const actualizar = async (id: number, cambios: CambiosPrestamo) => {
  const prestamo = await prisma.prestamo.findUnique({ where: { id } });
  if (!prestamo) {
    throw new ErrorApp(404, NO_ENCONTRADO);
  }
  if (prestamo.estado === EstadoPrestamo.DEVUELTO) {
    throw new ErrorApp(400, 'No se puede modificar un préstamo ya devuelto');
  }

  const data: Prisma.PrestamoUpdateInput = { ...cambios };
  const nuevaFecha = cambios.fechaDevolucionEstimada;
  if (nuevaFecha) {
    if (nuevaFecha <= prestamo.fechaPrestamo) {
      throw new ErrorApp(
        400,
        'La fecha de devolución estimada debe ser posterior a la fecha del préstamo'
      );
    }
    data.estado = nuevaFecha < new Date() ? EstadoPrestamo.RETRASADO : EstadoPrestamo.ACTIVO;
  }

  // Si otra petición lo devuelve entre la lectura y la escritura, no se sobrescribe
  return prisma.prestamo
    .update({ where: { id, estado: { in: PENDIENTES } }, data, include: detalle })
    .catch(traducirError('P2025', 409, 'El préstamo cambió mientras se editaba; intente nuevamente'));
};

export const eliminar = (id: number) =>
  prisma.$transaction(async (tx) => {
    // delete devuelve la fila tal como estaba al borrarla: el ejemplar se repone una sola vez
    const eliminado = await tx.prestamo
      .delete({ where: { id } })
      .catch(traducirError('P2025', 404, NO_ENCONTRADO));
    if (eliminado.estado !== EstadoPrestamo.DEVUELTO) {
      await tx.libro.update({
        where: { id: eliminado.libroId },
        data: { ejemplaresDisponibles: { increment: 1 } }
      });
    }
  });
