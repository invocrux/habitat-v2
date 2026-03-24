import { Request, Response } from "express";
import { ConversacionHistorialPrismaRepository } from "../repositories/conversacion-historial.prisma.repository.js";

export class ConversacionHistorialController {
  constructor(
    private repository: ConversacionHistorialPrismaRepository,
  ) {}

  async listar(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.query.userId as string;

      if (!userId) {
        res.status(400).json({ error: "userId es requerido" });
        return;
      }

      const conversaciones = await this.repository.listarPorUsuario(userId);
      res.status(200).json(conversaciones);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async obtener(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const conversacion = await this.repository.obtenerPorId(id);

      if (!conversacion) {
        res.status(404).json({ error: "Conversación no encontrada" });
        return;
      }

      res.status(200).json(conversacion);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async archivar(req: Request, res: Response): Promise<void> {
    try {
      const { userId, mensajes } = req.body;

      if (!userId || !mensajes || !Array.isArray(mensajes) || mensajes.length === 0) {
        res.status(400).json({ error: "userId y mensajes (array no vacío) son requeridos" });
        return;
      }

      // Auto-generar título del primer mensaje del usuario
      const primerMensajeUsuario = mensajes.find(
        (m: { role: string; content: string }) => m.role === "user",
      );
      const titulo = primerMensajeUsuario
        ? primerMensajeUsuario.content.substring(0, 80) + (primerMensajeUsuario.content.length > 80 ? "..." : "")
        : "Conversación sin título";

      const result = await this.repository.crear(userId, titulo, mensajes);
      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async eliminar(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      await this.repository.eliminar(id);
      res.status(200).json({ message: "Conversación eliminada" });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }
}
