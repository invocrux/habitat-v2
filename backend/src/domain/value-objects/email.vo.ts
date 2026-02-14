import { ValidationException } from '../../shared/exceptions/validation.exception.js';
export class Email {
  readonly valor: string;
  constructor(valor: string) {
    if (!this.esValido(valor)) {
      throw new ValidationException('El email no es válido');
    }
    this.valor = valor;
  }
  private esValido(email: string): boolean {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  }
  
  public obtenerValor(): string {
    return this.valor;
  }
}