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
   /**
   * @swagger
   * /api/usuarios/registrarse:
   *   post:
   *     summary: Registrar nuevo usuario
   *     description: Endpoint público para que un nuevo usuario se registre en el sistema
   *     tags:
   *       - Autenticación
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               email:
   *                 type: string
   *                 example: juan@example.com
   *               password:
   *                 type: string
   *                 example: MiPass123!
   *               nombre:
   *                 type: string
   *                 example: Juan
   *               apellido:
   *                 type: string
   *                 example: Pérez
   *             required:
   *               - email
   *               - password
   *               - nombre
   *     responses:
   *       201:
   *         description: Usuario creado exitosamente
   *       400:
   *         description: Error de validación
   */
  /**
   * @swagger
   * /api/auth/login:
   *   post:
   *     summary: Iniciar sesión
   *     description: Endpoint público para autenticarse y obtener token JWT
   *     tags:
   *       - Autenticación
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               email:
   *                 type: string
   *                 example: juan@example.com
   *               password:
   *                 type: string
   *                 example: MiPass123!
   *             required:
   *               - email
   *               - password
   *     responses:
   *       200:
   *         description: Login exitoso, retorna token
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 token:
   *                   type: string
   *       401:
   *         description: Credenciales inválidas
   */
  /**
   * @swagger
   * /api/usuarios/{id}:
   *   get:
   *     summary: Obtener usuario por ID
   *     description: Obtiene los datos de un usuario específico (requiere autenticación)
   *     tags:
   *       - Usuarios
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: ID del usuario
   *     responses:
   *       200:
   *         description: Datos del usuario
   *       404:
   *         description: Usuario no encontrado
   *       401:
   *         description: No autenticado
   */
  /**
   * @swagger
   * /api/usuarios/{id}/contrasena:
   *   put:
   *     summary: Cambiar contraseña
   *     description: Permite al usuario cambiar su contraseña (requiere autenticación)
   *     tags:
   *       - Usuarios
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: ID del usuario
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               nuevaContrasena:
   *                 type: string
   *                 example: NuevaPass456!
   *             required:
   *               - nuevaContrasena
   *     responses:
   *       200:
   *         description: Contraseña actualizada exitosamente
   *       400:
   *         description: Error de validación
   *       401:
   *         description: No autenticado
   */
  /**
   * @swagger
   * /api/usuarios:
   *   post:
   *     summary: Crear usuario (ADMIN)
   *     description: Solo ADMIN puede crear nuevos usuarios con rol específico
   *     tags:
   *       - Usuarios
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               email:
   *                 type: string
   *                 example: supervisor@example.com
   *               password:
   *                 type: string
   *                 example: SuperPass123!
   *               nombre:
   *                 type: string
   *                 example: Carlos
   *               apellido:
   *                 type: string
   *                 example: López
   *               rolId:
   *                 type: string
   *                 example: rol-supervisor-id
   *             required:
   *               - email
   *               - password
   *               - nombre
   *               - rolId
   *     responses:
   *       201:
   *         description: Usuario creado exitosamente
   *       403:
   *         description: No tienes permisos (no eres ADMIN)
   *       400:
   *         description: Error de validación
   *       401:
   *         description: No autenticado
   */
  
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
