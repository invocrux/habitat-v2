import { Usuario } from "../../entities/usuario.entity.js";

export interface IUsuarioRepository {
  guardar(usuario: Usuario): Promise<Usuario>;
  obtenerPorId(id: string): Promise<Usuario | null>;
  obtenerPorEmail(email: string): Promise<Usuario | null>;
  actualizar(usuario: Usuario): Promise<void>;
  eliminar(id: string): Promise<void>;
}