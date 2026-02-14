export interface IContrasenaEncriptacionService {
  hashear(contrasena: string): Promise<string>;
  verificar(contrasena: string, hash: string): Promise<boolean>;
}