import { Router } from "express";
import { ConsolidadoController } from "../controllers/consolidado.controller.js";
import { AutenticacionMiddleware } from "../../middleware/autenticacion.middleware.js";

export class ConsolidadoRoutes {
  private router: Router;
  private consolidadoController: ConsolidadoController;
  private autenticacionMiddleware: AutenticacionMiddleware;

  constructor(
    consolidadoController: ConsolidadoController,
    autenticacionMiddleware: AutenticacionMiddleware,
  ) {
    this.router = Router();
    this.consolidadoController = consolidadoController;
    this.autenticacionMiddleware = autenticacionMiddleware;
    this.definirRutas();
  }

  definirRutas(): void {
    // POST /api/proyectos/:proyectoId/tablas-consolidadas
    this.router.post(
      "/:proyectoId/tablas-consolidadas",
      this.autenticacionMiddleware.ejecutar,
      this.consolidadoController.crearTabla.bind(this.consolidadoController),
    );

    // GET /api/proyectos/:proyectoId/tablas-consolidadas
    this.router.get(
      "/:proyectoId/tablas-consolidadas",
      this.autenticacionMiddleware.ejecutar,
      this.consolidadoController.listarTablas.bind(this.consolidadoController),
    );

    // DELETE /api/proyectos/:proyectoId/tablas-consolidadas/:tablaId
    this.router.delete(
      "/:proyectoId/tablas-consolidadas/:tablaId",
      this.autenticacionMiddleware.ejecutar,
      this.consolidadoController.eliminarTabla.bind(this.consolidadoController),
    );

    // GET /api/proyectos/:proyectoId/tablas-consolidadas/:tablaId/datos
    this.router.get(
      "/:proyectoId/tablas-consolidadas/:tablaId/datos",
      this.autenticacionMiddleware.ejecutar,
      this.consolidadoController.obtenerDatos.bind(this.consolidadoController),
    );
  }

  obtenerRouter(): Router {
    return this.router;
  }
}
