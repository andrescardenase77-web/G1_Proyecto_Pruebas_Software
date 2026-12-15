import app from './app';
import { entorno } from './utils/entorno';
import { prisma } from './utils/prisma';

prisma
  .$connect()
  .then(() => {
    app.listen(entorno.puerto, () => {
      process.stdout.write(`Servidor en http://localhost:${entorno.puerto}\n`);
    });
  })
  .catch((error: Error) => {
    console.error('Error al conectar a PostgreSQL:', error.message);
    process.exit(1);
  });
