import { PrismaClient } from '@prisma/client';
import { Usuario } from '../../../domain/entities/usuario.entity.js';
import { Email } from '../../../domain/value-objects/email.vo.js';
import { Apellido } from '../../../domain/value-objects/apellido.vo.js';
import { Nombre } from '../../../domain/value-objects/nombre.vo.js';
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
        segundo_nombre: null,
        apellido: usuario.obtenerApellido() || '',
        segundo_apellido: null,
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
        apellido: usuario.obtenerApellido() || '',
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
    console.log('respuesta de la base de datos', usuarioDB);
    return new Usuario(
      usuarioDB.id,
      new Email(usuarioDB.email),
      usuarioDB.password,
      new Nombre(usuarioDB.nombre),
      new Apellido(usuarioDB.apellido),
      usuarioDB.rol_id,
      usuarioDB.estado as EstadoUsuario,
      usuarioDB.fecha_creacion,
      usuarioDB.fecha_actualizacion
    );
  }
}