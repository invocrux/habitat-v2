import { Request, Response } from 'express';
import { CrearUsuarioUseCase } from '../../../domain/use-cases/crear-usuario.use-case.js';
import { AutenticarUsuarioUseCase } from '../../../domain/use-cases/autenticar-usuario.use-case.js';
import { ObtenerUsuarioUseCase } from '../../../domain/use-cases/obtener-usuario.use-case.js';
import { CambiarContrasenaUseCase } from '../../../domain/use-cases/cambiar-contrasena.use-case.js';
import { CrearUsuarioDTO } from '../../../application/dtos/crear-usuario.dto.js';
import { AutenticarUsuarioDTO } from '../../../application/dtos/autenticar-usuario.dto.js';
import { RespuestaUsuarioDTO } from '../../../application/dtos/respuesta-usuario.dto.js';

export class UsuarioController {
  constructor(
    private crearUsuarioUseCase: CrearUsuarioUseCase,
    private autenticarUsuarioUseCase: AutenticarUsuarioUseCase,
    private obtenerUsuarioUseCase: ObtenerUsuarioUseCase,
    private cambiarContrasenaUseCase: CambiarContrasenaUseCase
  ) {}
  async crear(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, nombre, apellido, rolId } = req.body;
      const dto = new CrearUsuarioDTO(email, password, nombre, apellido, rolId);
      const usuario = await this.crearUsuarioUseCase.ejecutar(
        dto.email,
        dto.password,
        dto.nombre,
        dto.apellido,
        dto.rolId
      );
      const respuesta = new RespuestaUsuarioDTO(
        usuario.obtenerId(),
        usuario.obtenerEmail(),
        usuario.obtenerNombre(),
        usuario.obtenerApellido(),
        usuario.obtenerRolId(),
        usuario.obtenerEstado(),
        usuario.obtenerFechaCreacion(),
        usuario.obtenerFechaActualizacion()
      );
      res.status(201).json(respuesta);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }
  async autenticar(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      const dto = new AutenticarUsuarioDTO(email, password);
      const token = await this.autenticarUsuarioUseCase.ejecutar(
        dto.email,
        dto.password
      );
      res.status(200).json({ token });
    } catch (error) {
      res.status(401).json({ error: (error as Error).message });
    }
  }
  async obtener(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const usuario = await this.obtenerUsuarioUseCase.ejecutar(id as string);
      const respuesta = new RespuestaUsuarioDTO(
        usuario.obtenerId(),
        usuario.obtenerEmail(),
        usuario.obtenerNombre(),
        usuario.obtenerApellido(),
        usuario.obtenerRolId(),
        usuario.obtenerEstado(),
        usuario.obtenerFechaCreacion(),
        usuario.obtenerFechaActualizacion()
      );
      res.status(200).json(respuesta);
    } catch (error) {
      res.status(404).json({ error: (error as Error).message });
    }
  }
  async cambiarContrasena(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { nuevaContrasena } = req.body;
      await this.cambiarContrasenaUseCase.ejecutar(id as string, nuevaContrasena);
      res.status(200).json({ mensaje: 'Contraseña actualizada correctamente' });
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  }
}