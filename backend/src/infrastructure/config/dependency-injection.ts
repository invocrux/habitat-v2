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
import { SocketEventEmitterService } from "../adapters/services/socket-event-emitter.service.js";
import { Server } from "socket.io";

export class DependencyInjectionContainer {
  private static prisma: PrismaClient = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });
  private static io = new SocketEventEmitterService();

  static obtenerEventEmitter() {
    return this.io;
  }

  static configurarSocketIO(server: Server) {
    this.io.setIO(server);
  }

  // Repositories
  static obtenerUsuarioRepository() {
    return new UsuarioPrismaRepository(this.prisma);
  }

  static obtenerProyectoRepository() {
    return new ProyectoPrismaRepository(this.prisma);
  }

  static obtenerCampoPersonalizadoRepository() {
    return new CampoPersonalizadoPrismaReposity(this.prisma);
  }

  static obtenerBeneficiarioRepository() {
    return new BeneficiarioPrismaRepository(this.prisma);
  }

  static obtenerValorCampoBeneficiarioRepository() {
    return new ValorCampoBeneficiarioPrismaRepository(this.prisma);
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
      this.obtenerEventEmitter()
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

  // Prisma
  static obtenerPrisma() {
    return this.prisma;
  }

  static async desconectar() {
    return this.prisma.$disconnect();
  }
}
