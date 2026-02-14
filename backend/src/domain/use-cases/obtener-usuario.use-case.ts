import { Usuario } from '../entities/usuario.entity.js';
import { IUsuarioRepository } from '../ports/repositories/usuario.repository.port.js';
import { UsuarioNoEncontradoException } from '../../shared/exceptions/usuario-no-encontrado.exception.js';
export class ObtenerUsuarioUseCase {
  constructor(private usuarioRepository: IUsuarioRepository) {}
  async ejecutar(id: string): Promise<Usuario> {
    const usuario = await this.usuarioRepository.obtenerPorId(id);
    
    if (!usuario) {
      throw new UsuarioNoEncontradoException(`El usuario con ID ${id} no existe`);
    }
    return usuario;
  }
}