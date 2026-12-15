import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';

// Sustituye req.body por los datos ya validados; los campos no declarados se rechazan
export const validarCuerpo =
  (esquema: z.ZodType) => (req: Request, _res: Response, next: NextFunction) => {
    req.body = esquema.parse(req.body ?? {});
    next();
  };
