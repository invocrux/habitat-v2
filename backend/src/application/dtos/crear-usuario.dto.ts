import { CrearUsuarioInput } from '../inputs/usuario.inputs.js';

export class CrearUsuarioDTO implements CrearUsuarioInput {
  email: string;
  password: string;
  nombre: string;
  apellido?: string;
  segundoNombre?: string;
  segundoApellido?: string;
  rolId?: string;

  constructor(input: CrearUsuarioInput) {
    const {
      email,
      password,
      nombre,
      apellido,
      segundoNombre,
      segundoApellido,
      rolId,
    } = input;

    this.email = email;
    this.password = password;
    this.nombre = nombre;
    this.apellido = apellido;
    this.segundoNombre = segundoNombre;
    this.segundoApellido = segundoApellido;
    this.rolId = rolId;
  }
}
