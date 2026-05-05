import { Router } from "express";
import { HistorialController } from "../controllers/historial.controller.js";
import { AutenticacionMiddleware } from "../../middleware/autenticacion.middleware.js";

export class HistorialRoutes {
  private router: Router;

  constructor(
    private readonly historialController: HistorialController,
    private readonly autenticacionMiddleware: AutenticacionMiddleware,
  ) {
    this.router = Router({ mergeParams: true });
    this.definirRutas();
  }

  private definirRutas(): void {
    // GET /api/proyectos/:proyectoId/historial/beneficiarios
    this.router.get(
      "/:proyectoId/historial/beneficiarios",
      this.autenticacionMiddleware.ejecutar,
      this.historialController.listarSubjects.bind(this.historialController),
    );

    // GET /api/proyectos/:proyectoId/historial/beneficiarios/:auditSubjectId/eventos
    this.router.get(
      "/:proyectoId/historial/beneficiarios/:auditSubjectId/eventos",
      this.autenticacionMiddleware.ejecutar,
      this.historialController.obtenerTimeline.bind(this.historialController),
    );
  }

  obtenerRouter(): Router {
    return this.router;
  }
}
