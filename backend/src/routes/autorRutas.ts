import { Rol } from '@prisma/client';
import { Router } from 'express';
import * as controlador from '../controllers/autorControlador';
import { autorizarRoles } from '../middlewares/autorizarRoles';
import { validarCuerpo } from '../middlewares/validarCuerpo';
import { esquemaAutor } from '../utils/esquemas';

const router = Router();
const soloBibliotecario = autorizarRoles(Rol.BIBLIOTECARIO);

router.get('/', controlador.listarAutores);
router.get('/:id', controlador.obtenerAutor);
router.post('/', soloBibliotecario, validarCuerpo(esquemaAutor), controlador.crearAutor);
router.put('/:id', soloBibliotecario, validarCuerpo(esquemaAutor.partial()), controlador.actualizarAutor);
router.delete('/:id', soloBibliotecario, controlador.eliminarAutor);

export default router;
