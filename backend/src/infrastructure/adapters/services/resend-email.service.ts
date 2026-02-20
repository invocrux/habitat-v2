import { Resend } from "resend";
import {
  ISendEmailService,
  OpcionesEmail,
  ResultadoSendEmail,
} from "../../../domain/ports/services/email.service.port";

export class ResendEmailService implements ISendEmailService {
  private readonly SECRET_KEY = process.env.RESEND_KEY;
  private readonly FROM_EMAIL =
    process.env.RESEND_FROM ?? "Habitat <onboarding@resend.dev>";
  private readonly resend = new Resend(this.SECRET_KEY);

  async enviarEmail(params: OpcionesEmail): Promise<ResultadoSendEmail> {
    const { data, error } = await this.resend.emails.send({
      from: this.FROM_EMAIL, // esto tambien tenemos que cambiarlo cuando tengamos nuestro dominio
      to: [params.destinatario], // por el momento solo sera uno a la vez, cuando se necesite varios venimos aqui
      subject: params.asunto,
      html: params.html,
    });

    if (error) {
      console.error({ error });
      return {
        exitoso: false,
        mensajeId: "Error al enviar el Correo",
      };
    }

    return {
      exitoso: true,
      mensajeId: data?.id ?? "sin-id",
    };
  }
}
