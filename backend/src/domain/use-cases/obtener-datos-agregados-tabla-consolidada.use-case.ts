import { ITablaConsolidadaRepository } from "../ports/repositories/tabla-consolidada.repository.port.js";
import { IBeneficiarioRepository } from "../ports/repositories/beneficiario.repository.port.js";
import { ConfigTablaAgregacion } from "../entities/tabla-consolidada.entity.js";

export interface ItemAgregacion {
  valor: string;
  count: number;
}

export interface DatosAgregadosResponse {
  campoLabel: string;
  items: ItemAgregacion[];
  total: number;
}

export class ObtenerDatosAgregadosTablaConsolidadaUseCase {
  constructor(
    private readonly tablaConsolidadaRepository: ITablaConsolidadaRepository,
    private readonly beneficiarioRepository: IBeneficiarioRepository,
  ) {}

  async ejecutar(proyectoId: string, tablaId: string): Promise<DatosAgregadosResponse> {
    const tablas = await this.tablaConsolidadaRepository.listarTablasPorProyecto(proyectoId);
    const tabla = tablas.find((t) => t.id === tablaId);

    if (!tabla) {
      throw new Error("Tabla no encontrada");
    }

    if (tabla.tipo !== "AGREGACION" || !tabla.config) {
      throw new Error("Esta tabla no es de tipo AGREGACION o no tiene configuración");
    }

    const config = tabla.config as ConfigTablaAgregacion;

    // Obtener conteo agrupado por valor del campo agrupador
    const conteo = await this.beneficiarioRepository.contarPorValorCampo(
      proyectoId,
      config.campoAgrupadorId,
    );

    // Si el campo tiene opciones definidas (LIST), usarlas como base para que
    // aparezcan todos los valores aunque el conteo sea 0
    const opcionesBase = config.campoAgrupadorOpciones ?? [];

    let items: ItemAgregacion[];

    if (opcionesBase.length > 0) {
      // Mostrar todas las opciones, con 0 las que no tengan beneficiarios
      items = opcionesBase.map((opcion) => ({
        valor: opcion,
        count: conteo.find((c) => c.valor === opcion)?.count ?? 0,
      }));

      // Agregar valores que existan en DB pero no estén en opciones (datos legacy)
      for (const c of conteo) {
        if (!opcionesBase.includes(c.valor)) {
          items.push({ valor: c.valor, count: c.count });
        }
      }
    } else {
      items = conteo;
    }

    const total = items.reduce((sum, item) => sum + item.count, 0);

    return {
      campoLabel: config.campoAgrupadorLabel,
      items,
      total,
    };
  }
}
