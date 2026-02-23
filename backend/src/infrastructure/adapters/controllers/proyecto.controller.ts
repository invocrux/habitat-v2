import { Request, Response } from "express";
import { ImportarProyectoUseCase } from "../../../domain/use-cases/importar-proyecto.use-case.js";
import { ImportarProyectoDTO } from "../../../application/dtos/importar-proyecto.dto.js";

export class ProyectoController {
  constructor(private importarProyectoUseCase: ImportarProyectoUseCase) {}

  async importar(req: Request, res: Response): Promise<void> {
    try {
      const { nombre, columnMappings, data } = req.body;
      const usuarioId = (req as any).usuarioId;

      const dto = new ImportarProyectoDTO(nombre, columnMappings, data);
      const resultado = await this.importarProyectoUseCase.ejecutar(dto, usuarioId);

      res.status(201).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }
}
