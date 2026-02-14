export class RespuestaUsuarioDTO {
  id: string;
  email: string;
  nombre: string;
  apellido: string | null;
  rolId: string;
  estado: string;
  fechaCreacion: Date;
  fechaActualizacion: Date;
  constructor(
    id: string,
    email: string,
    nombre: string,
    apellido: string | null,
    rolId: string,
    estado: string,
    fechaCreacion: Date,
    fechaActualizacion: Date
  ) {
    this.id = id;
    this.email = email;
    this.nombre = nombre;
    this.apellido = apellido;
    this.rolId = rolId;
    this.estado = estado;
    this.fechaCreacion = fechaCreacion;
    this.fechaActualizacion = fechaActualizacion;
  }
}