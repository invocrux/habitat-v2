import { PrismaClient, Prisma } from "@prisma/client";

export interface ConversacionResumen {
  id: string;
  titulo: string;
  mensajeCount: number;
  fechaCreacion: Date;
  esActiva?: boolean;
}

export interface ConversacionDetalle {
  id: string;
  userId: string;
  titulo: string;
  mensajes: { role: string; content: string }[];
  mensajeCount: number;
  fechaCreacion: Date;
  esActiva?: boolean;
}

interface AgentSessionRow {
  id: string;
  user_id: string;
  chat_history: { role: string; content: string }[];
  fecha_creacion: Date;
  fecha_actualizacion: Date;
}

export class ConversacionHistorialPrismaRepository {
  constructor(private prisma: PrismaClient) {}

  async listarPorUsuario(userId: string): Promise<ConversacionResumen[]> {
    // 1. Traer conversaciones archivadas
    const rows = await this.prisma.conversacionHistorial.findMany({
      where: { user_id: userId },
      select: {
        id: true,
        titulo: true,
        mensaje_count: true,
        fecha_creacion: true,
      },
      orderBy: { fecha_creacion: "desc" },
    });

    const archivadas: ConversacionResumen[] = rows.map((r) => ({
      id: r.id,
      titulo: r.titulo,
      mensajeCount: r.mensaje_count,
      fechaCreacion: r.fecha_creacion,
    }));

    // 2. Traer sesión activa de agent_sessions (no está en Prisma)
    const sesionActiva = await this.obtenerSesionActiva(userId);
    if (sesionActiva) {
      archivadas.unshift(sesionActiva);
    }

    return archivadas;
  }

  private async obtenerSesionActiva(userId: string): Promise<ConversacionResumen | null> {
    const result = await this.prisma.$queryRaw<AgentSessionRow[]>(
      Prisma.sql`SELECT id, user_id, chat_history, fecha_creacion, fecha_actualizacion
                 FROM agent_sessions
                 WHERE user_id = ${userId}
                 LIMIT 1`
    );

    if (!result.length) return null;

    const session = result[0];
    const mensajes = (session.chat_history ?? []) as { role: string; content: string }[];

    if (mensajes.length === 0) return null;

    const primerMensajeUsuario = mensajes.find((m) => m.role === "user");
    const titulo = primerMensajeUsuario
      ? primerMensajeUsuario.content.substring(0, 80) + (primerMensajeUsuario.content.length > 80 ? "..." : "")
      : "Conversación activa";

    return {
      id: `active_${session.id}`,
      titulo,
      mensajeCount: mensajes.length,
      fechaCreacion: session.fecha_actualizacion ?? session.fecha_creacion,
      esActiva: true,
    };
  }

  async obtenerPorId(id: string): Promise<ConversacionDetalle | null> {
    // Si es una sesión activa, consultar agent_sessions
    if (id.startsWith("active_")) {
      const realId = id.replace("active_", "");
      return this.obtenerSesionActivaPorId(realId);
    }

    const row = await this.prisma.conversacionHistorial.findUnique({
      where: { id },
    });

    if (!row) return null;

    return {
      id: row.id,
      userId: row.user_id,
      titulo: row.titulo,
      mensajes: row.mensajes as { role: string; content: string }[],
      mensajeCount: row.mensaje_count,
      fechaCreacion: row.fecha_creacion,
    };
  }

  private async obtenerSesionActivaPorId(id: string): Promise<ConversacionDetalle | null> {
    const result = await this.prisma.$queryRaw<AgentSessionRow[]>(
      Prisma.sql`SELECT id, user_id, chat_history, fecha_creacion, fecha_actualizacion
                 FROM agent_sessions
                 WHERE id = ${id}::uuid
                 LIMIT 1`
    );

    if (!result.length) return null;

    const session = result[0];
    const mensajes = (session.chat_history ?? []) as { role: string; content: string }[];

    const primerMensajeUsuario = mensajes.find((m) => m.role === "user");
    const titulo = primerMensajeUsuario
      ? primerMensajeUsuario.content.substring(0, 80) + (primerMensajeUsuario.content.length > 80 ? "..." : "")
      : "Conversación activa";

    return {
      id: `active_${session.id}`,
      userId: session.user_id,
      titulo,
      mensajes,
      mensajeCount: mensajes.length,
      fechaCreacion: session.fecha_actualizacion ?? session.fecha_creacion,
      esActiva: true,
    };
  }

  async crear(
    userId: string,
    titulo: string,
    mensajes: { role: string; content: string }[],
  ): Promise<{ id: string }> {
    const row = await this.prisma.conversacionHistorial.create({
      data: {
        user_id: userId,
        titulo,
        mensajes: JSON.parse(JSON.stringify(mensajes)),
        mensaje_count: mensajes.length,
      },
      select: { id: true },
    });

    return { id: row.id };
  }

  async eliminar(id: string): Promise<void> {
    await this.prisma.conversacionHistorial.delete({ where: { id } });
  }
}
