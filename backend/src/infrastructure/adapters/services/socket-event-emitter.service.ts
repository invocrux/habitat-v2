import { Server } from "socket.io";
import {
  IEventEmitterService,
  ProgressPayload,
} from "../../../domain/ports/services/event-emitter.service.port.js";

export class SocketEventEmitterService implements IEventEmitterService {
  private io: Server | null = null;

  /**
   * Configura la instancia de Socket.IO (se llama desde App después de iniciar)
   */
  setIO(io: Server): void {
    this.io = io;

    // Configurar listeners de conexión
    this.io.on("connection", (socket) => {
      console.log(`🔌 Cliente conectado: ${socket.id}`);

      // El cliente envía su usuarioId para unirse a su "room" personal
      socket.on("join", (usuarioId: string) => {
        socket.join(usuarioId);
        console.log(`👤 Usuario ${usuarioId} unido a su room`);
      });

      socket.on("disconnect", () => {
        console.log(`❌ Cliente desconectado: ${socket.id}`);
      });
    });
  }

  emitirProgresoImportacion(usuarioId: string, payload: ProgressPayload): void {
    if (!this.io) {
      console.warn("⚠️ Socket.IO no inicializado");
      return;
    }

    // DEBUG: Ver a qué room se emite y qué payload
    console.log(`📤 Emitiendo a room: ${usuarioId}`, payload);
    
    // Emitir solo al usuario específico (a su "room")
    this.io.to(usuarioId).emit("import-progress", payload);
  }

  emitir(evento: string, usuarioId: string, payload: unknown): void {
    if (!this.io) {
      console.warn("Socket.IO no inicializado");
      return;
    }

    this.io.to(usuarioId).emit(evento, payload);
  }
}