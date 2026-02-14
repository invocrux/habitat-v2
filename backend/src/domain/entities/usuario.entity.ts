import { Email } from '../value-objects/email.vo.js';
import { Contrasena } from '../value-objects/contrasena.vo.js';
import { Nombre } from '../value-objects/nombre.vo.js';
import { Apellido } from '../value-objects/apellido.vo.js';
import { ValidationException } from '../../shared/exceptions/validation.exception.js';
import { EstadoUsuario } from '../../shared/enums/estado-usuario.enum.js';

export class Usuario {
  readonly id: string;
  readonly email: Email;
  readonly password: string;
  readonly nombre: Nombre;
  readonly apellido: Apellido;
  readonly rolId: string;
  readonly estado: EstadoUsuario;
  readonly fechaCreacion: Date;
  readonly fechaActualizacion: Date;
  constructor(
    id: string,
    email: Email,
    password: string,
    nombre: Nombre,
    apellido: Apellido,
    rolId: string,
    estado: EstadoUsuario = EstadoUsuario.ACTIVO,
    fechaCreacion: Date = new Date(),
    fechaActualizacion: Date = new Date()
  ) {
    this.validar();
    this.id = id;
    this.email = email;
    this.password = password;
    this.nombre = nombre;
    this.apellido = apellido;
    this.rolId = rolId;
    this.estado = estado;
    this.fechaCreacion = fechaCreacion;
    this.fechaActualizacion = fechaActualizacion;
  }
  private validar(): void {
    // Validaciones adicionales si es necesario
  }

   public cambiarContrasena(nuevaContrasena: Contrasena): Usuario {
    return new Usuario(
      this.id,
      this.email,
      nuevaContrasena.obtenerValor(),
      this.nombre,
      this.apellido,
      this.rolId,
      this.estado,
      this.fechaCreacion,
      new Date()
    );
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

   public static crear(
    id: string,
    email: string,
    password: string,
    nombre: string,
    apellido?: string,
    rolId: string = 'default-role-id',
    estado: EstadoUsuario = EstadoUsuario.ACTIVO
  ): Usuario {
    const emailVO = new Email(email);
    const passwordVO = new Contrasena(password);
    const nombreVO = new Nombre(nombre);
    const apellidoVO = new Apellido(apellido);
    return new Usuario(
      id,
      emailVO,
      passwordVO.obtenerValor(),
      nombreVO,
      apellidoVO,
      rolId,
      estado
    );
  }

   public esIgual(otro: Usuario): boolean {
    return this.id === otro.id;
  }
}