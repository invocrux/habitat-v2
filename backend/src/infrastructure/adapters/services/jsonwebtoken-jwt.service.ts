import jwt from 'jsonwebtoken';
import { IJwtService } from '../../../domain/ports/services/jwt.service.port.js';
import { ValidationException } from '../../../shared/exceptions/validation.exception.js';
export class JsonwebtokenJwtService implements IJwtService {
  private readonly SECRET_KEY = process.env.JWT_SECRET || 'Conquista2!0';
  private readonly EXPIRATION = '24h';
  async generar(payload: Record<string, any>): Promise<string> {
    return jwt.sign(payload, this.SECRET_KEY, {
      expiresIn: this.EXPIRATION,
    });
  }
  async verificar(token: string): Promise<Record<string, any>> {
    try {
      const decoded = jwt.verify(token, this.SECRET_KEY);
      return decoded as Record<string, any>;
    } catch (error) {
      throw new ValidationException('Token inválido o expirado');
    }
  }
}