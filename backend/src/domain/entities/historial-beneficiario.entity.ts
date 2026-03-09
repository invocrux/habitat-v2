export enum TipoEventoHistorial {
  CREACION = "CREACION",
  EDICION = "EDICION",
  CAMBIO_FASE = "CAMBIO_FASE",
  ELIMINACION = "ELIMINACION",
}

export interface HistorialBeneficiarioInput {
  id?: string;
  beneficiarioId: string;
  tipoEvento: TipoEventoHistorial;
  descripcion: string;
  datosAnteriores?: Record<string, unknown> | null;
  datosNuevos?: Record<string, unknown> | null;
  usuarioId: string;
  usuarioNombre?: string | null;
  usuarioRol?: string | null;
  fechaEvento?: Date;
  metadata?: Record<string, unknown> | null;
}

export class HistorialBeneficiario {
  readonly id: string;
  readonly beneficiarioId: string;
  readonly tipoEvento: TipoEventoHistorial;
  readonly descripcion: string;
  readonly datosAnteriores: Record<string, unknown> | null;
  readonly datosNuevos: Record<string, unknown> | null;
  readonly usuarioId: string;
  readonly usuarioNombre: string | null;
  readonly usuarioRol: string | null;
  readonly fechaEvento: Date;
  readonly metadata: Record<string, unknown> | null;

  constructor(input: HistorialBeneficiarioInput) {
    this.id = input.id || "";
    this.beneficiarioId = input.beneficiarioId;
    this.tipoEvento = input.tipoEvento;
    this.descripcion = input.descripcion;
    this.datosAnteriores = input.datosAnteriores || null;
    this.datosNuevos = input.datosNuevos || null;
    this.usuarioId = input.usuarioId;
    this.usuarioNombre = input.usuarioNombre || null;
    this.usuarioRol = input.usuarioRol || null;
    this.fechaEvento = input.fechaEvento || new Date();
    this.metadata = input.metadata || null;
  }
}
