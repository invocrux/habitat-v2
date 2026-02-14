import { Request, Response, NextFunction } from 'express';
import { ValidationException } from '../../shared/exceptions/validation.exception.js';
import { UsuarioNoEncontradoException } from '../../shared/exceptions/usuario-no-encontrado.exception.js';
export class ErrorHandlerMiddleware {
  ejecutar = (err: Error, req: Request, res: Response, next: NextFunction): void => {
    console.error('Error:', err.message);
    if (err instanceof ValidationException) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof UsuarioNoEncontradoException) {
      res.status(404).json({ error: err.message });
      return;
    }
    // Error genérico (no esperado)
    res.status(500).json({ error: 'Error interno del servidor' });
  };
}