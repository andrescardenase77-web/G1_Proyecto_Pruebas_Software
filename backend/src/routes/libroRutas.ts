import { Rol } from '@prisma/client';
import { Router } from 'express';
import * as controlador from '../controllers/libroControlador';
import { autorizarRoles } from '../middlewares/autorizarRoles';
import { validarCuerpo } from '../middlewares/validarCuerpo';
import { esquemaLibro } from '../utils/esquemas';

const router = Router();
const soloBibliotecario = autorizarRoles(Rol.BIBLIOTECARIO);

router.get('/', controlador.obtenerLibros);
router.get('/:id', controlador.obtenerLibroPorId);
router.post('/', soloBibliotecario, validarCuerpo(esquemaLibro), controlador.crearLibro);
router.put('/:id', soloBibliotecario, validarCuerpo(esquemaLibro.partial()), controlador.actualizarLibro);
router.delete('/:id', soloBibliotecario, controlador.eliminarLibro);

export default router;
