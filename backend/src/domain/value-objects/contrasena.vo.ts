import { ValidationException } from '../../shared/exceptions/validation.exception.js';
export class Contrasena {
  readonly valor: string;
  constructor(valor: string) {
    console.log('contrasena que esta llegando', valor);
    
    if (!this.esValida(valor)) {
      throw new ValidationException(
        'La contraseña debe tener mínimo 8 caracteres, al menos una mayúscula, un número y un carácter especial'
      );
    }
    this.valor = valor;
  }
  private esValida(contrasena: string): boolean {
    const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[.@$!%*?&])[A-Za-z\d.@$!%*?&]{8,}$/;
    return regex.test(contrasena);
  }
  public obtenerValor(): string {
    return this.valor;
  }
}