import { Request, Response } from "express";
import { CrearTablaConsolidadaUseCase } from "../../../domain/use-cases/crear-tabla-consolidada.use-case.js";
import { ListarTablasConsolidadasUseCase } from "../../../domain/use-cases/listar-tablas-consolidadas.use-case.js";
import { EliminarTablaConsolidadaUseCase } from "../../../domain/use-cases/eliminar-tabla-consolidada.use-case.js";
import { ObtenerDatosTablaConsolidadaUseCase } from "../../../domain/use-cases/obtener-datos-tabla-consolidada.use-case.js";
import { ObtenerValoresUnicosCampoUseCase } from "../../../domain/use-cases/obtener-valores-unicos-campo.use-case.js";
import { CalcularCantidadTablaConsolidadaUseCase } from "../../../domain/use-cases/calcular-cantidad-tabla-consolidada.use-case.js";
import { ActualizarTablaConsolidadaUseCase } from "../../../domain/use-cases/actualizar-tabla-consolidada.use-case.js";

export class ConsolidadoController {
  constructor(
    private readonly crearTablaConsolidadaUseCase: CrearTablaConsolidadaUseCase,
    private readonly actualizarTablaConsolidadaUseCase: ActualizarTablaConsolidadaUseCase,
    private readonly listarTablasConsolidadasUseCase: ListarTablasConsolidadasUseCase,
    private readonly eliminarTablaConsolidadaUseCase: EliminarTablaConsolidadaUseCase,
    private readonly obtenerDatosTablaConsolidadaUseCase: ObtenerDatosTablaConsolidadaUseCase,
    private readonly obtenerValoresUnicosCampoUseCase: ObtenerValoresUnicosCampoUseCase,
    private readonly calcularCantidadTablaConsolidadaUseCase: CalcularCantidadTablaConsolidadaUseCase,
  ) {}

  async crearTabla(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.proyectoId as string;
      const usuarioId = (req as any).usuario?.userId;
      const { nombre, tipo, columnas, config, autoCharts } = req.body;

      const resultado = await this.crearTablaConsolidadaUseCase.ejecutar(
        { proyectoId, nombre, tipo: tipo ?? "DATOS", columnas: columnas ?? [], config, autoCharts },
        usuarioId,
      );

      res.status(201).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async actualizarTabla(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.proyectoId as string;
      const tablaId = req.params.tablaId as string;
      const { nombre, tipo, columnas, config, autoCharts } = req.body;

      const resultado = await this.actualizarTablaConsolidadaUseCase.ejecutar(proyectoId, tablaId, {
        nombre,
        tipo: tipo ?? "DATOS",
        columnas: columnas ?? [],
        config,
        autoCharts: autoCharts ?? true,
      });

      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async listarTablas(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.proyectoId as string;
      const resultado = await this.listarTablasConsolidadasUseCase.ejecutar(proyectoId);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async eliminarTabla(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.proyectoId as string;
      const tablaId = req.params.tablaId as string;
      await this.eliminarTablaConsolidadaUseCase.ejecutar(proyectoId, tablaId);
      res.status(204).send();
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async obtenerDatos(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.proyectoId as string;
      const tablaId = req.params.tablaId as string;
      const resultado = await this.obtenerDatosTablaConsolidadaUseCase.ejecutar(proyectoId, tablaId);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async obtenerValoresUnicosCampo(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.proyectoId as string;
      const columnaId = req.params.columnaId as string;
      const resultado = await this.obtenerValoresUnicosCampoUseCase.ejecutar(
        proyectoId,
        columnaId,
      );
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async calcularCantidad(req: Request, res: Response): Promise<void> {
    try {
      const proyectoId = req.params.proyectoId as string;
      const { condiciones, filtroResponsable } = req.body;
      const resultado = await this.calcularCantidadTablaConsolidadaUseCase.ejecutar(
        proyectoId,
        {
          condiciones: condiciones ?? [],
          filtroResponsable,
        },
      );
      res.status(200).json(resultado);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }
}
