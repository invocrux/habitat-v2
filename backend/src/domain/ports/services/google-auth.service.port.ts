export interface GoogleUserPayload {
  googleId: string;
  email: string;
  nombre: string;
  apellido: string;
  photoUrl?: string;
}

export interface IGoogleAuthService {
  verificarCode(code: string): Promise<GoogleUserPayload>;
}