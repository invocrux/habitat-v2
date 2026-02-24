export interface ProgressPayload {
  progress: number;       // 0-100
  message: string;        // "Creando beneficiarios..."
  fase: string;           // "campos" | "beneficiarios" | "valores"
}

export interface IEventEmitterService {
  /**
   * Emite progreso de importación a un usuario específico
   */
  emitirProgresoImportacion(usuarioId: string, payload: ProgressPayload): void;

  /**
   * Emite un evento genérico (para futuros usos)
   */
  emitir(evento: string, usuarioId: string, payload: unknown): void;
}