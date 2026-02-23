import { Usuario } from '../entities/usuario.entity.js';
import { IContrasenaEncriptacionService } from '../ports/services/contrasena-encriptacion.service.port.js';
import { ValidationException } from '../../shared/exceptions/validation.exception.js';
import { UsuarioPrismaRepository } from '../../infrastructure/adapters/repositories/usuario.prisma.repository.js';
import { CrearUsuarioInput } from '../../application/inputs/usuario.inputs.js';

export class CrearUsuarioUseCase {
  constructor(
    private usuarioRepository: UsuarioPrismaRepository,
    private contrasenaService: IContrasenaEncriptacionService,
  ) {}

  async ejecutar(input: CrearUsuarioInput): Promise<Usuario> {
    const { email, password } = input;

    // Verificar que el email no exista
    const usuarioExistente = await this.usuarioRepository.obtenerPorEmail(email);
    if (usuarioExistente) {
      throw new ValidationException('El email ya está registrado');
    }

    // Crear la Entity Usuario (esto valida automáticamente con Value Objects)
    const usuario = Usuario.crear(input);

    // Hashear la contraseña
    const passwordHasheada = await this.contrasenaService.hashear(password);

    // Crear un nuevo usuario con la contraseña hasheada para guardar
    const usuarioParaGuardar = new Usuario({
      id: usuario.obtenerId(),
      email: usuario.email,
      password: passwordHasheada,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      segundoNombre: usuario.segundoNombre,
      segundoApellido: usuario.segundoApellido,
      rolId: usuario.obtenerRolId(),
      estado: usuario.obtenerEstado(),
    });

    // Guardar en la BD y obtener el usuario con ID real
    const usuarioCreado = await this.usuarioRepository.guardar(usuarioParaGuardar);
    return usuarioCreado;
  }
}
