import cors from 'cors';
import express from 'express';
import { manejadorErrores } from './middlewares/manejadorErrores';
import { rutaNoEncontrada } from './middlewares/rutaNoEncontrada';
import rutas from './routes';
import { entorno } from './utils/entorno';

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: entorno.origenesCors }));
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ exito: true, mensaje: 'API funcionando' });
});
app.use('/api', rutas);

app.use(rutaNoEncontrada);
app.use(manejadorErrores);

export default app;
