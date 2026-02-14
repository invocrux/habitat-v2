import express, { Express } from "express";
import { DependencyInjectionContainer } from "./infrastructure/config/dependency-injection.js";

export class App {
  private app: Express;

  constructor() {
    this.app = express();
    this.configurarMiddlewares();
    this.configurarRutas();
  }

  private configurarRutas() {
    const usuarioRoutes = DependencyInjectionContainer.obtenerUsuarioRoutes();
    this.app.use("/api/usuarios", usuarioRoutes.obtenerRouter());
    this.app.use("/api/auth", usuarioRoutes.obtenerRouter());
    this.app.use(
      DependencyInjectionContainer.obtenerErrorHandlerMiddleware().ejecutar,
    );
  }

  private configurarMiddlewares() {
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
