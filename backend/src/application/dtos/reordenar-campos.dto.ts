export interface ReordenarCamposDTO {
  proyectoId: string;
  campos: { campoId: string; nuevoOrden: number }[];
}
