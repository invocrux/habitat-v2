import { Request, Response, NextFunction } from 'express';
import { ValidationException } from '../../shared/exceptions/validation.exception.js';
import { RolUsuario } from '../../shared/enums/rol-usuario.enum.js';
export class AutorizacionMiddleware {
  rolesPermitidos: string[];
  constructor(rolesPermitidos: string[]) {
    this.rolesPermitidos = rolesPermitidos;
  }
  ejecutar = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const usuario = (req as any).usuario;
      if (!usuario) {
        throw new ValidationException('Usuario no autenticado');
      }
      if (!this.rolesPermitidos.includes(usuario.rolId)) {
        res.status(403).json({ error: 'No tienes permisos para esta acción' });
        return;
      }
      next();
    } catch (error) {
      res.status(403).json({ error: (error as Error).message });
    }
  };
}