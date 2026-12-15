import { ErrorApp } from './ErrorApp';

export const ID_MAXIMO = 2147483647;

export const parsearId = (valor: unknown, mensaje = 'ID con formato inválido'): number => {
  if (typeof valor !== 'string' || !/^[1-9]\d*$/.test(valor) || Number(valor) > ID_MAXIMO) {
    throw new ErrorApp(400, mensaje);
  }
  return Number(valor);
};
