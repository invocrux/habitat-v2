import { Router } from "express";
import { ConversacionHistorialController } from "../controllers/conversacion-historial.controller.js";
import { AutenticacionMiddleware } from "../../middleware/autenticacion.middleware.js";

export class ConversacionHistorialRoutes {
  private router: Router;
  private controller: ConversacionHistorialController;
  private autenticacionMiddleware: AutenticacionMiddleware;

  constructor(
    controller: ConversacionHistorialController,
    autenticacionMiddleware: AutenticacionMiddleware,
  ) {
    this.router = Router();
    this.controller = controller;
    this.autenticacionMiddleware = autenticacionMiddleware;
    this.definirRutas();
  }

  definirRutas(): void {
    // GET /api/chat-historial?userId=xxx - Listar conversaciones
    this.router.get(
      "/",
      this.autenticacionMiddleware.ejecutar,
      this.controller.listar.bind(this.controller),
    );

    // GET /api/chat-historial/:id - Obtener conversación con mensajes
    this.router.get(
      "/:id",
      this.autenticacionMiddleware.ejecutar,
      this.controller.obtener.bind(this.controller),
    );

    // POST /api/chat-historial - Archivar conversación
    this.router.post(
      "/",
      this.autenticacionMiddleware.ejecutar,
      this.controller.archivar.bind(this.controller),
    );

    // DELETE /api/chat-historial/:id - Eliminar conversación
    this.router.delete(
      "/:id",
      this.autenticacionMiddleware.ejecutar,
      this.controller.eliminar.bind(this.controller),
    );
  }

  obtenerRouter(): Router {
    return this.router;
  }
}
