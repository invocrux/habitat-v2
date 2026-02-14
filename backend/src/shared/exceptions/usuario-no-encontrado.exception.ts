export class UsuarioNoEncontradoException extends Error {
  constructor(mensaje: string = 'Usuario no encontrado') {
    super(mensaje);
    this.name = 'UsuarioNoEncontradoException';
  }
}