import { Router } from "express";
import { UsuarioController } from "../controllers/usuario.controller.js";

export class AuthRoutes {
  private router: Router;
  private usuarioController: UsuarioController;

  constructor(usuarioController: UsuarioController) {
    this.router = Router();
    this.usuarioController = usuarioController;
    this.definirRutas();
  }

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
   * /api/auth/registrarse:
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

  definirRutas(): void {
    // POST /api/auth/login - Iniciar sesión
    this.router.post(
      "/login",
      this.usuarioController.autenticar.bind(this.usuarioController),
    );

    // POST /api/auth/registrarse - Registro público
    this.router.post(
      "/registrarse",
      this.usuarioController.crear.bind(this.usuarioController),
    );

    this.router.post(
      "/google",
      this.usuarioController.autenticarGoogle.bind(this.usuarioController),
    );
  }

  obtenerRouter(): Router {
    return this.router;
  }
}
