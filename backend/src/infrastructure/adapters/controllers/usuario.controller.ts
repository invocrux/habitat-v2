import { Request, Response } from "express";
import { CrearUsuarioUseCase } from "../../../domain/use-cases/crear-usuario.use-case.js";
import { AutenticarUsuarioUseCase } from "../../../domain/use-cases/autenticar-usuario.use-case.js";
import { ObtenerUsuarioUseCase } from "../../../domain/use-cases/obtener-usuario.use-case.js";
import { CambiarContrasenaUseCase } from "../../../domain/use-cases/cambiar-contrasena.use-case.js";
import { CrearUsuarioDTO } from "../../../application/dtos/crear-usuario.dto.js";
import { AutenticarUsuarioDTO } from "../../../application/dtos/autenticar-usuario.dto.js";
import { RespuestaUsuarioDTO } from "../../../application/dtos/respuesta-usuario.dto.js";
import { ISendEmailService } from "../../../domain/ports/services/email.service.port.js";
import { generarEmailBienvenida } from "../../templates/emails/bienvenida.template.js";
import { AutenticarGoogleUseCase } from "../../../domain/use-cases/google-auth.use-case.js";

export class UsuarioController {
  constructor(
    private crearUsuarioUseCase: CrearUsuarioUseCase,
    private autenticarUsuarioUseCase: AutenticarUsuarioUseCase,
    private obtenerUsuarioUseCase: ObtenerUsuarioUseCase,
    private cambiarContrasenaUseCase: CambiarContrasenaUseCase,
    private emailService: ISendEmailService,
    private autenticarGoogleUseCase: AutenticarGoogleUseCase,
  ) {}

  async crear(req: Request, res: Response): Promise<void> {
    try {
      const {
        email,
        password,
        nombre,
        segundoNombre,
        apellido,
        segundoApellido,
        rolId,
      } = req.body;

      const dto = new CrearUsuarioDTO({
        email,
        password,
        nombre,
        apellido,
        segundoNombre,
        segundoApellido,
        rolId,
      });

      const usuario = await this.crearUsuarioUseCase.ejecutar(dto);
      const respuesta = RespuestaUsuarioDTO.fromEntity(usuario);
      this.emailService.enviarEmail({
        destinatario: dto.email,
        asunto: "Bienvenido a HABITAT",
        html: generarEmailBienvenida(dto.nombre),
      });
      res.status(201).json(respuesta);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async autenticar(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      const dto = new AutenticarUsuarioDTO(email, password);
      const resultado = await this.autenticarUsuarioUseCase.ejecutar(
        dto.email,
        dto.password,
      );
      res.status(200).json(resultado);
    } catch (error) {
      res.status(401).json({ error: (error as Error).message });
    }
  }

  async obtener(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const usuario = await this.obtenerUsuarioUseCase.ejecutar(id as string);
      const respuesta = RespuestaUsuarioDTO.fromEntity(usuario);
      res.status(200).json(respuesta);
    } catch (error) {
      res.status(404).json({ error: (error as Error).message });
    }
  }

  async cambiarContrasena(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { nuevaContrasena } = req.body;
      await this.cambiarContrasenaUseCase.ejecutar(
        id as string,
        nuevaContrasena,
      );
      res.status(200).json({ mensaje: "Contraseña actualizada correctamente" });
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }

  async autenticarGoogle(req: Request, res: Response): Promise<void> {
    try {
      const { code } = req.body;

      if (!code) {
        res.status(400).json({ error: "Código de Google requerido" });
        return;
      }
      const resultado = await this.autenticarGoogleUseCase.ejecutar(code);
      res.status(200).json(resultado);
    } catch (error) {
      res.status(401).json({ error: (error as Error).message });
    }
  }
}
