import { Usuario } from '../entities/usuario.entity.js';
import { IUsuarioRepository } from '../ports/repositories/usuario.repository.port.js';
import { IContrasenaEncriptacionService } from '../ports/services/contrasena-encriptacion.service.port.js';
import { ValidationException } from '../../shared/exceptions/validation.exception.js';

export class CrearUsuarioUseCase {
  constructor(
    private usuarioRepository: IUsuarioRepository,
    private contrasenaService: IContrasenaEncriptacionService
  ) {}
  async ejecutar(
    email: string,
    password: string,
    nombre: string,
    apellido?: string,
    rolId: string = 'default-role-id'
  ): Promise<Usuario> {
    // Verificar que el email no exista
    const usuarioExistente = await this.usuarioRepository.obtenerPorEmail(email);
    if (usuarioExistente) {
      throw new ValidationException('El email ya está registrado');
    }
    // Crear la Entity Usuario (esto valida automáticamente)
    const usuario = Usuario.crear('temp-id', email, password, nombre, apellido, rolId);
    // Hashear la contraseña
    const passwordHasheada = await this.contrasenaService.hashear(password);
    // Crear un nuevo usuario con la contraseña hasheada
    const usuarioConPasswordHasheada = new Usuario(
      usuario.obtenerId(),
      usuario.email,
      passwordHasheada,
      usuario.nombre,
      usuario.apellido,
      usuario.obtenerRolId(),
      usuario.obtenerEstado()
    );
    // Guardar en la BD
    await this.usuarioRepository.guardar(usuarioConPasswordHasheada);
    return usuarioConPasswordHasheada;
  }
}