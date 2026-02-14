export interface IJwtService {
  generar(payload: Record<string, string | number | boolean>): Promise<string>;
  verificar(token: string): Promise<Record<string, string | number | boolean>>;
}