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
    // Health check endpoint - Render uses this to verify the service is alive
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

    this.app.use(
      cors({
        origin: allowedOrigins,
        credentials: true,
      }),
    );

    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  obtenerApp(): Express {
    return this.app;
  }

  async iniciar(puerto: number = 3000): Promise<void> {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [
      "http://localhost:4200",
    ];

    // Connect to database before starting server
    try {
      const prisma = DependencyInjectionContainer.obtenerPrisma();
      await prisma.$connect();
      console.log("✅ Database connected successfully");
    } catch (error) {
      console.error("❌ Failed to connect to database:", error);
      throw error;
    }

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
