export function generarEmailBienvenida(nombre: string): string {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Bienvenido a Habitat</title>
  <!--[if mso]>
  <style type="text/css">
    table { border-collapse: collapse; }
    .button { padding: 16px 32px !important; }
  </style>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #f8f6f6; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; -webkit-font-smoothing: antialiased;">
  
  <!-- Wrapper -->
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8f6f6;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        
        <!-- Email Container -->
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="background-color: #ffffff; border-radius: 16px; overflow: hidden;">
          
          <!-- Logo Section -->
          <tr>
            <td align="center" style="padding: 40px 40px 32px 40px;">
              <img src="https://habitat-completo-image.s3.us-east-2.amazonaws.com/Habitat-png.png" alt="Habitat" width="200" style="display: block; border: 0;">
            </td>
          </tr>

          <!-- Welcome Text -->
          <tr>
            <td align="center" style="padding: 0 40px 32px 40px;">
              <h1 style="margin: 0 0 16px 0; font-size: 28px; font-weight: 700; color: #1e293b; line-height: 1.3;">
                ¡Bienvenido a Habitat, ${nombre}!
              </h1>
              <p style="margin: 0; font-size: 16px; color: #64748b; line-height: 1.6; max-width: 420px;">
                Estamos encantados de tenerte aquí. Habitat está diseñado para simplificar el flujo de trabajo de tu equipo y reunir todos tus proyectos en un solo lugar.
              </p>
            </td>
          </tr>

          <!-- Banner -->
          <tr>
            <td style="padding: 0 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-radius: 12px; overflow: hidden;">
                <tr>
                  <td align="center" background="https://habitat-completo-image.s3.us-east-2.amazonaws.com/Banner.png" style="background-image: url('https://habitat-completo-image.s3.us-east-2.amazonaws.com/Banner.png'); background-size: cover; background-position: center; padding: 40px 20px;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="background-color: #ffffff; border-radius: 50px; padding: 12px 24px; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
                          <img src="https://habitat-completo-image.s3.us-east-2.amazonaws.com/rocket.png" alt="Rocket" width="20" height="20" style="display: inline-block; vertical-align: middle; margin-right: 8px;">
                          <span style="font-size: 14px; font-weight: 600; color: #1e293b;">Tu viaje comienza aquí</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Features Section -->
          <tr>
            <td style="padding: 32px 40px;">
              
              <!-- Feature 1 -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 24px;">
                <tr>
                  <td width="52" valign="top">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="background-color: #fef3ed; border-radius: 10px; width: 44px; height: 44px; text-align: center; vertical-align: middle;">
                          <img src="https://habitat-completo-image.s3.us-east-2.amazonaws.com/grupo.png" alt="Grupo" width="24" height="24" style="display: block; margin: 10px auto;">
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td style="padding-left: 16px;" valign="top">
                    <h3 style="margin: 0 0 6px 0; font-size: 16px; font-weight: 700; color: #1e293b;">
                      Colaboración en Tiempo Real
                    </h3>
                    <p style="margin: 0; font-size: 14px; color: #64748b; line-height: 1.5;">
                      Invita a los miembros de tu equipo y comienza a colaborar en tareas en tiempo real. Sin más cadenas de correos.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Feature 2 -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td width="52" valign="top">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="background-color: #fef3ed; border-radius: 10px; width: 44px; height: 44px; text-align: center; vertical-align: middle;">
                          <img src="https://habitat-completo-image.s3.us-east-2.amazonaws.com/chart.png" alt="Chart" width="24" height="24" style="display: block; margin: 10px auto;">
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td style="padding-left: 16px;" valign="top">
                    <h3 style="margin: 0 0 6px 0; font-size: 16px; font-weight: 700; color: #1e293b;">
                      Informes Inteligentes
                    </h3>
                    <p style="margin: 0; font-size: 14px; color: #64748b; line-height: 1.5;">
                      Realiza seguimiento del progreso con datos automatizados e informes que te ayudan a tomar mejores decisiones.
                    </p>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- CTA Button -->
          <tr>
            <td align="center" style="padding: 8px 40px 40px 40px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                  <td align="center" style="background-color: #ec5b13; border-radius: 12px;">
                    <a href="#" target="_blank" style="display: block; padding: 18px 32px; font-size: 16px; font-weight: 700; color: #ffffff; text-decoration: none;">
                      Comenzar
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin: 16px 0 0 0; font-size: 13px; color: #94a3b8;">
                Accede a tu cuenta y comienza a explorar.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 32px 40px; border-top: 1px solid #e2e8f0;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center">
                    <p style="margin: 0; font-size: 13px; color: #94a3b8; line-height: 1.6;">
                      © ${new Date().getFullYear()} Habitat Technologies Inc.<br>
                      Transformando la gestión de proyectos.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
        <!-- End Email Container -->

      </td>
    </tr>
  </table>
  <!-- End Wrapper -->

</body>
</html>
  `.trim();
}
