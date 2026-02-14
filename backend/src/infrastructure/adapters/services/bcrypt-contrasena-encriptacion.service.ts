import bcrypt from 'bcrypt';
import { IContrasenaEncriptacionService } from '../../../domain/ports/services/contrasena-encriptacion.service.port.js';
export class BcryptContrasenaEncriptacionService implements IContrasenaEncriptacionService {
  private readonly SALT_ROUNDS = 10;
  async hashear(contrasena: string): Promise<string> {
    return await bcrypt.hash(contrasena, this.SALT_ROUNDS);
  }
  async verificar(contrasena: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(contrasena, hash);
  }
}