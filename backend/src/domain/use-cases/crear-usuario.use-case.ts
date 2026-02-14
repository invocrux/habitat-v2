import { Usuario } from '../entities/usuario.entity.js';
// import { IUsuarioRepository } from '../ports/repositories/usuario.repository.port.js'; este era el que estaba antes
import { IContrasenaEncriptacionService } from '../ports/services/contrasena-encriptacion.service.port.js';
import { ValidationException } from '../../shared/exceptions/validation.exception.js';
import { UsuarioPrismaRepository } from '../../infrastructure/adapters/repositories/usuario.prisma.repository.js';

export class CrearUsuarioUseCase {
  constructor(
    private usuarioRepository: UsuarioPrismaRepository,
    private contrasenaService: IContrasenaEncriptacionService
  ) {}
  async ejecutar(
    email: string,
    password: string,
    nombre: string,
    apellido?: string,
    rolId: string = '6b0b19b2-16c1-43f3-957c-d3f9f0c95c24'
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
    // Guardar en la BD y obtener el usuario con ID real
    const usuarioCreado = await this.usuarioRepository.guardar(usuarioConPasswordHasheada);
    return usuarioCreado;
  }
}