import { Email } from "../value-objects/email.vo.js";
import { Contrasena } from "../value-objects/contrasena.vo.js";
import { Nombre } from "../value-objects/nombre.vo.js";
import { Apellido } from "../value-objects/apellido.vo.js";
import { SegundoNombre } from "../value-objects/segundo-nombre.vo.js";
import { EstadoUsuario } from "../../shared/enums/estado-usuario.enum.js";
import {
  CrearUsuarioInput,
  ReconstruirUsuarioInput,
} from "../../application/inputs/usuario.inputs.js";

interface UsuarioConstructorInput {
  id: string;
  email: Email;
  password: string;
  nombre: Nombre;
  apellido: Apellido;
  segundoNombre?: SegundoNombre;
  segundoApellido?: Apellido;
  rolId: string;
  estado?: EstadoUsuario;
  fechaCreacion?: Date;
  fechaActualizacion?: Date;
  googleId?: string;
  photoUrl?: string;
}

export class Usuario {
  readonly id: string;
  readonly email: Email;
  readonly password: string;
  readonly nombre: Nombre;
  readonly apellido: Apellido;
  readonly segundoNombre?: SegundoNombre;
  readonly segundoApellido?: Apellido;
  readonly rolId: string;
  readonly estado: EstadoUsuario;
  readonly fechaCreacion: Date;
  readonly fechaActualizacion: Date;
  readonly googleId?: string;
  readonly photoUrl?: string;

  constructor(input: UsuarioConstructorInput) {
    const {
      id,
      email,
      password,
      nombre,
      apellido,
      segundoNombre,
      segundoApellido,
      rolId,
      estado = EstadoUsuario.ACTIVO,
      fechaCreacion = new Date(),
      fechaActualizacion = new Date(),
      googleId,
      photoUrl,
    } = input;

    this.id = id;
    this.email = email;
    this.password = password;
    this.nombre = nombre;
    this.apellido = apellido;
    this.segundoNombre = segundoNombre;
    this.segundoApellido = segundoApellido;
    this.rolId = rolId;
    this.estado = estado;
    this.fechaCreacion = fechaCreacion;
    this.fechaActualizacion = fechaActualizacion;
    this.googleId = googleId;
    this.photoUrl = photoUrl;
  }

  /**
   * Factory method para crear un NUEVO usuario (sin ID - lo genera la BD)
   */
  public static crear(input: CrearUsuarioInput): Usuario {
    const {
      email,
      password,
      nombre,
      apellido,
      segundoNombre,
      segundoApellido,
      rolId = "6b0b19b2-16c1-43f3-957c-d3f9f0c95c24",
    } = input;

    const emailVO = new Email(email);
    const passwordVO = new Contrasena(password);
    const nombreVO = new Nombre(nombre);
    const apellidoVO = new Apellido(apellido);
    const segundoNombreVO = segundoNombre
      ? new SegundoNombre(segundoNombre)
      : undefined;
    const segundoApellidoVO = segundoApellido
      ? new Apellido(segundoApellido)
      : undefined;

    return new Usuario({
      id: "", // Será generado por la BD
      email: emailVO,
      password: passwordVO.obtenerValor(),
      nombre: nombreVO,
      apellido: apellidoVO,
      segundoNombre: segundoNombreVO,
      segundoApellido: segundoApellidoVO,
      rolId,
    });
  }

  /**
   * Factory method para reconstruir un usuario desde la BD (ya tiene ID)
   */
  public static reconstruir(input: ReconstruirUsuarioInput): Usuario {
    const {
      id,
      email,
      password,
      nombre,
      apellido,
      segundoNombre,
      segundoApellido,
      rolId,
      estado = EstadoUsuario.ACTIVO,
      fechaCreacion = new Date(),
      fechaActualizacion = new Date(),
      photoUrl,
    } = input;

    const emailVO = new Email(email);
    const nombreVO = new Nombre(nombre);
    const apellidoVO = new Apellido(apellido);
    const segundoNombreVO = segundoNombre
      ? new SegundoNombre(segundoNombre)
      : undefined;
    const segundoApellidoVO = segundoApellido
      ? new Apellido(segundoApellido)
      : undefined;

    return new Usuario({
      id,
      email: emailVO,
      password, // Ya viene hasheada de la BD
      nombre: nombreVO,
      apellido: apellidoVO,
      segundoNombre: segundoNombreVO,
      segundoApellido: segundoApellidoVO,
      rolId,
      estado,
      fechaCreacion,
      fechaActualizacion,
      photoUrl,
    });
  }

  public cambiarContrasena(nuevaContrasena: Contrasena): Usuario {
    return new Usuario({
      id: this.id,
      email: this.email,
      password: nuevaContrasena.obtenerValor(),
      nombre: this.nombre,
      apellido: this.apellido,
      segundoNombre: this.segundoNombre,
      segundoApellido: this.segundoApellido,
      rolId: this.rolId,
      estado: this.estado,
      fechaCreacion: this.fechaCreacion,
      fechaActualizacion: new Date(),
    });
  }

  public static crearDesdeGoogle(input: {
    googleId: string;
    email: string;
    nombre: string;
    apellido: string;
    photoUrl?: string;
  }): Usuario {
    const emailVO = new Email(input.email);
    const nombreVO = new Nombre(input.nombre);
    const apellidoVO = new Apellido(input.apellido || "Sin apellido");
    return new Usuario({
      id: "", // Generado por BD
      email: emailVO,
      password: "", // Sin password para usuarios de Google
      nombre: nombreVO,
      apellido: apellidoVO,
      rolId: "6b0b19b2-16c1-43f3-957c-d3f9f0c95c24", // Rol por defecto
      googleId: input.googleId,
    });
  }

  public vincularGoogle(googleId: string): Usuario {
    return new Usuario({
      id: this.id,
      email: this.email,
      password: this.password,
      nombre: this.nombre,
      apellido: this.apellido,
      segundoNombre: this.segundoNombre,
      segundoApellido: this.segundoApellido,
      rolId: this.rolId,
      estado: this.estado,
      fechaCreacion: this.fechaCreacion,
      fechaActualizacion: new Date(),
      googleId,
    });
  }

  public obtenerGoogleId(): string | undefined {
    return this.googleId;
  }

  public obtenerEmail(): string {
    return this.email.obtenerValor();
  }

  public obtenerNombre(): string {
    return this.nombre.obtenerValor();
  }

  public obtenerApellido(): string | null {
    return this.apellido.obtenerValor();
  }

  public obtenerSegundoNombre(): string | null {
    return this.segundoNombre?.obtenerValor() ?? null;
  }

  public obtenerSegundoApellido(): string | null {
    return this.segundoApellido?.obtenerValor() ?? null;
  }

  public obtenerEstado(): EstadoUsuario {
    return this.estado;
  }

  public obtenerRolId(): string {
    return this.rolId;
  }

  public obtenerId(): string {
    return this.id;
  }

  public obtenerPassword(): string {
    return this.password;
  }

  public obtenerFechaCreacion(): Date {
    return this.fechaCreacion;
  }

  public obtenerFechaActualizacion(): Date {
    return this.fechaActualizacion;
  }

  public obtenerPhotoUrl(): string | undefined {
    return this.photoUrl;
  }

  /**
   * Retorna la foto del usuario o genera un avatar de Dicebear si no tiene
   */
  public obtenerPhotoUrlODefault(): string {
    if (this.photoUrl) return this.photoUrl;
    return `https://api.dicebear.com/9.x/bottts/svg?seed=${this.email.obtenerValor()}&radius=50&backgroundColor=F97415&face=square01,square02,square03,round01,round02`;
  }

  public esIgual(otro: Usuario): boolean {
    return this.id === otro.id;
  }
}
