import { Router } from 'express';
import { autenticar } from '../middlewares/autenticar';
import autenticacionRutas from './autenticacionRutas';
import autorRutas from './autorRutas';
import lectorRutas from './lectorRutas';
import libroRutas from './libroRutas';
import prestamoRutas from './prestamoRutas';

const router = Router();

router.use('/autenticacion', autenticacionRutas);
router.use('/autores', autenticar, autorRutas);
router.use('/lectores', autenticar, lectorRutas);
router.use('/libros', autenticar, libroRutas);
router.use('/prestamos', autenticar, prestamoRutas);

export default router;
