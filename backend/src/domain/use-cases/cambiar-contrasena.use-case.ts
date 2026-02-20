import { Usuario } from '../entities/usuario.entity.js';
import { Contrasena } from '../value-objects/contrasena.vo.js';
import { IUsuarioRepository } from '../ports/repositories/usuario.repository.port.js';
import { IContrasenaEncriptacionService } from '../ports/services/contrasena-encriptacion.service.port.js';
import { UsuarioNoEncontradoException } from '../../shared/exceptions/usuario-no-encontrado.exception.js';

export class CambiarContrasenaUseCase {
  constructor(
    private usuarioRepository: IUsuarioRepository,
    private contrasenaService: IContrasenaEncriptacionService
  ) {}

  async ejecutar(usuarioId: string, nuevaContrasena: string): Promise<void> {
    // Obtener usuario
    const usuario = await this.usuarioRepository.obtenerPorId(usuarioId);
    if (!usuario) {
      throw new UsuarioNoEncontradoException('Usuario no encontrado');
    }

    // Validar nueva contraseña (Contrasena VO lanza excepción si no es válida)
    new Contrasena(nuevaContrasena);

    // Hashear la contraseña
    const passwordHasheada = await this.contrasenaService.hashear(nuevaContrasena);

    // Crear usuario con password hasheada usando Parameter Object
    const usuarioConPasswordHasheada = new Usuario({
      id: usuario.obtenerId(),
      email: usuario.email,
      password: passwordHasheada,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      segundoNombre: usuario.segundoNombre,
      segundoApellido: usuario.segundoApellido,
      rolId: usuario.obtenerRolId(),
      estado: usuario.obtenerEstado(),
      fechaCreacion: usuario.obtenerFechaCreacion(),
      fechaActualizacion: new Date(),
    });

    // Guardar cambios
    await this.usuarioRepository.actualizar(usuarioConPasswordHasheada);
  }
}
