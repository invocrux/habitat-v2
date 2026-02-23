import express, { Express } from "express";
import cors from "cors";
import { DependencyInjectionContainer } from "./infrastructure/config/dependency-injection.js";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./infrastructure/config/swagger.config.js";
export class App {
  private app: Express;

  constructor() {
    this.app = express();
    this.configurarMiddlewares();
    this.configurarRutas();
  }

  private configurarRutas() {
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
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:4200'];
    
    this.app.use(cors({
      origin: allowedOrigins,
      credentials: true,
    }));
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  obtenerApp(): Express {
    return this.app;
  }

  async iniciar(puerto: number = 3000): Promise<void> {
    this.app.listen(puerto, () => {
      console.log(`❇️ Servidor corriendo en puerto ${puerto}`);
    });
  }

  async detener(): Promise<void> {
    await DependencyInjectionContainer.desconectar();
    console.log(`❇️ Servidor detenido`);
  }
}
