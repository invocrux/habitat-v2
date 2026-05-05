import { PrismaClient } from "@prisma/client";
import { FaseBeneficiario } from "../../../domain/entities/beneficiario.entity.js";
import {
  CampoPersonalizado,
  TipoDato,
  TipoProceso,
  SeccionCampo,
  SECCIONES_VISIBLES,
} from "../../../domain/entities/campo-personalizado.entity.js";
import { ICampoPersonalizadoRepository } from "../../../domain/ports/repositories/campo-personalizado.repository.port.js";

export class CampoPersonalizadoPrismaReposity implements ICampoPersonalizadoRepository {
  constructor(private readonly prisma: PrismaClient) {}
  async crearCampo(campo: CampoPersonalizado): Promise<CampoPersonalizado> {
    const campoDB = await this.prisma.campoPersonalizado.create({
      data: {
        ...(campo.id && { id: campo.id }),
        proyecto_id: campo.proyectoId,
        fase: campo.fase,
        nombre: campo.nombre,
        tipo_dato: campo.tipoDato,
        opciones: campo.opciones,
        es_basico: campo.esBasico,
        es_identificador: campo.esIdentificador,
        define_proceso: campo.defineProceso,
        tipo_proceso: campo.tipoProceso,
        numero_etapa: campo.numeroEtapa,
        orden: campo.orden,
        seccion: campo.seccion,
        fase_configurada: campo.faseConfigurada,
        creado_by: campo.creadoBy,
        fecha_creacion: campo.fechaCreacion,
      },
    });
    return this.mapearDB(campoDB);
  }

  async crearMuchosCampos(
    campos: CampoPersonalizado[],
  ): Promise<CampoPersonalizado[]> {
    // Generar UUIDs antes del insert para poder retornarlos
    const { randomUUID } = await import("crypto");
    const camposConId = campos.map((b) => ({
      id: b.id || randomUUID(),
        proyecto_id: b.proyectoId,
        fase: b.fase,
        nombre: b.nombre,
        tipo_dato: b.tipoDato,
        opciones: b.opciones,
        es_basico: b.esBasico,
        es_identificador: b.esIdentificador,
        define_proceso: b.defineProceso,
        tipo_proceso: b.tipoProceso,
        numero_etapa: b.numeroEtapa,
        orden: b.orden,
        seccion: b.seccion,
        fase_configurada: b.faseConfigurada,
        creado_by: b.creadoBy,
      fecha_creacion: b.fechaCreacion,
    }));

    // Un solo INSERT con todos los registros
    await this.prisma.campoPersonalizado.createMany({
      data: camposConId,
    });

    // Retornar las entidades con los IDs generados
    return camposConId.map(
      (c) =>
        new CampoPersonalizado({
          id: c.id,
          proyectoId: c.proyecto_id,
          fase: c.fase as FaseBeneficiario | null,
          nombre: c.nombre,
          tipoDato: c.tipo_dato as TipoDato,
          opciones: c.opciones,
          esBasico: c.es_basico,
          esIdentificador: c.es_identificador,
          defineProceso: c.define_proceso,
          tipoProceso: c.tipo_proceso as TipoProceso | null,
          numeroEtapa: c.numero_etapa,
          orden: c.orden,
          seccion: (c.seccion as SeccionCampo) ?? SeccionCampo.SIN_CLASIFICAR,
          faseConfigurada: c.fase_configurada,
          creadoBy: c.creado_by,
          fechaCreacion: c.fecha_creacion,
        }),
    );
  }

  async obtenerCampoPorId(id: string): Promise<CampoPersonalizado | null> {
    const campoDB = await this.prisma.campoPersonalizado.findUnique({
      where: { id },
    });
    if (!campoDB) return null;
    return this.mapearDB(campoDB);
  }

  async obtenerCamposPorProyecto(
    proyectoId: string,
  ): Promise<CampoPersonalizado[]> {
    const camposDB = await this.prisma.campoPersonalizado.findMany({
      where: { proyecto_id: proyectoId },
    });
    return camposDB.map((b: any) => this.mapearDB(b));
  }

  async obtenerBasicosPorProyecto(
    proyectoId: string,
  ): Promise<CampoPersonalizado[]> {
    const camposDB = await this.prisma.campoPersonalizado.findMany({
      where: {
        proyecto_id: proyectoId,
        seccion: { in: ["VISIBLE_TODAS", "IDENTIFICADOR"] as any },
      },
    });
    return camposDB.map((b: any) => this.mapearDB(b));
  }

async obtenerCamposPorProyectoYFase(
    proyectoId: string,
    fase: FaseBeneficiario,
  ): Promise<CampoPersonalizado[]> {
    // Returns all columns that are visible for this phase:
    // - VISIBLE_TODAS, IDENTIFICADOR (global, always visible)
    // - VISIBLE_FASE, INICIO, ETAPA, FIN that belong to this phase
    const camposDB = await this.prisma.campoPersonalizado.findMany({
      where: {
        proyecto_id: proyectoId,
        OR: [
          // Global sections — always visible regardless of fase
          { seccion: "VISIBLE_TODAS" as any },
          { seccion: "IDENTIFICADOR" as any },
          // Phase-specific visible sections
          {
            fase,
            seccion: { in: ["VISIBLE_FASE", "INICIO", "ETAPA", "FIN"] as any },
          },
        ],
      },
    });
    return camposDB.map((b: any) => this.mapearDB(b));
  }

  async obtenerCampoIdentificador(
    proyectoId: string,
  ): Promise<CampoPersonalizado | null> {
    const campoDB = await this.prisma.campoPersonalizado.findFirst({
      where: {
        proyecto_id: proyectoId,
        seccion: "IDENTIFICADOR" as any,
      },
    });
    if (!campoDB) return null;
    return this.mapearDB(campoDB);
  }

  async obtenerCampoPorNombre(
    proyectoId: string,
    nombre: string,
  ): Promise<CampoPersonalizado | null> {
    // Búsqueda case-insensitive
    const camposBD = await this.prisma.campoPersonalizado.findMany({
      where: {
        proyecto_id: proyectoId,
      },
    });
    
    const nombreLower = nombre.toLowerCase().trim();
    const campoDB = camposBD.find(
      (c: any) => c.nombre.toLowerCase().trim() === nombreLower,
    );
    
    if (!campoDB) return null;
    return this.mapearDB(campoDB);
  }

  async obtenerMaxOrden(proyectoId: string): Promise<number> {
    const resultado = await this.prisma.campoPersonalizado.aggregate({
      where: { proyecto_id: proyectoId },
      _max: { orden: true },
    });
    return resultado._max.orden ?? -1;
  }

  async actualizarNumeroEtapa(proyectoId: string, fieldName: string, nuevoNumero: number): Promise<void> {
    await this.prisma.campoPersonalizado.updateMany({
      where: {
        proyecto_id: proyectoId,
        nombre: fieldName,
      },
      data: {
        numero_etapa: nuevoNumero,
      },
    });
  }

  async incrementarOrdenDesde(proyectoId: string, fromOrden: number): Promise<void> {
    await this.prisma.campoPersonalizado.updateMany({
      where: { proyecto_id: proyectoId, orden: { gte: fromOrden } },
      data: { orden: { increment: 1 } },
    });
  }

  async actualizarOrdenMultiple(campos: { id: string; orden: number }[]): Promise<void> {
    await this.prisma.$transaction(
      campos.map(c =>
        this.prisma.campoPersonalizado.update({
          where: { id: c.id },
          data: { orden: c.orden },
        }),
      ),
    );
  }

  async eliminarCampo(id: string): Promise<void> {
    await this.prisma.campoPersonalizado.delete({ where: { id } });
  }

  async actualizarCampo(id: string, data: {
    nombre?: string;
    opciones?: string[];
    defineProceso?: boolean;
    tipoProceso?: TipoProceso | null;
    numeroEtapa?: number | null;
  }): Promise<CampoPersonalizado> {
    // If process type changes, update seccion accordingly
    let seccionUpdate: any = undefined;
    if (data.defineProceso !== undefined || data.tipoProceso !== undefined) {
      const campo = await this.prisma.campoPersonalizado.findUnique({ where: { id } });
      if (campo) {
        const definesProcess = data.defineProceso ?? campo.define_proceso;
        const tipo = data.tipoProceso !== undefined ? data.tipoProceso : campo.tipo_proceso;
        if (definesProcess && tipo) {
          seccionUpdate = tipo; // INICIO | ETAPA | FIN
        } else if (!definesProcess) {
          // Downgrading from process — keep existing non-process seccion or default to VISIBLE_FASE
          const current = (campo as any).seccion as string;
          if (!["INICIO","ETAPA","FIN"].includes(current)) {
            seccionUpdate = undefined; // no change
          } else {
            seccionUpdate = "VISIBLE_FASE";
          }
        }
      }
    }

    const campoDB = await this.prisma.campoPersonalizado.update({
      where: { id },
      data: {
        ...(data.nombre !== undefined && { nombre: data.nombre }),
        ...(data.opciones !== undefined && { opciones: data.opciones }),
        ...(data.defineProceso !== undefined && { define_proceso: data.defineProceso }),
        ...(data.tipoProceso !== undefined && { tipo_proceso: data.tipoProceso }),
        ...(data.numeroEtapa !== undefined && { numero_etapa: data.numeroEtapa }),
        ...(seccionUpdate !== undefined && { seccion: seccionUpdate }),
      },
    });
    return this.mapearDB(campoDB);
  }

  async actualizarEsBasico(id: string, esBasico: boolean, faseActual: FaseBeneficiario | null): Promise<CampoPersonalizado> {
    const campoDB = await this.prisma.campoPersonalizado.update({
      where: { id },
      data: {
        es_basico: esBasico,
        // true → pertenece a todas las fases, fase = null, seccion = VISIBLE_TODAS
        // false → restaurar a la fase desde donde se desactivó, seccion = VISIBLE_FASE
        fase: esBasico ? null : faseActual,
        seccion: (esBasico ? "VISIBLE_TODAS" : "VISIBLE_FASE") as any,
      },
    });
    return this.mapearDB(campoDB);
  }

  async configurarCamposBulk(
    _proyectoId: string,
    campos: Array<{
      id: string;
      esBasico: boolean;
      esIdentificador: boolean;
      defineProceso: boolean;
      tipoProceso: TipoProceso | null;
      numeroEtapa: number | null;
      fase: FaseBeneficiario | null;
      orden: number;
      faseConfigurada: boolean;
      seccion: SeccionCampo;
    }>,
  ): Promise<void> {
    await this.prisma.$transaction(
      campos.map((c) =>
        this.prisma.campoPersonalizado.update({
          where: { id: c.id },
          data: {
            es_basico: c.esBasico,
            es_identificador: c.esIdentificador,
            define_proceso: c.defineProceso,
            tipo_proceso: c.tipoProceso,
            numero_etapa: c.numeroEtapa,
            fase: c.fase,
            orden: c.orden,
            fase_configurada: c.faseConfigurada,
            seccion: c.seccion as any,
          },
        }),
      ),
    );
  }

  async actualizarCampoConTipo(id: string, data: {
    nombre?: string;
    tipoDato?: TipoDato;
    opciones?: string[];
  }): Promise<CampoPersonalizado> {
    const campoDB = await this.prisma.campoPersonalizado.update({
      where: { id },
      data: {
        ...(data.nombre !== undefined && { nombre: data.nombre }),
        ...(data.tipoDato !== undefined && { tipo_dato: data.tipoDato }),
        ...(data.opciones !== undefined && { opciones: data.opciones }),
      },
    });
    return this.mapearDB(campoDB);
  }

  private mapearDB(campoDB: any): CampoPersonalizado {
    return new CampoPersonalizado({
      id: campoDB.id,
      proyectoId: campoDB.proyecto_id,
      fase: campoDB.fase,
      nombre: campoDB.nombre,
      tipoDato: campoDB.tipo_dato,
      opciones: campoDB.opciones ?? [],
      esBasico: campoDB.es_basico,
      esIdentificador: campoDB.es_identificador,
      defineProceso: campoDB.define_proceso,
      tipoProceso: campoDB.tipo_proceso,
      numeroEtapa: campoDB.numero_etapa,
      orden: campoDB.orden,
      seccion: (campoDB.seccion as SeccionCampo) ?? SeccionCampo.SIN_CLASIFICAR,
      faseConfigurada: campoDB.fase_configurada ?? false,
      creadoBy: campoDB.creado_by,
      fechaCreacion: campoDB.fecha_creacion,
    });
  }
}
