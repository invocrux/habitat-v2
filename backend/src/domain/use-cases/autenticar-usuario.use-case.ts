import { IUsuarioRepository } from '../ports/repositories/usuario.repository.port.js';
import { IContrasenaEncriptacionService } from '../ports/services/contrasena-encriptacion.service.port.js';
import { IJwtService } from '../ports/services/jwt.service.port.js';
import { ValidationException } from '../../shared/exceptions/validation.exception.js';
import { UsuarioNoEncontradoException } from '../../shared/exceptions/usuario-no-encontrado.exception.js';
import { AuthResponse } from '../../application/inputs/usuario.inputs.js';

export class AutenticarUsuarioUseCase {
  constructor(
    private usuarioRepository: IUsuarioRepository,
    private contrasenaService: IContrasenaEncriptacionService,
    private jwtService: IJwtService
  ) {}
  async ejecutar(email: string, password: string): Promise<AuthResponse> {
    // Buscar usuario por email
    const usuario = await this.usuarioRepository.obtenerPorEmail(email);
    if (!usuario) {
      throw new UsuarioNoEncontradoException('El email no está registrado');
    }
    // Verificar contraseña
    const esValida = await this.contrasenaService.verificar(password, usuario.obtenerPassword());
    if (!esValida) {
      throw new ValidationException('La contraseña es incorrecta');
    }
    // Generar token JWT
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
      }
    };
  }
}