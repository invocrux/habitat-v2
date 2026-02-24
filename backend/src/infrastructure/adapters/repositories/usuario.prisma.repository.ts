import { PrismaClient } from '@prisma/client';
import { Usuario } from '../../../domain/entities/usuario.entity.js';
import { IUsuarioRepository } from '../../../domain/ports/repositories/usuario.repository.port.js';
import { EstadoUsuario } from '../../../shared/enums/estado-usuario.enum.js';

export class UsuarioPrismaRepository implements IUsuarioRepository {
  constructor(private prisma: PrismaClient) {}

  async guardar(usuario: Usuario): Promise<Usuario> {
    const usuarioDB = await this.prisma.usuario.create({
      data: {
        email: usuario.obtenerEmail(),
        password: usuario.obtenerPassword(),
        nombre: usuario.obtenerNombre(),
        segundo_nombre: usuario.obtenerSegundoNombre(),
        apellido: usuario.obtenerApellido() || '',
        segundo_apellido: usuario.obtenerSegundoApellido(),
        rol_id: usuario.obtenerRolId(),
        estado: usuario.obtenerEstado(),
      },
    });
    return this.mapearDesdeDB(usuarioDB);
  }

  async obtenerPorId(id: string): Promise<Usuario | null> {
    const usuarioDB = await this.prisma.usuario.findUnique({
      where: { id },
    });
    if (!usuarioDB) return null;
    return this.mapearDesdeDB(usuarioDB);
  }

  async obtenerPorEmail(email: string): Promise<Usuario | null> {
    const usuarioDB = await this.prisma.usuario.findUnique({
      where: { email },
    });
    if (!usuarioDB) return null;
    return this.mapearDesdeDB(usuarioDB);
  }

  async actualizar(usuario: Usuario): Promise<void> {
    await this.prisma.usuario.update({
      where: { id: usuario.obtenerId() },
      data: {
        email: usuario.obtenerEmail(),
        password: usuario.obtenerPassword(),
        nombre: usuario.obtenerNombre(),
        segundo_nombre: usuario.obtenerSegundoNombre(),
        apellido: usuario.obtenerApellido() || '',
        segundo_apellido: usuario.obtenerSegundoApellido(),
        rol_id: usuario.obtenerRolId(),
        estado: usuario.obtenerEstado(),
      },
    });
  }

  async eliminar(id: string): Promise<void> {
    await this.prisma.usuario.delete({
      where: { id },
    });
  }

  private mapearDesdeDB(usuarioDB: any): Usuario {
    return Usuario.reconstruir({
      id: usuarioDB.id,
      email: usuarioDB.email,
      password: usuarioDB.password,
      nombre: usuarioDB.nombre,
      apellido: usuarioDB.apellido,
      segundoNombre: usuarioDB.segundo_nombre,
      segundoApellido: usuarioDB.segundo_apellido,
      rolId: usuarioDB.rol_id,
      estado: usuarioDB.estado as EstadoUsuario,
      fechaCreacion: usuarioDB.fecha_creacion,
      fechaActualizacion: usuarioDB.fecha_actualizacion,
      photoUrl: usuarioDB.photo_url,
    });
  }
}
