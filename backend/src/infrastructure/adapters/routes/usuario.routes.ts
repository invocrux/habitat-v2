import { Router } from "express";
import { UsuarioController } from "../controllers/usuario.controller.js";
import { AutenticacionMiddleware } from "../../middleware/autenticacion.middleware.js";
import { AutorizacionMiddleware } from "../../middleware/autorizacion.middleware.js";

export class UsuarioRoutes {
  private router: Router;
  private usuarioController: UsuarioController;
  private autenticacionMiddleware: AutenticacionMiddleware;

  constructor(
    usuarioController: UsuarioController,
    autenticacionMiddleware: AutenticacionMiddleware,
  ) {
    this.router = Router();
    this.usuarioController = usuarioController;
    this.autenticacionMiddleware = autenticacionMiddleware;
    this.definirRutas();
  }
  definirRutas(): void {
    this.router.post(
      "/registrarse",
      this.usuarioController.crear.bind(this.usuarioController),
    );
    this.router.post(
      "/login",
      this.usuarioController.autenticar.bind(this.usuarioController),
    );
    this.router.get(
      "/:id",
      this.autenticacionMiddleware.ejecutar,
      this.usuarioController.obtener.bind(this.usuarioController),
    );
    this.router.put(
      "/:id/contrasena",
      this.autenticacionMiddleware.ejecutar,
      this.usuarioController.cambiarContrasena.bind(this.usuarioController),
    );
    this.router.post(
      "/",
      this.autenticacionMiddleware.ejecutar,
      new AutorizacionMiddleware(["ADMIN"]).ejecutar,
      this.usuarioController.crear.bind(this.usuarioController),
    );
  }

  obtenerRouter(): Router {
    return this.router;
  }
}
