import { ValidationException } from '../../shared/exceptions/validation.exception.js';
export class Nombre {
  readonly valor: string;
  constructor(valor: string) {
    if (!this.esValido(valor)) {
      throw new ValidationException(
        'El nombre solo puede contener letras y espacios, sin números ni signos especiales'
      );
    }
    this.valor = valor.trim();
  }
  private esValido(nombre: string): boolean {
    if (!nombre || nombre.trim().length === 0) {
      return false;
    }
    const regex = /^[a-záéíóúñA-ZÁÉÍÓÚÑ\s]+$/;
    return regex.test(nombre);
  }
  public obtenerValor(): string {
    return this.valor;
  }
}