import { RespuestaUsuarioInput } from '../inputs/usuario.inputs.js';

export class RespuestaUsuarioDTO implements RespuestaUsuarioInput {
  id: string;
  email: string;
  nombre: string;
  apellido: string | null;
  segundoNombre?: string | null;
  segundoApellido?: string | null;
  rolId: string;
  estado: string;
  fechaCreacion: Date;
  fechaActualizacion: Date;

  constructor(input: RespuestaUsuarioInput) {
    const {
      id,
      email,
      nombre,
      apellido,
      segundoNombre,
      segundoApellido,
      rolId,
      estado,
      fechaCreacion,
      fechaActualizacion,
    } = input;

    this.id = id;
    this.email = email;
    this.nombre = nombre;
    this.apellido = apellido;
    this.segundoNombre = segundoNombre;
    this.segundoApellido = segundoApellido;
    this.rolId = rolId;
    this.estado = estado;
    this.fechaCreacion = fechaCreacion;
    this.fechaActualizacion = fechaActualizacion;
  }

  /**
   * Factory method para crear desde una entidad Usuario
   */
  static fromEntity(usuario: {
    obtenerId: () => string;
    obtenerEmail: () => string;
    obtenerNombre: () => string;
    obtenerApellido: () => string | null;
    obtenerSegundoNombre?: () => string | null;
    obtenerSegundoApellido?: () => string | null;
    obtenerRolId: () => string;
    obtenerEstado: () => string;
    obtenerFechaCreacion: () => Date;
    obtenerFechaActualizacion: () => Date;
  }): RespuestaUsuarioDTO {
    return new RespuestaUsuarioDTO({
      id: usuario.obtenerId(),
      email: usuario.obtenerEmail(),
      nombre: usuario.obtenerNombre(),
      apellido: usuario.obtenerApellido(),
      segundoNombre: usuario.obtenerSegundoNombre?.() ?? null,
      segundoApellido: usuario.obtenerSegundoApellido?.() ?? null,
      rolId: usuario.obtenerRolId(),
      estado: usuario.obtenerEstado(),
      fechaCreacion: usuario.obtenerFechaCreacion(),
      fechaActualizacion: usuario.obtenerFechaActualizacion(),
    });
  }
}
