import { EstadoUsuario } from '../../shared/enums/estado-usuario.enum.js';

/**
 * Input para crear un nuevo usuario (sin ID - lo genera la BD)
 */
export interface CrearUsuarioInput {
  email: string;
  password: string;
  nombre: string;
  apellido?: string;
  segundoNombre?: string;
  segundoApellido?: string;
  rolId?: string;
}

/**
 * Input para reconstruir un usuario desde la BD (tiene ID)
 */
export interface ReconstruirUsuarioInput {
  id: string;
  email: string;
  password: string;
  nombre: string;
  apellido?: string;
  segundoNombre?: string;
  segundoApellido?: string;
  rolId: string;
  estado?: EstadoUsuario;
  fechaCreacion?: Date;
  fechaActualizacion?: Date;
  photoUrl?: string;
}

/**
 * Input para la respuesta de usuario (output DTO)
 */
export interface RespuestaUsuarioInput {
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
}


export interface AuthResponse {
  token: string;
  usuario: {
    id: string;
    email: string;
    nombre: string;
    apellido: string | null;
    rolId: string;
    photoUrl: string;
  };
}