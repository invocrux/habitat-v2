import { Request, Response, NextFunction } from 'express';
import { IJwtService } from '../../domain/ports/services/jwt.service.port.js';
import { ValidationException } from '../../shared/exceptions/validation.exception.js';
export class AutenticacionMiddleware {
  constructor(private jwtService: IJwtService) {}
  ejecutar = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        throw new ValidationException('Token no proporcionado');
      }
      const token = authHeader.split(' ')[1];
      if (!token) {
        throw new ValidationException('Formato de token inválido');
      }
      // Verificar token (de forma sincrónica en el middleware)
      this.jwtService.verificar(token).then((payload) => {
        (req as any).usuario = payload;
        next();
      }).catch(() => {
         res.status(401).json({ error: 'Token inválido o expirado' });
      });
    } catch (error) {
      res.status(401).json({ error: (error as Error).message });
    }
  };
}