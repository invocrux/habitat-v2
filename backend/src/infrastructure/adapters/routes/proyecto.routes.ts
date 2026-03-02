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

    /**
     * @swagger
     * /api/proyectos/beneficiarios:
     *   post:
     *     summary: Obtener beneficiarios de un proyecto por fase
     *     description: Retorna los beneficiarios paginados con sus valores dinámicos, filtrados por fase y criterios opcionales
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
     *               proyectoId:
     *                 type: string
     *                 format: uuid
     *                 example: "123e4567-e89b-12d3-a456-426614174000"
     *               fase:
     *                 type: string
     *                 enum: [FORMULACION, EJECUCION, FACTURACION, RECHAZADO]
     *                 example: "FORMULACION"
     *               filtros:
     *                 type: object
     *                 description: Filtros dinámicos por fieldName. Cada valor es un array de strings.
     *                 additionalProperties:
     *                   type: array
     *                   items:
     *                     type: string
     *                 example:
     *                   cedula: ["12345678"]
     *                   nombre: ["Juan", "Pedro"]
     *               page:
     *                 type: integer
     *                 default: 1
     *                 example: 1
     *               limit:
     *                 type: integer
     *                 default: 100
     *                 maximum: 500
     *                 example: 100
     *             required:
     *               - proyectoId
     *               - fase
     *     responses:
     *       200:
     *         description: Beneficiarios obtenidos exitosamente
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 nombreProyecto:
     *                   type: string
     *                   example: "Proyecto Vivienda 2024"
     *                 headers:
     *                   type: array
     *                   items:
     *                     type: object
     *                     properties:
     *                       id:
     *                         type: string
     *                         format: uuid
     *                       fieldName:
     *                         type: string
     *                       dataType:
     *                         type: string
     *                         enum: [TEXTO, NUMERO, FECHA, BOOLEAN]
     *                       esBasico:
     *                         type: boolean
     *                       orden:
     *                         type: integer
     *                 rows:
     *                   type: array
     *                   items:
     *                     type: object
     *                     properties:
     *                       id:
     *                         type: string
     *                         format: uuid
     *                       valores:
     *                         type: object
     *                         additionalProperties:
     *                           type: string
     *                           nullable: true
     *                 total:
     *                   type: integer
     *                   example: 1500
     *                 page:
     *                   type: integer
     *                   example: 1
     *                 limit:
     *                   type: integer
     *                   example: 100
     *       400:
     *         description: Error de validación
     *       401:
     *         description: No autenticado
     */
    this.router.post(
      "/beneficiarios",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.obtenerBeneficiarios.bind(this.proyectoController)
    );

    /**
     * @swagger
     * /api/proyectos/{id}:
     *   delete:
     *     summary: Eliminar un proyecto
     *     description: Elimina un proyecto y todos sus datos relacionados (beneficiarios, campos, valores)
     *     tags:
     *       - Proyectos
     *     security:
     *       - bearerAuth: []
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *           format: uuid
     *         description: ID del proyecto a eliminar
     *     responses:
     *       200:
     *         description: Proyecto eliminado exitosamente
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 message:
     *                   type: string
     *                   example: "Proyecto eliminado exitosamente"
     *       400:
     *         description: Error al eliminar proyecto
     *       401:
     *         description: No autenticado
     */
    this.router.delete(
      "/:id",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.eliminar.bind(this.proyectoController)
    );

    /**
     * @swagger
     * /api/proyectos/{id}:
     *   patch:
     *     summary: Actualizar un proyecto
     *     description: Actualiza el nombre y/o estado de un proyecto
     *     tags:
     *       - Proyectos
     *     security:
     *       - bearerAuth: []
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *           format: uuid
     *         description: ID del proyecto a actualizar
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               nombre:
     *                 type: string
     *                 example: "Nuevo nombre del proyecto"
     *               estado:
     *                 type: string
     *                 enum: [FORMULACION, EJECUCION, FACTURACION, TERMINADO]
     *     responses:
     *       200:
     *         description: Proyecto actualizado exitosamente
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 id:
     *                   type: string
     *                   format: uuid
     *                 nombre:
     *                   type: string
     *                 estado:
     *                   type: string
     *       400:
     *         description: Error de validación
     *       401:
     *         description: No autenticado
     */
    this.router.patch(
      "/:id",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.actualizar.bind(this.proyectoController)
    );

    /**
     * @swagger
     * /api/proyectos/{id}/duplicar:
     *   post:
     *     summary: Duplicar un proyecto
     *     description: Crea una copia completa del proyecto incluyendo campos, beneficiarios y valores
     *     tags:
     *       - Proyectos
     *     security:
     *       - bearerAuth: []
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         schema:
     *           type: string
     *           format: uuid
     *         description: ID del proyecto a duplicar
     *     requestBody:
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               nuevoNombre:
     *                 type: string
     *                 description: Nombre para el proyecto duplicado (opcional, por defecto agrega "(copia)")
     *                 example: "Mi proyecto duplicado"
     *     responses:
     *       201:
     *         description: Proyecto duplicado exitosamente
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 idProyecto:
     *                   type: string
     *                   format: uuid
     *       400:
     *         description: Error al duplicar proyecto
     *       401:
     *         description: No autenticado
     */
    this.router.post(
      "/:id/duplicar",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.duplicar.bind(this.proyectoController)
    );
  }

  obtenerRouter(): Router {
    return this.router;
  }
}
