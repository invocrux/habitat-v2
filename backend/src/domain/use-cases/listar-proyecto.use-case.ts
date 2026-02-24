import { IProyectoRepository, ProyectoConUsuario } from "../ports/repositories/proyecto.repository.port.js";

export class ListarProyectosUseCase {
  constructor(private readonly proyectoRepository: IProyectoRepository) {}

  async ejecutar(): Promise<ProyectoConUsuario[]> {
    return this.proyectoRepository.listarConUsuario();
  }
}
