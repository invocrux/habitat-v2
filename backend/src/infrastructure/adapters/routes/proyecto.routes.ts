import { Router } from "express";
import { ProyectoController } from "../controllers/proyecto.controller.js";
import { AutenticacionMiddleware } from "../../middleware/autenticacion.middleware.js";

export class ProyectoRoutes {
  private router: Router;
  private proyectoController: ProyectoController;
  private autenticacionMiddleware: AutenticacionMiddleware;

  constructor(
    proyectoController: ProyectoController,
    autenticacionMiddleware: AutenticacionMiddleware,
  ) {
    this.router = Router();
    this.proyectoController = proyectoController;
    this.autenticacionMiddleware = autenticacionMiddleware;
    this.definirRutas();
  }

  /**
   * @swagger
   * /api/proyectos/importar:
   *   post:
   *     summary: Importar proyecto desde Excel/CSV
   *     description: Crea un proyecto con sus campos personalizados, beneficiarios y valores
   *     tags:
   *       - Proyectos
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               nombre:
   *                 type: string
   *                 example: "Proyecto Vivienda 2024"
   *               columnMappings:
   *                 type: array
   *                 items:
   *                   type: object
   *                   properties:
   *                     excelColumn:
   *                       type: string
   *                       example: "CEDULA"
   *                     fieldName:
   *                       type: string
   *                       example: "cedula"
   *                     dataType:
   *                       type: string
   *                       enum: [TEXTO, NUMERO, FECHA, BOOLEAN]
   *                     definesProcess:
   *                       type: boolean
   *                     processType:
   *                       type: string
   *                       enum: [INICIO, ETAPA, FIN]
   *                       nullable: true
   *                     stageNumber:
   *                       type: number
   *                       nullable: true
   *                     esBasico:
   *                       type: boolean
   *               data:
   *                 type: array
   *                 items:
   *                   type: object
   *             required:
   *               - nombre
   *               - columnMappings
   *               - data
   *     responses:
   *       201:
   *         description: Proyecto importado exitosamente
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 idProyecto:
   *                   type: string
   *       400:
   *         description: Error de validación
   *       401:
   *         description: No autenticado
   */
  definirRutas(): void {
    // POST /api/proyectos/importar - Importar proyecto (protegido)
    this.router.post(
      "/importar",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.importar.bind(this.proyectoController),
    );

/**
     * @swagger
     * /api/proyectos/listar:
     *   get:
     *     summary: Listar todos los proyectos
     *     description: Retorna la lista de todos los proyectos del sistema
     *     tags:
     *       - Proyectos
     *     security:
     *       - bearerAuth: []
     *     responses:
     *       200:
     *         description: Lista de proyectos obtenida exitosamente
     *         content:
     *           application/json:
     *             schema:
     *               type: array
     *               items:
     *                 type: object
     *                 properties:
     *                   id:
     *                     type: string
     *                     format: uuid
     *                   nombre:
     *                     type: string
     *                     example: "Proyecto Vivienda 2024"
     *                   estado:
     *                     type: string
     *                     example: "FORMULACION"
     *                   creadoBy:
     *                     type: string
     *                     format: uuid
     *                   modificadoBy:
     *                     type: string
     *                     format: uuid
     *                   creadoEn:
     *                     type: string
     *                     format: date-time
     *                   modificadoEn:
     *                     type: string
     *                     format: date-time
     *       400:
     *         description: Error al obtener proyectos
     *       401:
     *         description: No autenticado
     */
    this.router.get(
      "/",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.listar.bind(this.proyectoController)
    );
  }

  obtenerRouter(): Router {
    return this.router;
  }
}
