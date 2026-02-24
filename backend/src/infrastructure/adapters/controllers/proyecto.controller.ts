import { Request, Response } from "express";
import { ImportarProyectoUseCase } from "../../../domain/use-cases/importar-proyecto.use-case.js";
import { ImportarProyectoDTO } from "../../../application/dtos/importar-proyecto.dto.js";
import { ListarProyectosUseCase } from "../../../domain/use-cases/listar-proyecto.use-case.js";

export class ProyectoController {
  constructor(private importarProyectoUseCase: ImportarProyectoUseCase,
    private listarProyectos: ListarProyectosUseCase
  ) {}

  async importar(req: Request, res: Response): Promise<void> {
    try {
      const { nombre, columnMappings, data } = req.body;
      const usuarioId = (req as any).usuario?.userId;

      const dto = new ImportarProyectoDTO(nombre, columnMappings, data);
      const resultado = await this.importarProyectoUseCase.ejecutar(dto, usuarioId);

      res.status(201).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async listar(req: Request, res: Response): Promise<void> {
    try {
      const resultado = await this.listarProyectos.ejecutar();
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }
}
