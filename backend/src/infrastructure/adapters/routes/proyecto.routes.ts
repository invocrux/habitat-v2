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
      this.proyectoController.duplicar.bind(this.proyectoController),
    );

    /**
      * @swagger
      * /api/proyectos/beneficiarios/celdas:
      *   patch:
      *     summary: Actualizar celdas editadas (autoguardado)
      *     description: Actualiza múltiples celdas de beneficiarios. Usado por el autoguardado de la tabla.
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
      *               celdas:
      *                 type: array
      *                 items:
      *                   type: object
      *                   properties:
      *                     beneficiarioId:
      *                       type: string
      *                       format: uuid
      *                     cambios:
      *                       type: object
      *                       additionalProperties:
      *                         type: string
      *                       example:
      *                         nombre: "Juan Pérez"
      *                         telefono: "555-1234"
      *             required:
      *               - proyectoId
      *               - celdas
      *     responses:
      *       200:
      *         description: Celdas actualizadas
      *         content:
      *           application/json:
      *             schema:
      *               type: object
      *               properties:
      *                 updated:
      *                   type: integer
      *                   description: Cantidad de celdas actualizadas
      *                   example: 5
      *                 errors:
      *                   type: array
      *                   description: Errores ocurridos
      *                   items:
      *                     type: string
      *       400:
      *         description: Error de validación
      *       401:
      *         description: No autenticado
      */
    this.router.patch(
      "/beneficiarios/celdas",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.actualizarCeldas.bind(this.proyectoController),
    );

    /**
      * @swagger
      * /api/proyectos/beneficiarios/bulk-edit:
     *   put:
     *     summary: Editar en pila (bulk edit)
     *     description: Actualiza el valor de un campo para múltiples beneficiarios identificados por cédula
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
     *               cedulas:
     *                 type: array
     *                 items:
     *                   type: string
     *                 example: ["12345678", "87654321"]
     *               columna:
     *                 type: string
     *                 description: Nombre del campo a modificar
     *                 example: "estado"
     *               valor:
     *                 type: string
     *                 description: Nuevo valor a asignar
     *                 example: "APROBADO"
     *             required:
     *               - proyectoId
     *               - cedulas
     *               - columna
     *               - valor
     *     responses:
     *       200:
     *         description: Edición completada
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 modified:
     *                   type: integer
     *                   description: Cantidad de beneficiarios modificados
     *                   example: 5
     *                 notFound:
     *                   type: array
     *                   description: Cédulas que no se encontraron
     *                   items:
     *                     type: string
     *                   example: ["99999999"]
     *       400:
     *         description: Error de validación
     *       401:
     *         description: No autenticado
     */
    this.router.put(
      "/beneficiarios/bulk-edit",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.editarPila.bind(this.proyectoController),
    );

    /**
     * @swagger
     * /api/proyectos/{id}/campos:
     *   post:
     *     summary: Agregar campo personalizado
     *     description: Crea un nuevo campo personalizado asociado a una fase del proyecto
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
     *         description: ID del proyecto
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             properties:
     *               fase:
     *                 type: string
     *                 enum: [FORMULACION, EJECUCION, FACTURACION, RECHAZADO]
     *                 example: "FORMULACION"
     *               fieldName:
     *                 type: string
     *                 example: "observaciones"
     *               dataType:
     *                 type: string
     *                 enum: [TEXTO, NUMERO, FECHA, BOOLEAN]
     *                 example: "TEXTO"
     *               defaultValue:
     *                 type: string
     *                 nullable: true
     *                 example: "Pendiente"
     *               definesProcess:
     *                 type: boolean
     *                 example: false
     *               processType:
     *                 type: string
     *                 enum: [INICIO, ETAPA, FIN]
     *                 nullable: true
     *               stageNumber:
     *                 type: integer
     *                 nullable: true
     *             required:
     *               - fase
     *               - fieldName
     *               - dataType
     *     responses:
     *       201:
     *         description: Campo creado exitosamente
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 id:
     *                   type: string
     *                   format: uuid
     *                 fieldName:
     *                   type: string
     *       400:
     *         description: Error de validación
     *       401:
     *         description: No autenticado
     */
    this.router.post(
      "/:id/campos",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.agregarCampo.bind(this.proyectoController),
    );

    // PATCH /api/proyectos/:id/campos/:campoId - Actualizar campo
    this.router.patch(
      "/:id/campos/:campoId",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.actualizarCampo.bind(this.proyectoController),
    );

    /**
     * @swagger
     * /api/proyectos/{id}/campos/{campoId}:
     *   delete:
     *     summary: Eliminar campo personalizado
     *     description: Elimina un campo personalizado y todos sus valores asociados. No permite eliminar campos identificadores.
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
     *         description: ID del proyecto
     *       - in: path
     *         name: campoId
     *         required: true
     *         schema:
     *           type: string
     *           format: uuid
     *         description: ID del campo a eliminar
     *     responses:
     *       200:
     *         description: Campo eliminado exitosamente
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 message:
     *                   type: string
     *                   example: "Campo eliminado exitosamente"
     *       400:
     *         description: Error de validación o campo es identificador
     *       401:
     *         description: No autenticado
     */
    this.router.delete(
      "/:id/campos/:campoId",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.eliminarCampo.bind(this.proyectoController),
    );

    // PATCH /api/proyectos/:id/campos/reordenar - Reordenar campos
    this.router.patch(
      "/:id/campos/reordenar",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.reordenarCampos.bind(this.proyectoController),
    );

    /**
     * @swagger
     * /api/proyectos/beneficiarios/cambiar-fase:
     *   post:
     *     summary: Cambiar fase de beneficiarios
     *     description: Mueve beneficiarios de una fase a otra, identificándolos por cédula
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
     *               cedulas:
     *                 type: array
     *                 items:
     *                   type: string
     *                 example: ["12345678", "87654321"]
     *               faseDestino:
     *                 type: string
     *                 enum: [FORMULACION, EJECUCION, FACTURACION, RECHAZADO]
     *                 description: Fase destino a la que se moverán los beneficiarios
     *                 example: "EJECUCION"
     *             required:
     *               - proyectoId
     *               - cedulas
     *               - faseDestino
     *     responses:
     *       200:
     *         description: Cambio de fase completado
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 moved:
     *                   type: integer
     *                   description: Cantidad de beneficiarios movidos
     *                   example: 5
     *                 notFound:
     *                   type: array
     *                   description: Cédulas que no se encontraron
     *                   items:
     *                     type: string
     *                   example: ["99999999"]
     *                 faseOrigen:
     *                   type: string
     *                   description: Fase desde la que se movieron
     *                   example: "FORMULACION"
     *                 faseDestino:
     *                   type: string
     *                   description: Fase a la que se movieron
     *                   example: "EJECUCION"
     *       400:
     *         description: Error de validación
     *       401:
     *         description: No autenticado
     */
    this.router.post(
      "/beneficiarios/cambiar-fase",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.cambiarFase.bind(this.proyectoController),
    );

    /**
     * @swagger
     * /api/proyectos/beneficiarios/{beneficiarioId}/historial:
     *   get:
     *     summary: Obtener historial de un beneficiario
     *     description: Retorna el historial de cambios de un beneficiario específico
     *     tags:
     *       - Proyectos
     *     security:
     *       - bearerAuth: []
     *     parameters:
     *       - in: path
     *         name: beneficiarioId
     *         required: true
     *         schema:
     *           type: string
     *           format: uuid
     *         description: ID del beneficiario
     *     responses:
     *       200:
     *         description: Historial obtenido exitosamente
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
     *                   beneficiarioId:
     *                     type: string
     *                     format: uuid
     *                   tipoEvento:
     *                     type: string
     *                     enum: [CREACION, EDICION, CAMBIO_FASE, ELIMINACION]
     *                   descripcion:
     *                     type: string
     *                   datosAnteriores:
     *                     type: object
     *                     nullable: true
     *                   datosNuevos:
     *                     type: object
     *                     nullable: true
     *                   usuarioId:
     *                     type: string
     *                     format: uuid
     *                   fechaEvento:
     *                     type: string
     *                     format: date-time
     *                   metadata:
     *                     type: object
     *                     nullable: true
     *       400:
     *         description: Error de validación
     *       401:
     *         description: No autenticado
     */
    this.router.get(
      "/beneficiarios/:beneficiarioId/historial",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.obtenerHistorial.bind(this.proyectoController),
    );

    // GET /api/proyectos/:id/columnas - Obtener solo columnas del proyecto
    this.router.get(
      "/:id/columnas",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.obtenerColumnas.bind(this.proyectoController),
    );

    /**
     * @swagger
     * /api/proyectos/{id}/valores-identificador:
     *   get:
     *     summary: Obtener valores del campo identificador
     *     description: Retorna el nombre del campo identificador y todos sus valores existentes (para validación de duplicados en importación)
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
     *         description: ID del proyecto
     *     responses:
     *       200:
     *         description: Valores del identificador obtenidos exitosamente
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 identifierFieldName:
     *                   type: string
     *                   nullable: true
     *                   example: "cedula"
     *                 values:
     *                   type: array
     *                   items:
     *                     type: string
     *                   example: ["12345678", "87654321"]
     *       400:
     *         description: Error de validación
     *       401:
     *         description: No autenticado
     */
    this.router.get(
      "/:id/valores-identificador",
      this.autenticacionMiddleware.ejecutar,
      this.proyectoController.obtenerValoresIdentificador.bind(this.proyectoController),
    );
  }

  obtenerRouter(): Router {
    return this.router;
  }
}
