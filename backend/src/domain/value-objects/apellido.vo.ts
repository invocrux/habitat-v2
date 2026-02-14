import { ValidationException } from '../../shared/exceptions/validation.exception.js';
export class Apellido {
  readonly valor: string | null;
  constructor(valor?: string) {
    if (valor !== undefined && valor !== null && valor.trim().length > 0) {
      if (!this.esValido(valor)) {
        throw new ValidationException(
          'El apellido solo puede contener letras y espacios, sin números ni signos especiales'
        );
      }
      this.valor = valor.trim();
    } else {
      this.valor = null;
    }
  }
  private esValido(apellido: string): boolean {
    const regex = /^[a-záéíóúñA-ZÁÉÍÓÚÑ\s]+$/;
    return regex.test(apellido);
  }
  public obtenerValor(): string | null {
    return this.valor;
  }
}