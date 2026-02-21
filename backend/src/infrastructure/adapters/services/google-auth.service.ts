import { OAuth2Client } from 'google-auth-library';
import { IGoogleAuthService, GoogleUserPayload } from '../../../domain/ports/services/google-auth.service.port.js';
import { ValidationException } from '../../../shared/exceptions/validation.exception.js';

export class GoogleAuthService implements IGoogleAuthService {
  private client: OAuth2Client;

  constructor(
    private clientId: string,
    private clientSecret: string,
    private redirectUri: string = 'postmessage'
  ) {
    this.client = new OAuth2Client(clientId, clientSecret, redirectUri);
  }

  async verificarCode(code: string): Promise<GoogleUserPayload> {
    try {
      // Intercambiar el code por tokens
      const { tokens } = await this.client.getToken(code);
      
      if (!tokens.id_token) {
        throw new ValidationException('No se recibió id_token de Google');
      }

      // Verificar el id_token
      const ticket = await this.client.verifyIdToken({
        idToken: tokens.id_token,
        audience: this.clientId,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        throw new ValidationException('Token de Google inválido');
      }

      return {
        googleId: payload.sub,
        email: payload.email!,
        nombre: payload.given_name || payload.name?.split(' ')[0] || 'Usuario',
        apellido: payload.family_name || payload.name?.split(' ').slice(1).join(' ') || '',
        photoUrl: payload.picture,
      };
    } catch (error) {
      console.error('Error verificando code de Google:', error);
      throw new ValidationException('No se pudo verificar el código de Google');
    }
  }
}