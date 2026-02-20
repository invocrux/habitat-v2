export interface ISendEmailService {
  enviarEmail(params: OpcionesEmail): Promise<ResultadoSendEmail>;
}

export interface OpcionesEmail {
  destinatario: string;
  asunto: string;
  html: string;
}

export interface ResultadoSendEmail {
  exitoso: boolean;
  mensajeId: string;
}
