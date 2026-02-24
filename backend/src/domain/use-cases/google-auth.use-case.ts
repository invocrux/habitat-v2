import { IUsuarioRepository } from '../ports/repositories/usuario.repository.port.js';
import { IJwtService } from '../ports/services/jwt.service.port.js';
import { IGoogleAuthService, GoogleUserPayload } from '../ports/services/google-auth.service.port.js';
import { AuthResponse } from '../../application/inputs/usuario.inputs.js';
import { Usuario } from '../entities/usuario.entity.js';
export class AutenticarGoogleUseCase {
  constructor(
    private usuarioRepository: IUsuarioRepository,
    private jwtService: IJwtService,
    private googleAuthService: IGoogleAuthService
  ) {}
  async ejecutar(code: string): Promise<AuthResponse> {
    // 1. Intercambiar code por datos del usuario con Google
    const googleUser = await this.googleAuthService.verificarCode(code);
    // 2. Buscar usuario por email
    let usuario = await this.usuarioRepository.obtenerPorEmail(googleUser.email);
    if (usuario) {
      // 3a. Usuario existe → vincular googleId si no lo tiene
      if (!usuario.obtenerGoogleId()) {
        usuario = usuario.vincularGoogle(googleUser.googleId);
        await this.usuarioRepository.actualizar(usuario);
      }
    } else {
      // 3b. Usuario no existe → crear nuevo
      usuario = Usuario.crearDesdeGoogle(googleUser);
      usuario = await this.usuarioRepository.guardar(usuario);
    }
    // 4. Generar JWT
    const token = await this.jwtService.generar({
      userId: usuario.obtenerId(),
      email: usuario.obtenerEmail(),
      rolId: usuario.obtenerRolId(),
    });
    return {
      token,
      usuario: {
        id: usuario.obtenerId(),
        email: usuario.obtenerEmail(),
        nombre: usuario.obtenerNombre(),
        apellido: usuario.obtenerApellido(),
        rolId: usuario.obtenerRolId(),
        photoUrl: usuario.obtenerPhotoUrlODefault(),
      },
    };
  }
}