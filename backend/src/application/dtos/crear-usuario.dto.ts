export class CrearUsuarioDTO {
  email: string;
  password: string;
  nombre: string;
  apellido?: string;
  rolId?: string;
  constructor(
    email: string,
    password: string,
    nombre: string,
    apellido?: string,
    rolId?: string
  ) {
    this.email = email;
    this.password = password;
    this.nombre = nombre;
    this.apellido = apellido;
    this.rolId = rolId;
  }
}