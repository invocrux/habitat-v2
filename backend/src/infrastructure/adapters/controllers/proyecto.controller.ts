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
import { EliminarCampoUseCase } from "../../../domain/use-cases/eliminar-campo.use-case.js";
import { EliminarCampoDTO } from "../../../application/dtos/eliminar-campo.dto.js";
import { ActualizarCampoUseCase } from "../../../domain/use-cases/actualizar-campo.use-case.js";
import { ActualizarCampoDTO } from "../../../application/dtos/actualizar-campo.dto.js";
import { CambiarFaseBeneficiariosUseCase } from "../../../domain/use-cases/cambiar-fase-beneficiarios.use-case.js";
import { CambiarFaseBeneficiariosDTO } from "../../../application/dtos/cambiar-fase-beneficiarios.dto.js";
import { FaseBeneficiario } from "../../../domain/entities/beneficiario.entity.js";
import { IHistorialBeneficiarioRepository } from "../../../domain/ports/repositories/historial-beneficiario.repository.port.js";
import { ActualizarCeldasUseCase } from "../../../domain/use-cases/actualizar-celdas.use-case.js";
import { ActualizarCeldasDTO } from "../../../application/dtos/actualizar-celdas.dto.js";
import { ObtenerValoresIdentificadorUseCase } from "../../../domain/use-cases/obtener-valores-identificador.use-case.js";
import { ReordenarCamposUseCase } from "../../../domain/use-cases/reordenar-campos.use-case.js";
import { ReordenarCamposDTO } from "../../../application/dtos/reordenar-campos.dto.js";
import { ObtenerColumnasProyectoUseCase } from "../../../domain/use-cases/obtener-columnas-proyecto.use-case.js";
import { ObtenerColumnasProyectoDTO } from "../../../application/dtos/obtener-columnas-proyecto.dto.js";
import { ToggleEsBasicoUseCase } from "../../../domain/use-cases/toggle-es-basico.use-case.js";
import { EliminarBeneficiarioUseCase } from "../../../domain/use-cases/eliminar-beneficiario.use-case.js";
import { EliminarBeneficiarioDTO } from "../../../application/dtos/eliminar-beneficiario.dto.js";
import { ConfigurarCamposFaseUseCase } from "../../../domain/use-cases/configurar-campos-fase.use-case.js";
import { PreviewTipoCampoUseCase } from "../../../domain/use-cases/preview-tipo-campo.use-case.js";
import { PreviewTipoCampoDTO } from "../../../application/dtos/preview-tipo-campo.dto.js";
import { ConfigurarCampoUseCase } from "../../../domain/use-cases/configurar-campo.use-case.js";
import { ConfigurarCampoDTO } from "../../../application/dtos/configurar-campo.dto.js";

type PrismaLikeError = Error & {
  code?: string;
  meta?: unknown;
};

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
    private eliminarCampoUseCase: EliminarCampoUseCase,
    private actualizarCampoUseCase: ActualizarCampoUseCase,
    private cambiarFaseBeneficiariosUseCase: CambiarFaseBeneficiariosUseCase,
    private historialRepository: IHistorialBeneficiarioRepository,
    private actualizarCeldasUseCase: ActualizarCeldasUseCase,
    private obtenerValoresIdentificadorUseCase: ObtenerValoresIdentificadorUseCase,
    private reordenarCamposUseCase: ReordenarCamposUseCase,
    private obtenerColumnasProyectoUseCase: ObtenerColumnasProyectoUseCase,
    private toggleEsBasicoUseCase: ToggleEsBasicoUseCase,
    private eliminarBeneficiarioUseCase: EliminarBeneficiarioUseCase,
    private configurarCamposFaseUseCase: ConfigurarCamposFaseUseCase,
    private previewTipoCampoUseCase: PreviewTipoCampoUseCase,
    private configurarCampoUseCase: ConfigurarCampoUseCase,
  ) {}

  async importar(req: Request, res: Response): Promise<void> {
    try {
      const { proyectoId, nombre, columnMappings, data, duplicateAction, fase } = req.body;
      const usuarioId = (req as any).usuario?.userId;

      const dto = new ImportarProyectoDTO(nombre, columnMappings, data, proyectoId, duplicateAction, fase);
      const resultado = await this.importarProyectoUseCase.ejecutar(dto, usuarioId);

      res.status(201).json(resultado);
    } catch (error) {
      const importError = error as PrismaLikeError;

      console.error("[ProyectoController.importar] Error real:", {
        message: importError.message,
        code: importError.code,
        meta: importError.meta,
        stack: importError.stack,
      });

      if (
        importError.code === "P2028" ||
        /transaction already closed|interactive transaction|timed out/i.test(
          importError.message ?? "",
        )
      ) {
        res.status(500).json({
          error:
            "La importación falló mientras el servidor guardaba un lote grande de registros. El proceso agotó el tiempo disponible en base de datos.",
        });
        return;
      }

      res.status(400).json({
        error: importError.message || "Error validando la importación",
      });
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

  async eliminarCampo(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.id as string;
      const campoId = req.params.campoId as string;
      const dto = EliminarCampoDTO.validar({ proyectoId, campoId });
      await this.eliminarCampoUseCase.ejecutar(dto);
      res.status(200).json({ message: "Campo eliminado exitosamente" });
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async actualizarCampo(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.id as string;
      const campoId = req.params.campoId as string;
      const dto = ActualizarCampoDTO.validar({ proyectoId, campoId, ...req.body });
      const resultado = await this.actualizarCampoUseCase.ejecutar(dto);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async cambiarFase(req: Request, res: Response): Promise<void> {
    try {
      const usuarioId = (req as any).usuario?.userId;
      const { proyectoId, cedulas, faseDestino } = req.body;

      // Validación básica
      if (!proyectoId || !cedulas || !faseDestino) {
        res.status(400).json({
          error: "Se requieren proyectoId, cedulas y faseDestino",
        });
        return;
      }

      if (!Array.isArray(cedulas) || cedulas.length === 0) {
        res.status(400).json({
          error: "cedulas debe ser un array con al menos un elemento",
        });
        return;
      }

      // Validar que faseDestino sea un valor válido del enum
      if (!Object.values(FaseBeneficiario).includes(faseDestino)) {
        res.status(400).json({
          error: `faseDestino debe ser uno de: ${Object.values(FaseBeneficiario).join(", ")}`,
        });
        return;
      }

      const dto: CambiarFaseBeneficiariosDTO = {
        proyectoId,
        cedulas,
        faseDestino,
      };

      const resultado = await this.cambiarFaseBeneficiariosUseCase.ejecutar(dto, usuarioId);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async obtenerHistorial(req: Request, res: Response): Promise<void> {
    try {
      const beneficiarioId = req.params.beneficiarioId as string;

      if (!beneficiarioId) {
        res.status(400).json({ error: "El id del beneficiario es requerido" });
        return;
      }

      const historial = await this.historialRepository.obtenerPorBeneficiarioId(beneficiarioId);

      // Mapear a formato de respuesta
      const response = historial.map((h) => ({
        id: h.id,
        beneficiarioId: h.beneficiarioId,
        tipoEvento: h.tipoEvento,
        descripcion: h.descripcion,
        datosAnteriores: h.datosAnteriores,
        datosNuevos: h.datosNuevos,
        usuarioId: h.usuarioId,
        usuarioNombre: h.usuarioNombre,
        usuarioRol: h.usuarioRol,
        fechaEvento: h.fechaEvento.toISOString(),
        metadata: h.metadata,
      }));

      res.status(200).json(response);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async actualizarCeldas(req: Request, res: Response): Promise<void> {
    try {
      const usuarioId = (req as any).usuario?.userId;
      const dto = ActualizarCeldasDTO.validar(req.body);
      const resultado = await this.actualizarCeldasUseCase.ejecutar(dto, usuarioId);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async reordenarCampos(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.id as string;
      const { campos } = req.body;

      if (!Array.isArray(campos) || campos.length === 0) {
        res.status(400).json({ error: "campos debe ser un array con al menos un elemento" });
        return;
      }

      const dto: ReordenarCamposDTO = { proyectoId, campos };
      await this.reordenarCamposUseCase.ejecutar(dto);
      res.status(200).json({ message: "Campos reordenados exitosamente" });
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async obtenerValoresIdentificador(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      if (!id) {
        res.status(400).json({ error: "El id del proyecto es requerido" });
        return;
      }
      const resultado = await this.obtenerValoresIdentificadorUseCase.ejecutar(id);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async obtenerColumnas(req: Request, res: Response): Promise<void> {
    try {
      const dto = ObtenerColumnasProyectoDTO.validar(req.params);
      const resultado = await this.obtenerColumnasProyectoUseCase.ejecutar(dto);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async toggleEsBasico(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.id as string;
      const campoId = req.params.campoId as string;
      const { esBasico, faseActual } = req.body;

      if (typeof esBasico !== "boolean") {
        res.status(400).json({ error: "esBasico debe ser un booleano" });
        return;
      }

      const resultado = await this.toggleEsBasicoUseCase.ejecutar({ proyectoId, campoId, esBasico, faseActual: faseActual ?? null });
      res.status(200).json(resultado);
    } catch (error) {
      console.error("[toggleEsBasico] error:", error);
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async eliminarBeneficiario(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.id as string;
      const beneficiarioId = req.params.beneficiarioId as string;
      const usuarioId = (req as any).usuario?.userId;

      const dto = new EliminarBeneficiarioDTO(proyectoId, beneficiarioId);
      await this.eliminarBeneficiarioUseCase.ejecutar(dto, usuarioId);
      res.status(200).json({ message: "Beneficiario eliminado exitosamente" });
    } catch (error) {
      console.error("[eliminarBeneficiario] error:", error);
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async configurarCamposFase(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.id as string;
      const { campos, faseActual } = req.body;

      if (!Array.isArray(campos) || campos.length === 0) {
        res.status(400).json({ error: "campos debe ser un array con al menos un elemento" });
        return;
      }

      if (!faseActual || typeof faseActual !== "string") {
        res.status(400).json({ error: "faseActual es requerido" });
        return;
      }

      const resultado = await this.configurarCamposFaseUseCase.ejecutar({ proyectoId, faseActual, campos });
      res.status(200).json(resultado);
    } catch (error) {
      console.error("[configurarCamposFase] error:", error);
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async previewTipoCampo(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.id as string;
      const campoId = req.params.campoId as string;
      const dto = PreviewTipoCampoDTO.validar({ proyectoId, campoId, ...req.body });
      const resultado = await this.previewTipoCampoUseCase.ejecutar(dto);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async configurarCampo(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.id as string;
      const campoId = req.params.campoId as string;
      const dto = ConfigurarCampoDTO.validar({ proyectoId, campoId, ...req.body });
      const resultado = await this.configurarCampoUseCase.ejecutar(dto);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }
}
