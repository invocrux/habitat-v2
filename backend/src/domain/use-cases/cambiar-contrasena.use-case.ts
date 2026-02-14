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
    // Usar el método cambiarContrasena() de la Entity
    const usuarioActualizado = usuario.cambiarContrasena(new Contrasena(nuevaContrasena));
    // Crear usuario con password hasheada
    const usuarioConPasswordHasheada = new Usuario(
      usuarioActualizado.obtenerId(),
      usuarioActualizado.email,
      passwordHasheada,
      usuarioActualizado.nombre,
      usuarioActualizado.apellido,
      usuarioActualizado.obtenerRolId(),
      usuarioActualizado.obtenerEstado(),
      usuarioActualizado.obtenerFechaCreacion(),
      usuarioActualizado.obtenerFechaActualizacion()
    );
    // Guardar cambios
    await this.usuarioRepository.actualizar(usuarioConPasswordHasheada);
  }
}