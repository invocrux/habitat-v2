export type EstadoProyecto = 'EJECUCION' | 'PLANIFICACION' | 'FINALIZADO';

export interface Responsable {
  nombre: string;
  avatar?: string;
  iniciales?: string;
}

export interface Proyecto {
  id: string;
  nombre: string;
  beneficiario: string;
  estado: EstadoProyecto;
  progreso: number;
  ultimaActualizacion: string;
  responsable: Responsable;
}
