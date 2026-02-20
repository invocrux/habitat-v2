import { PrismaClient } from "@prisma/client";
import { UsuarioPrismaRepository } from "../adapters/repositories/usuario.prisma.repository.js";
import { BcryptContrasenaEncriptacionService } from "../adapters/services/bcrypt-contrasena-encriptacion.service.js";
import { JsonwebtokenJwtService } from "../adapters/services/jsonwebtoken-jwt.service.js";
import { CrearUsuarioUseCase } from "../../domain/use-cases/crear-usuario.use-case.js";
import { AutenticarUsuarioUseCase } from "../../domain/use-cases/autenticar-usuario.use-case.js";
import { CambiarContrasenaUseCase } from "../../domain/use-cases/cambiar-contrasena.use-case.js";
import { ObtenerUsuarioUseCase } from "../../domain/use-cases/obtener-usuario.use-case.js";
import { UsuarioController } from "../adapters/controllers/usuario.controller.js";
import { AutenticacionMiddleware } from "../middleware/autenticacion.middleware.js";
import { ErrorHandlerMiddleware } from "../middleware/error-handler.middleware.js";
import { UsuarioRoutes } from "../adapters/routes/usuario.routes.js";
import { AuthRoutes } from "../adapters/routes/auth.routes.js";
import { ResendEmailService } from "../adapters/services/resend-email.service.js";

export class DependencyInjectionContainer{
    private static prisma: PrismaClient = new PrismaClient();

    // Repositories
    static obtenerUsuarioRepository(){
        return new UsuarioPrismaRepository(this.prisma);
    }

    // Services
    static obtenerContrasenaService(){
        return new BcryptContrasenaEncriptacionService();
    }

    static obtenerJwtService(){
        return new JsonwebtokenJwtService();
    }

    static obtenerEnvioCorreoService(){
        return new ResendEmailService();
    }
    

    // Use Cases
    static obtenerCrearUsuarioUseCase(){
        return new CrearUsuarioUseCase(
            this.obtenerUsuarioRepository(),
            this.obtenerContrasenaService()
        )
    }

    static obtenerAutenticarUsuarioUseCase(){
        return new AutenticarUsuarioUseCase(
            this.obtenerUsuarioRepository(),
            this.obtenerContrasenaService(),
            this.obtenerJwtService()
        )
    }

    static obtenerObtenerUsuarioUseCase(){
        return new ObtenerUsuarioUseCase(
            this.obtenerUsuarioRepository()
        )
    }

    static obtenerCambiarContrasenaUseCase(){
        return new CambiarContrasenaUseCase(
            this.obtenerUsuarioRepository(),
            this.obtenerContrasenaService()
        )
    }

    // Controllers
    static obtenerUsuarioController(){
        return new UsuarioController(
            this.obtenerCrearUsuarioUseCase(),
            this.obtenerAutenticarUsuarioUseCase(),
            this.obtenerObtenerUsuarioUseCase(),
            this.obtenerCambiarContrasenaUseCase(),
            this.obtenerEnvioCorreoService()
        )
    }

    // Middleware
    static obtenerAutenticacionMiddleware(){
        return new AutenticacionMiddleware(this.obtenerJwtService());
    }

    static obtenerErrorHandlerMiddleware(){
        return new ErrorHandlerMiddleware()
    }

    // Routes
    static obtenerUsuarioRoutes(){
        return new UsuarioRoutes(
            this.obtenerUsuarioController(),
            this.obtenerAutenticacionMiddleware()
        )
    }

    static obtenerAuthRoutes(){
        return new AuthRoutes(this.obtenerUsuarioController())
    }

    // Prisma
    static obtenerPrisma(){
        return this.prisma;
    }

    static async desconectar(){
        return this.prisma.$disconnect()
    }
}