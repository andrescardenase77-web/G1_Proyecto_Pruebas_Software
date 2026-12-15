import { Rol } from '@prisma/client';
import { Router } from 'express';
import * as controlador from '../controllers/lectorControlador';
import { autorizarRoles } from '../middlewares/autorizarRoles';
import { validarCuerpo } from '../middlewares/validarCuerpo';
import { esquemaLector, esquemaNuevoLector, esquemaSancion } from '../utils/esquemas';

const router = Router();

router.use(autorizarRoles(Rol.BIBLIOTECARIO));

router.post('/', validarCuerpo(esquemaNuevoLector), controlador.crearLector);
router.get('/', controlador.obtenerLectores);
router.get('/:id', controlador.obtenerLectorPorId);
router.put('/:id', validarCuerpo(esquemaLector.partial()), controlador.actualizarLector);
router.patch('/:id/sancion', validarCuerpo(esquemaSancion), controlador.cambiarEstadoSancion); //Prueba eliminada
router.delete('/:id', controlador.eliminarLector);

export default router;
