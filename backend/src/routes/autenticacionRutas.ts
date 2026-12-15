import { Router } from 'express';
import * as controlador from '../controllers/autenticacionControlador';
import { autenticar } from '../middlewares/autenticar';
import { validarCuerpo } from '../middlewares/validarCuerpo';
import { esquemaInicioSesion } from '../utils/esquemas';

const router = Router();

router.post('/iniciar-sesion', validarCuerpo(esquemaInicioSesion), controlador.iniciarSesion);
router.get('/perfil', autenticar, controlador.obtenerPerfil);

export default router;
