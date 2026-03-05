import { Request, Response } from "express";
import { ImportarProyectoUseCase } from "../../../domain/use-cases/importar-proyecto.use-case.js";
import { ImportarProyectoDTO } from "../../../application/dtos/importar-proyecto.dto.js";
import { ListarProyectosUseCase } from "../../../domain/use-cases/listar-proyecto.use-case.js";
import { ObtenerBeneficiariosUseCase } from "../../../domain/use-cases/obtener-beneficiarios.use-case.js";
import { ObtenerBeneficiariosDTO } from "../../../application/dtos/obtener-beneficiarios.dto.js";
import { EliminarProyectoUseCase } from "../../../domain/use-cases/eliminar-proyecto.use-case.js";
import { ActualizarProyectoUseCase } from "../../../domain/use-cases/actualizar-proyecto.use-case.js";
import { DuplicarProyectoUseCase } from "../../../domain/use-cases/duplicar-proyecto.use-case.js";
import { ActualizarProyectoDTO } from "../../../application/dtos/actualizar-proyecto.dto.js";
import { DuplicarProyectoDTO } from "../../../application/dtos/duplicar-proyecto.dto.js";
import { EditarPilaUseCase } from "../../../domain/use-cases/editar-pila.use-case.js";
import { EditarPilaDTO } from "../../../application/dtos/editar-pila.dto.js";
import { AgregarCampoUseCase } from "../../../domain/use-cases/agregar-campo.use-case.js";
import { AgregarCampoDTO } from "../../../application/dtos/agregar-campo.dto.js";

export class ProyectoController {
  constructor(
    private importarProyectoUseCase: ImportarProyectoUseCase,
    private listarProyectos: ListarProyectosUseCase,
    private obtenerBeneficiariosUseCase: ObtenerBeneficiariosUseCase,
    private eliminarProyectoUseCase: EliminarProyectoUseCase,
    private actualizarProyectoUseCase: ActualizarProyectoUseCase,
    private duplicarProyectoUseCase: DuplicarProyectoUseCase,
    private editarPilaUseCase: EditarPilaUseCase,
    private agregarCampoUseCase: AgregarCampoUseCase,
  ) {}

  async importar(req: Request, res: Response): Promise<void> {
    try {
      const { proyectoId, nombre, columnMappings, data } = req.body;
      const usuarioId = (req as any).usuario?.userId;

      const dto = new ImportarProyectoDTO(nombre, columnMappings, data, proyectoId);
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

  async eliminar(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      if (!id) {
        res.status(400).json({ error: "El id del proyecto es requerido" });
        return;
      }

      await this.eliminarProyectoUseCase.ejecutar(id);
      res.status(200).json({ message: "Proyecto eliminado exitosamente" });
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async actualizar(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const dto = ActualizarProyectoDTO.validar({ id, ...req.body });
      const resultado = await this.actualizarProyectoUseCase.ejecutar(dto);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async duplicar(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const usuarioId = (req as any).usuario?.userId;
      const dto = DuplicarProyectoDTO.validar({ proyectoId: id, ...req.body });
      const resultado = await this.duplicarProyectoUseCase.ejecutar(dto, usuarioId);
      res.status(201).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async editarPila(req: Request, res: Response): Promise<void> {
    try {
      const usuarioId = (req as any).usuario?.userId;
      const dto = EditarPilaDTO.validar(req.body);
      const resultado = await this.editarPilaUseCase.ejecutar(dto, usuarioId);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async agregarCampo(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const usuarioId = (req as any).usuario?.userId;
      const dto = AgregarCampoDTO.validar({ proyectoId: id, ...req.body });
      const resultado = await this.agregarCampoUseCase.ejecutar(dto, usuarioId);
      res.status(201).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }
}
