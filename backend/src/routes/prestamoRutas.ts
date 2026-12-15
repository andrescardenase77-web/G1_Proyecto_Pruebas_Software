import { Rol } from '@prisma/client';
import { Router } from 'express';
import * as controlador from '../controllers/prestamoControlador';
import { autorizarRoles } from '../middlewares/autorizarRoles';
import { validarCuerpo } from '../middlewares/validarCuerpo';
import { esquemaCambiosPrestamo, esquemaNuevoPrestamo } from '../utils/esquemas';

const router = Router();
const soloBibliotecario = autorizarRoles(Rol.BIBLIOTECARIO);

// Las rutas fijas deben ir antes de /:id
router.get('/retrasados', soloBibliotecario, controlador.obtenerPrestamosRetrasados);
router.get('/mis-prestamos', autorizarRoles(Rol.LECTOR), controlador.obtenerMisPrestamos);
router.get('/lector/:lectorId', soloBibliotecario, controlador.obtenerHistorialPorLector);

router.get('/', soloBibliotecario, controlador.obtenerPrestamos);
router.get('/:id', controlador.obtenerPrestamoPorId);
router.post('/', soloBibliotecario, validarCuerpo(esquemaNuevoPrestamo), controlador.crearPrestamo);
router.put('/:id', soloBibliotecario, validarCuerpo(esquemaCambiosPrestamo), controlador.actualizarPrestamo);
router.delete('/:id', soloBibliotecario, controlador.eliminarPrestamo);
router.post('/:id/devolucion', soloBibliotecario, controlador.devolverLibro);

export default router;
