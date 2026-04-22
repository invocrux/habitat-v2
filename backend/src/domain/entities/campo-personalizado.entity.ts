import { FaseBeneficiario } from "./beneficiario.entity.js";

export enum TipoDato {
  TEXTO = "TEXTO",
  NUMERO = "NUMERO",
  FECHA = "FECHA",
  BOOLEAN = "BOOLEAN",
  LIST = "LIST",
}

export enum TipoProceso {
  INICIO = "INICIO",
  ETAPA = "ETAPA",
  FIN = "FIN",
}

export class CampoPersonalizado {
  readonly id: string;
  readonly proyectoId: string;
  readonly fase: FaseBeneficiario | null;
  readonly nombre: string;
  readonly tipoDato: TipoDato;
  readonly opciones: string[];
  readonly esBasico: boolean;
  readonly esIdentificador: boolean;
  readonly defineProceso: boolean;
  readonly tipoProceso: TipoProceso | null;
  readonly numeroEtapa: number | null;
  readonly orden: number;
  readonly faseConfigurada: boolean;
  readonly creadoBy: string;
  readonly fechaCreacion: Date;

  constructor(input: CampoPersonalizado) {
    const {
      id,
      proyectoId,
      fase,
      nombre,
      tipoDato = TipoDato.TEXTO,
      opciones = [],
      esBasico = false,
      esIdentificador = false,
      defineProceso = false,
      tipoProceso,
      numeroEtapa,
      orden = 0,
      faseConfigurada = false,
      creadoBy,
      fechaCreacion = new Date(),
    } = input;

    this.id = id;
    this.proyectoId = proyectoId;
    this.fase = fase;
    this.nombre = nombre;
    this.tipoDato = tipoDato;
    this.opciones = opciones;
    this.esBasico = esBasico;
    this.esIdentificador = esIdentificador;
    this.defineProceso = defineProceso;
    this.tipoProceso = tipoProceso;
    this.numeroEtapa = numeroEtapa;
    this.orden = orden;
    this.faseConfigurada = faseConfigurada;
    this.creadoBy = creadoBy;
    this.fechaCreacion = fechaCreacion;
  }
}
