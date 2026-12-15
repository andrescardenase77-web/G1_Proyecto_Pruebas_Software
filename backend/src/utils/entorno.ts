import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const exigir = (nombre: string): string => {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(`Falta la variable ${nombre} en el archivo .env`);
  }
  return valor;
};

export const entorno = {
  puerto: Number(process.env.PUERTO ?? 3000),
  origenesCors: (process.env.ORIGEN_CORS ?? 'http://localhost:5173,http://localhost:4173')
    .split(',')
    .map((origen) => origen.trim()),
  jwtSecreto: exigir('JWT_SECRETO')
};
