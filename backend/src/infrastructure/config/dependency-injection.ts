import { PrismaClient } from "@prisma/client";
import { UsuarioPrismaRepository } from "../adapters/repositories/usuario.prisma.repository.js";
import { ProyectoPrismaRepository } from "../adapters/repositories/proyecto.prisma.repository.js";
import { CampoPersonalizadoPrismaReposity } from "../adapters/repositories/campo-personalizado.prisma.repository.js";
import { BeneficiarioPrismaRepository } from "../adapters/repositories/beneficiario.prisma.repository.js";
import { ValorCampoBeneficiarioPrismaRepository } from "../adapters/repositories/valor-campo-beneficiario.prisma.repository.js";
import { BcryptContrasenaEncriptacionService } from "../adapters/services/bcrypt-contrasena-encriptacion.service.js";
import { JsonwebtokenJwtService } from "../adapters/services/jsonwebtoken-jwt.service.js";
import { CrearUsuarioUseCase } from "../../domain/use-cases/crear-usuario.use-case.js";
import { AutenticarUsuarioUseCase } from "../../domain/use-cases/autenticar-usuario.use-case.js";
import { CambiarContrasenaUseCase } from "../../domain/use-cases/cambiar-contrasena.use-case.js";
import { ObtenerUsuarioUseCase } from "../../domain/use-cases/obtener-usuario.use-case.js";
import { ImportarProyectoUseCase } from "../../domain/use-cases/importar-proyecto.use-case.js";
import { EliminarProyectoUseCase } from "../../domain/use-cases/eliminar-proyecto.use-case.js";
import { ActualizarProyectoUseCase } from "../../domain/use-cases/actualizar-proyecto.use-case.js";
import { DuplicarProyectoUseCase } from "../../domain/use-cases/duplicar-proyecto.use-case.js";
import { UsuarioController } from "../adapters/controllers/usuario.controller.js";
import { ProyectoController } from "../adapters/controllers/proyecto.controller.js";
import { AutenticacionMiddleware } from "../middleware/autenticacion.middleware.js";
import { ErrorHandlerMiddleware } from "../middleware/error-handler.middleware.js";
import { UsuarioRoutes } from "../adapters/routes/usuario.routes.js";
import { AuthRoutes } from "../adapters/routes/auth.routes.js";
import { ProyectoRoutes } from "../adapters/routes/proyecto.routes.js";
import { ResendEmailService } from "../adapters/services/resend-email.service.js";
import { GoogleAuthService } from "../adapters/services/google-auth.service.js";
import { AutenticarGoogleUseCase } from "../../domain/use-cases/google-auth.use-case.js";
import { ListarProyectosUseCase } from "../../domain/use-cases/listar-proyecto.use-case.js";
import { ObtenerBeneficiariosUseCase } from "../../domain/use-cases/obtener-beneficiarios.use-case.js";
import { EditarPilaUseCase } from "../../domain/use-cases/editar-pila.use-case.js";
import { AgregarCampoUseCase } from "../../domain/use-cases/agregar-campo.use-case.js";
import { EliminarCampoUseCase } from "../../domain/use-cases/eliminar-campo.use-case.js";
import { ActualizarCampoUseCase } from "../../domain/use-cases/actualizar-campo.use-case.js";
import { CambiarFaseBeneficiariosUseCase } from "../../domain/use-cases/cambiar-fase-beneficiarios.use-case.js";
import { ActualizarCeldasUseCase } from "../../domain/use-cases/actualizar-celdas.use-case.js";
import { ObtenerValoresIdentificadorUseCase } from "../../domain/use-cases/obtener-valores-identificador.use-case.js";
import { ReordenarCamposUseCase } from "../../domain/use-cases/reordenar-campos.use-case.js";
import { ObtenerColumnasProyectoUseCase } from "../../domain/use-cases/obtener-columnas-proyecto.use-case.js";
import { ToggleEsBasicoUseCase } from "../../domain/use-cases/toggle-es-basico.use-case.js";
import { EliminarBeneficiarioUseCase } from "../../domain/use-cases/eliminar-beneficiario.use-case.js";
import { ConfigurarCamposFaseUseCase } from "../../domain/use-cases/configurar-campos-fase.use-case.js";
import { PreviewTipoCampoUseCase } from "../../domain/use-cases/preview-tipo-campo.use-case.js";
import { ConfigurarCampoUseCase } from "../../domain/use-cases/configurar-campo.use-case.js";
import { SocketEventEmitterService } from "../adapters/services/socket-event-emitter.service.js";
import { HistorialBeneficiarioPrismaRepository } from "../adapters/repositories/historial-beneficiario.prisma.repository.js";
import { HistorialService } from "../adapters/services/historial.service.js";
import { AuditBeneficiarioPrismaRepository } from "../adapters/repositories/audit-beneficiario.prisma.repository.js";
import { ListarAuditSubjectsUseCase } from "../../domain/use-cases/listar-audit-subjects.use-case.js";
import { ObtenerTimelineUseCase } from "../../domain/use-cases/obtener-timeline.use-case.js";
import { HistorialController } from "../adapters/controllers/historial.controller.js";
import { HistorialRoutes } from "../adapters/routes/historial.routes.js";
import { ConversacionHistorialPrismaRepository } from "../adapters/repositories/conversacion-historial.prisma.repository.js";
import { ConversacionHistorialController } from "../adapters/controllers/conversacion-historial.controller.js";
import { ConversacionHistorialRoutes } from "../adapters/routes/conversacion-historial.routes.js";
import { TablaConsolidadaPrismaRepository } from "../adapters/repositories/tabla-consolidada.prisma.repository.js";
import { ConsolidadoController } from "../adapters/controllers/consolidado.controller.js";
import { ConsolidadoRoutes } from "../adapters/routes/consolidado.routes.js";
import { CrearTablaConsolidadaUseCase } from "../../domain/use-cases/crear-tabla-consolidada.use-case.js";
import { ListarTablasConsolidadasUseCase } from "../../domain/use-cases/listar-tablas-consolidadas.use-case.js";
import { EliminarTablaConsolidadaUseCase } from "../../domain/use-cases/eliminar-tabla-consolidada.use-case.js";
import { ObtenerDatosTablaConsolidadaUseCase } from "../../domain/use-cases/obtener-datos-tabla-consolidada.use-case.js";
import { ObtenerValoresUnicosCampoUseCase } from "../../domain/use-cases/obtener-valores-unicos-campo.use-case.js";
import { CalcularCantidadTablaConsolidadaUseCase } from "../../domain/use-cases/calcular-cantidad-tabla-consolidada.use-case.js";
import { Server } from "socket.io";

/**
 * Creates a new PrismaClient with proper configuration for serverless/pooled connections.
 */
function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });
  
  return client;
}

// Global variable for singleton pattern (survives module reloads in dev AND prod)
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

/**
 * Gets or creates a PrismaClient singleton.
 * Uses global to ensure single instance across all environments.
 */
function getPrismaClientSingleton(): PrismaClient {
  if (!global.__prisma) {
    global.__prisma = createPrismaClient();
    // Eager connect to avoid "Engine is not yet connected" errors
    global.__prisma.$connect().catch((err: any) => {
      console.error("[Prisma] Failed to connect:", err);
    });
    console.log("[Prisma] Singleton created and connecting...");
  }
  return global.__prisma;
}

export class DependencyInjectionContainer {
  private static prisma: PrismaClient | null = null;
  private static io = new SocketEventEmitterService();

  /**
   * Get the PrismaClient instance using lazy initialization.
   * Uses the singleton to ensure connection survives serverless cold starts.
   */
  private static getPrismaClient(): PrismaClient {
    if (!this.prisma) {
      this.prisma = getPrismaClientSingleton();
    }
    return this.prisma;
  }

  /**
   * Force reconnection - useful when connection is stale
   */
  static async reconectar(): Promise<void> {
    if (this.prisma) {
      await this.prisma.$disconnect();
      this.prisma = null;
    }
    // Force new connection
    await this.getPrismaClient().$connect();
    console.log("[Prisma] Reconnected successfully");
  }

  static obtenerEventEmitter() {
    return this.io;
  }

  static configurarSocketIO(server: Server) {
    this.io.setIO(server);
  }

  // Repositories
  static obtenerUsuarioRepository() {
    return new UsuarioPrismaRepository(this.getPrismaClient());
  }

  static obtenerProyectoRepository() {
    return new ProyectoPrismaRepository(this.getPrismaClient());
  }

  static obtenerCampoPersonalizadoRepository() {
    return new CampoPersonalizadoPrismaReposity(this.getPrismaClient());
  }

  static obtenerBeneficiarioRepository() {
    return new BeneficiarioPrismaRepository(this.getPrismaClient());
  }

  static obtenerValorCampoBeneficiarioRepository() {
    return new ValorCampoBeneficiarioPrismaRepository(this.getPrismaClient());
  }

  static obtenerHistorialBeneficiarioRepository() {
    return new HistorialBeneficiarioPrismaRepository(this.getPrismaClient());
  }

  static obtenerAuditBeneficiarioRepository() {
    return new AuditBeneficiarioPrismaRepository(this.getPrismaClient());
  }

  // Services
  static obtenerContrasenaService() {
    return new BcryptContrasenaEncriptacionService();
  }

  static obtenerJwtService() {
    return new JsonwebtokenJwtService();
  }

  static obtenerEnvioCorreoService() {
    return new ResendEmailService();
  }

  static obtenerHistorialService() {
    return new HistorialService(this.obtenerHistorialBeneficiarioRepository());
  }

  static obtenerIniciarSesionGoogle() {
    return new GoogleAuthService(
      process.env.GOOGLE_CLIENT_ID || "",
      process.env.GOOGLE_CLIENT_SECRET || "",
    );
  }

  // Use Cases
  static obtenerCrearUsuarioUseCase() {
    return new CrearUsuarioUseCase(
      this.obtenerUsuarioRepository(),
      this.obtenerContrasenaService(),
    );
  }

  static obtenerAutenticarUsuarioUseCase() {
    return new AutenticarUsuarioUseCase(
      this.obtenerUsuarioRepository(),
      this.obtenerContrasenaService(),
      this.obtenerJwtService(),
    );
  }

  static obtenerObtenerUsuarioUseCase() {
    return new ObtenerUsuarioUseCase(this.obtenerUsuarioRepository());
  }

  static obtenerCambiarContrasenaUseCase() {
    return new CambiarContrasenaUseCase(
      this.obtenerUsuarioRepository(),
      this.obtenerContrasenaService(),
    );
  }

  static obtenerIniciarSesionUseCase() {
    return new AutenticarGoogleUseCase(
      this.obtenerUsuarioRepository(),
      this.obtenerJwtService(),
      this.obtenerIniciarSesionGoogle(),
    );
  }

  static obtenerImportarProyectoUseCase() {
    return new ImportarProyectoUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
      this.obtenerBeneficiarioRepository(),
      this.obtenerValorCampoBeneficiarioRepository(),
      this.obtenerEventEmitter(),
      this.obtenerHistorialService(),
      this.obtenerAuditBeneficiarioRepository(),
    );
  }

  static obtenerListarProyectoUseCase() {
    return new ListarProyectosUseCase(this.obtenerProyectoRepository());
  }

  static obtenerObtenerBeneficiariosUseCase() {
    return new ObtenerBeneficiariosUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
      this.obtenerBeneficiarioRepository(),
    );
  }

  static obtenerEliminarProyectoUseCase() {
    return new EliminarProyectoUseCase(this.obtenerProyectoRepository());
  }

  static obtenerActualizarProyectoUseCase() {
    return new ActualizarProyectoUseCase(this.obtenerProyectoRepository());
  }

  static obtenerDuplicarProyectoUseCase() {
    return new DuplicarProyectoUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
      this.obtenerBeneficiarioRepository(),
      this.obtenerValorCampoBeneficiarioRepository(),
    );
  }

  static obtenerEditarPilaUseCase() {
    return new EditarPilaUseCase(
      this.obtenerCampoPersonalizadoRepository(),
      this.obtenerValorCampoBeneficiarioRepository(),
    );
  }

  static obtenerAgregarCampoUseCase() {
    return new AgregarCampoUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
      this.obtenerBeneficiarioRepository(),
      this.obtenerValorCampoBeneficiarioRepository(),
    );
  }

  static obtenerEliminarCampoUseCase() {
    return new EliminarCampoUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
    );
  }

  static obtenerActualizarCampoUseCase() {
    return new ActualizarCampoUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
    );
  }

  static obtenerCambiarFaseBeneficiariosUseCase() {
    return new CambiarFaseBeneficiariosUseCase(
      this.obtenerCampoPersonalizadoRepository(),
      this.obtenerValorCampoBeneficiarioRepository(),
      this.obtenerBeneficiarioRepository(),
      this.obtenerHistorialService(),
      this.obtenerAuditBeneficiarioRepository(),
    );
  }

  static obtenerActualizarCeldasUseCase() {
    return new ActualizarCeldasUseCase(
      this.obtenerCampoPersonalizadoRepository(),
      this.obtenerValorCampoBeneficiarioRepository(),
      this.obtenerHistorialBeneficiarioRepository(),
      this.obtenerAuditBeneficiarioRepository(),
    );
  }

  static obtenerValoresIdentificadorUseCase() {
    return new ObtenerValoresIdentificadorUseCase(
      this.obtenerCampoPersonalizadoRepository(),
      this.obtenerValorCampoBeneficiarioRepository(),
    );
  }

  static obtenerReordenarCamposUseCase() {
    return new ReordenarCamposUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
    );
  }

  static obtenerColumnasProyectoUseCase() {
    return new ObtenerColumnasProyectoUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
    );
  }

  static obtenerToggleEsBasicoUseCase() {
    return new ToggleEsBasicoUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
    );
  }

  static obtenerEliminarBeneficiarioUseCase() {
    return new EliminarBeneficiarioUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerBeneficiarioRepository(),
      this.obtenerAuditBeneficiarioRepository(),
    );
  }

  static obtenerListarAuditSubjectsUseCase() {
    return new ListarAuditSubjectsUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerAuditBeneficiarioRepository(),
    );
  }

  static obtenerObtenerTimelineUseCase() {
    return new ObtenerTimelineUseCase(
      this.obtenerAuditBeneficiarioRepository(),
    );
  }

  static obtenerConfigurarCamposFaseUseCase() {
    return new ConfigurarCamposFaseUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
    );
  }

  static obtenerPreviewTipoCampoUseCase() {
    return new PreviewTipoCampoUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
      this.obtenerValorCampoBeneficiarioRepository(),
    );
  }

  static obtenerConfigurarCampoUseCase() {
    return new ConfigurarCampoUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerCampoPersonalizadoRepository(),
      this.obtenerValorCampoBeneficiarioRepository(),
    );
  }

  // Controllers
  static obtenerUsuarioController() {
    return new UsuarioController(
      this.obtenerCrearUsuarioUseCase(),
      this.obtenerAutenticarUsuarioUseCase(),
      this.obtenerObtenerUsuarioUseCase(),
      this.obtenerCambiarContrasenaUseCase(),
      this.obtenerEnvioCorreoService(),
      this.obtenerIniciarSesionUseCase(),
    );
  }

  static obtenerProyectoController() {
    return new ProyectoController(
      this.obtenerImportarProyectoUseCase(),
      this.obtenerListarProyectoUseCase(),
      this.obtenerObtenerBeneficiariosUseCase(),
      this.obtenerEliminarProyectoUseCase(),
      this.obtenerActualizarProyectoUseCase(),
      this.obtenerDuplicarProyectoUseCase(),
      this.obtenerEditarPilaUseCase(),
      this.obtenerAgregarCampoUseCase(),
      this.obtenerEliminarCampoUseCase(),
      this.obtenerActualizarCampoUseCase(),
      this.obtenerCambiarFaseBeneficiariosUseCase(),
      this.obtenerHistorialBeneficiarioRepository(),
      this.obtenerActualizarCeldasUseCase(),
      this.obtenerValoresIdentificadorUseCase(),
      this.obtenerReordenarCamposUseCase(),
      this.obtenerColumnasProyectoUseCase(),
      this.obtenerToggleEsBasicoUseCase(),
      this.obtenerEliminarBeneficiarioUseCase(),
      this.obtenerConfigurarCamposFaseUseCase(),
      this.obtenerPreviewTipoCampoUseCase(),
      this.obtenerConfigurarCampoUseCase(),
    );
  }

  // Middleware
  static obtenerAutenticacionMiddleware() {
    return new AutenticacionMiddleware(this.obtenerJwtService());
  }

  static obtenerErrorHandlerMiddleware() {
    return new ErrorHandlerMiddleware();
  }

  // Routes
  static obtenerUsuarioRoutes() {
    return new UsuarioRoutes(
      this.obtenerUsuarioController(),
      this.obtenerAutenticacionMiddleware(),
    );
  }

  static obtenerAuthRoutes() {
    return new AuthRoutes(this.obtenerUsuarioController());
  }

  static obtenerProyectoRoutes() {
    return new ProyectoRoutes(
      this.obtenerProyectoController(),
      this.obtenerAutenticacionMiddleware(),
    );
  }

  // Conversacion Historial
  static obtenerConversacionHistorialRepository() {
    return new ConversacionHistorialPrismaRepository(this.getPrismaClient());
  }

  static obtenerConversacionHistorialController() {
    return new ConversacionHistorialController(
      this.obtenerConversacionHistorialRepository(),
    );
  }

  static obtenerConversacionHistorialRoutes() {
    return new ConversacionHistorialRoutes(
      this.obtenerConversacionHistorialController(),
      this.obtenerAutenticacionMiddleware(),
    );
  }

  // Tabla Consolidada
  static obtenerTablaConsolidadaRepository() {
    return new TablaConsolidadaPrismaRepository(this.getPrismaClient());
  }

  static obtenerCrearTablaConsolidadaUseCase() {
    return new CrearTablaConsolidadaUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerTablaConsolidadaRepository(),
    );
  }

  static obtenerListarTablasConsolidadasUseCase() {
    return new ListarTablasConsolidadasUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerTablaConsolidadaRepository(),
    );
  }

  static obtenerEliminarTablaConsolidadaUseCase() {
    return new EliminarTablaConsolidadaUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerTablaConsolidadaRepository(),
    );
  }

  static obtenerDatosTablaConsolidadaUseCase() {
    return new ObtenerDatosTablaConsolidadaUseCase(
      this.obtenerTablaConsolidadaRepository(),
      this.obtenerBeneficiarioRepository(),
    );
  }

  static obtenerValoresUnicosCampoUseCase() {
    return new ObtenerValoresUnicosCampoUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerBeneficiarioRepository(),
    );
  }

  static obtenerCalcularCantidadTablaConsolidadaUseCase() {
    return new CalcularCantidadTablaConsolidadaUseCase(
      this.obtenerProyectoRepository(),
      this.obtenerBeneficiarioRepository(),
    );
  }

  static obtenerConsolidadoController() {
    return new ConsolidadoController(
      this.obtenerCrearTablaConsolidadaUseCase(),
      this.obtenerListarTablasConsolidadasUseCase(),
      this.obtenerEliminarTablaConsolidadaUseCase(),
      this.obtenerDatosTablaConsolidadaUseCase(),
      this.obtenerValoresUnicosCampoUseCase(),
      this.obtenerCalcularCantidadTablaConsolidadaUseCase(),
    );
  }

  static obtenerConsolidadoRoutes() {
    return new ConsolidadoRoutes(
      this.obtenerConsolidadoController(),
      this.obtenerAutenticacionMiddleware(),
    );
  }

  static obtenerHistorialController() {
    return new HistorialController(
      this.obtenerListarAuditSubjectsUseCase(),
      this.obtenerObtenerTimelineUseCase(),
    );
  }

  static obtenerHistorialRoutes() {
    return new HistorialRoutes(
      this.obtenerHistorialController(),
      this.obtenerAutenticacionMiddleware(),
    );
  }

  // Prisma
  static obtenerPrisma() {
    return this.getPrismaClient();
  }

  static async desconectar() {
    if (this.prisma) {
      await this.prisma.$disconnect();
      this.prisma = null;
    }
  }
}
