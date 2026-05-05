import express, { Express } from "express";
import cors from "cors";
import { DependencyInjectionContainer } from "./infrastructure/config/dependency-injection.js";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./infrastructure/config/swagger.config.js";
import { Server } from "socket.io";
import { createServer } from "http";

export class App {
  private app: Express;
  private io: Server | null = null;

  constructor() {
    this.app = express();
    this.configurarMiddlewares();
    this.configurarRutas();
  }

  private configurarRutas() {
    // Health check endpoint used by platform/load balancer probes
    this.app.get("/health", async (_req, res) => {
      try {
        // Test database connection
        const prisma = DependencyInjectionContainer.obtenerPrisma();
        await prisma.$queryRaw`SELECT 1`;
        res.status(200).json({ status: "ok", database: "connected" });
      } catch (error) {
        console.error("[Health Check] Database connection failed:", error);
        // Try to reconnect
        try {
          await DependencyInjectionContainer.reconectar();
          res.status(200).json({ status: "ok", database: "reconnected" });
        } catch (reconnectError) {
          res.status(503).json({ status: "error", database: "disconnected" });
        }
      }
    });

    const authRoutes = DependencyInjectionContainer.obtenerAuthRoutes();
    const usuarioRoutes = DependencyInjectionContainer.obtenerUsuarioRoutes();
    const proyectoRoutes = DependencyInjectionContainer.obtenerProyectoRoutes();

    // Rutas públicas de autenticación
    this.app.use("/api/auth", authRoutes.obtenerRouter());

    // Rutas protegidas de usuarios
    this.app.use("/api/usuarios", usuarioRoutes.obtenerRouter());

    // Rutas protegidas de proyectos
    this.app.use("/api/proyectos", proyectoRoutes.obtenerRouter());

    // Rutas protegidas de tablas consolidadas
    const consolidadoRoutes = DependencyInjectionContainer.obtenerConsolidadoRoutes();
    this.app.use("/api/proyectos", consolidadoRoutes.obtenerRouter());

    // Rutas protegidas de historial de auditoría de beneficiarios
    const historialRoutes = DependencyInjectionContainer.obtenerHistorialRoutes();
    this.app.use("/api/proyectos", historialRoutes.obtenerRouter());

    // Rutas protegidas de historial de conversaciones
    const chatHistorialRoutes = DependencyInjectionContainer.obtenerConversacionHistorialRoutes();
    this.app.use("/api/chat-historial", chatHistorialRoutes.obtenerRouter());

    // Error handler (debe ir al final)
    this.app.use(
      DependencyInjectionContainer.obtenerErrorHandlerMiddleware().ejecutar,
    );

    // Swagger docs
    this.app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  }

  private configurarMiddlewares() {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [
      "http://localhost:4200",
    ];
    const requestBodyLimit = process.env.REQUEST_BODY_LIMIT || "15mb";

    this.app.use(
      cors({
        origin: allowedOrigins,
        credentials: true,
      }),
    );

    this.app.use(express.json({ limit: requestBodyLimit }));
    this.app.use(express.urlencoded({ extended: true, limit: requestBodyLimit }));
  }

  obtenerApp(): Express {
    return this.app;
  }

  async iniciar(puerto: number = 3000): Promise<void> {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [
      "http://localhost:4200",
    ];

    // Note: Prisma connects lazily on first query
    // This avoids startup failures when DB is temporarily unreachable
    console.log("⏳ Database will connect on first request...");

    const server = createServer(this.app);

    this.io = new Server(server, {
      cors: {
        origin: allowedOrigins,
        credentials: true,
      },
    });
    DependencyInjectionContainer.configurarSocketIO(this.io);
    server.listen(puerto, () => {
      console.log(`❇️ Servidor corriendo en puerto ${puerto}`);
    });
  }

  obtenerIO(): Server | null {
    return this.io;
  }

  async detener(): Promise<void> {
    await DependencyInjectionContainer.desconectar();
    console.log(`❇️ Servidor detenido`);
  }
}
