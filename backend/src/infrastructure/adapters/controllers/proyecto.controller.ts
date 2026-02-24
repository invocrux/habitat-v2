import { Request, Response } from "express";
import { ImportarProyectoUseCase } from "../../../domain/use-cases/importar-proyecto.use-case.js";
import { ImportarProyectoDTO } from "../../../application/dtos/importar-proyecto.dto.js";
import { ListarProyectosUseCase } from "../../../domain/use-cases/listar-proyecto.use-case.js";
import { ObtenerBeneficiariosUseCase } from "../../../domain/use-cases/obtener-beneficiarios.use-case.js";
import { ObtenerBeneficiariosDTO } from "../../../application/dtos/obtener-beneficiarios.dto.js";

export class ProyectoController {
  constructor(
    private importarProyectoUseCase: ImportarProyectoUseCase,
    private listarProyectos: ListarProyectosUseCase,
    private obtenerBeneficiariosUseCase: ObtenerBeneficiariosUseCase,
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

  async obtenerBeneficiarios(req: Request, res: Response): Promise<void> {
    try {
      const dto = ObtenerBeneficiariosDTO.validar(req.body);
      const resultado = await this.obtenerBeneficiariosUseCase.ejecutar(dto);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }
}
