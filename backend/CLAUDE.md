# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Habitat v2 Backend is a Node.js/TypeScript API built with Express and Prisma, implementing Hexagonal Architecture (Domain Driven Design) for the Habitat project. The API manages users, roles, permissions, projects, and beneficiaries with JWT-based authentication.

## Common Commands

```bash
# Development: compile TypeScript and run
npm run dev

# Build: compile TypeScript only
npm run build

# Production: run compiled code
npm start

# Database migrations
npx prisma migrate dev          # Create and apply migrations
npx prisma db push            # Sync schema to database
npx prisma studio            # Open Prisma Studio GUI

# Code generation
npx prisma generate          # Generate Prisma client
```

## Architecture

The codebase follows **Hexagonal Architecture** with clear separation of concerns:

### Domain Layer (`src/domain/`)
- **Entities** (`entities/`): Core business objects (e.g., `Usuario`)
- **Value Objects** (`value-objects/`): Immutable domain values (email, nombre, apellido, contraseña)
- **Ports** (`ports/`): Interfaces defining contracts
  - `ports/repositories/`: Repository interfaces
  - `ports/services/`: Service interfaces (JWT, password encryption, email)
- **Use Cases** (`use-cases/`): Business logic orchestration
  - `crear-usuario.use-case.ts`
  - `autenticar-usuario.use-case.ts`
  - `cambiar-contrasena.use-case.ts`
  - `obtener-usuario.use-case.ts`
  - `google-auth.use-case.ts`

### Application Layer (`src/application/`)
- **DTOs** (`dtos/`): Data transfer objects for request/response validation

### Infrastructure Layer (`src/infrastructure/`)
- **Adapters** (`adapters/`):
  - `controllers/`: HTTP handlers
  - `repositories/`: Prisma-based repository implementations
  - `routes/`: Express route definitions (`usuario.routes.ts`, `auth.routes.ts`)
  - `services/`: Service implementations (bcrypt, JWT, Resend email)
- **Templates** (`templates/`):
  - `emails/`: HTML email templates (`bienvenida.template.ts`)
- **Config** (`config/`):
  - `dependency-injection.ts`: DI container managing all instantiation
  - `swagger.config.ts`: Swagger/OpenAPI documentation setup
- **Middleware** (`middleware/`):
  - `autenticacion.middleware.ts`: JWT validation
  - `error-handler.middleware.ts`: Centralized error handling

### Shared Layer (`src/shared/`)
- **Exceptions** (`exceptions/`): Custom error classes
- **Enums** (`enums/`): Domain enums

## Database

**Provider**: PostgreSQL via Prisma ORM

**Key Models**:
- `Usuario`: Users with roles and authentication
- `Rol`: Role-based access control
- `Proyecto`: Projects created by users
- `Beneficiario`: Project beneficiaries
- `RolModuloProcesoPermiso`: Permission mapping (role/module/process/permission)

Prisma schema located at `prisma/schema.prisma`. Migrations stored in `prisma/migrations/`.

## Dependency Injection

All instances are created through `DependencyInjectionContainer` in `src/infrastructure/config/dependency-injection.ts`. This static class manages:
- Prisma client lifecycle
- Repository instantiation
- Service instantiation (password hashing, JWT)
- Use case composition
- Controller instantiation
- Middleware instantiation
- Route setup

**Pattern**: Constructor injection with ports (interfaces) for dependency abstraction.

## Authentication & Authorization

- **Authentication**: JWT tokens generated on login via `JsonwebtokenJwtService`
- **Password Hashing**: bcrypt via `BcryptContrasenaEncriptacionService`
- **Middleware**: `AutenticacionMiddleware` validates JWT on protected routes
- **Auth Routes**: `src/infrastructure/adapters/routes/auth.routes.ts` (login, register, google)
- **User Routes**: `src/infrastructure/adapters/routes/usuario.routes.ts` (protected CRUD)

## Google OAuth2 Integration

### Architecture
- **Port**: `IGoogleAuthService` (`src/domain/ports/services/google-auth.service.port.ts`)
- **Adapter**: `GoogleAuthService` (`src/infrastructure/adapters/services/google-auth.service.ts`)
- **Use Case**: `AutenticarGoogleUseCase` (`src/domain/use-cases/google-auth.use-case.ts`)

### Flow
1. Frontend sends authorization `code` to `POST /api/auth/google`
2. `GoogleAuthService.verificarCode()` exchanges code for tokens with Google
3. Extracts user info (googleId, email, nombre, apellido, photoUrl)
4. `AutenticarGoogleUseCase` handles user creation/linking:
   - If email exists → links `google_id` to existing user
   - If email doesn't exist → creates new user with `password: null`
5. Returns JWT token and user data

### Database Schema
```prisma
model Usuario {
  // ... existing fields
  password    String?   // Nullable for Google-only users
  google_id   String?   @unique
}
```

### Account Linking Strategy
- Users can have both password AND google_id (can login with either method)
- Users registered via Google have `password: null` (Google-only login)
- When Google user's email matches existing account → `google_id` is linked

### Endpoint
```
POST /api/auth/google
Body: { code: "authorization_code_from_google" }
Response: { token: "jwt", usuario: { id, email, nombre, apellido, rolId } }
```

## Email Service

Transactional emails via **Resend** following hexagonal architecture.

### Architecture
- **Port**: `ISendEmailService` (`src/domain/ports/services/email.service.port.ts`)
- **Adapter**: `ResendEmailService` (`src/infrastructure/adapters/services/resend-email.service.ts`)
- **Templates**: `src/infrastructure/templates/emails/`

### Available Templates
| Template | Function | Used When |
|----------|----------|-----------|
| `bienvenida.template.ts` | `generarEmailBienvenida(nombre)` | User registration |

### Usage Pattern
Email is sent from the **controller** (infrastructure layer), not use cases:

```typescript
// In UsuarioController.crear()
const usuario = await this.crearUsuarioUseCase.ejecutar(dto);
await this.emailService.enviarEmail({
  destinatario: dto.email,
  asunto: 'Bienvenido a HABITAT',
  html: generarEmailBienvenida(dto.nombre)
});
```

### Email Template Guidelines
- Use **tables** for layout (email client compatibility)
- Use **inline styles** (no external CSS)
- Images must be **hosted externally** (PNG/JPG, no SVG)
- Host images on S3: `https://habitat-completo-image.s3.us-east-2.amazonaws.com/`

### Environment Variables
```
RESEND_KEY=re_xxxxxxxx
RESEND_FROM=Habitat <onboarding@resend.dev>
```

**Note**: For production, verify your domain at resend.com/domains.

## API Documentation

Swagger documentation available at `/api-docs` powered by `swagger-jsdoc` and `swagger-ui-express`.

## Entry Points

- `src/index.ts`: Application bootstrap (loads env, starts server)
- `src/app.ts`: Express app configuration (middleware, routes, error handling)
- Server runs on port from `PORT` env variable (default 3000)

## Environment Variables

Create `.env` file with:
```
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/habitat_db
JWT_SECRET=your-secret-key
RESEND_KEY=re_xxxxxxxx
RESEND_FROM=Habitat <onboarding@resend.dev>
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxx
```

## Key Dependencies

- **express** (5.2.1): Web framework
- **@prisma/client** (6.19.2): ORM
- **jsonwebtoken** (9.0.3): JWT handling
- **bcrypt** (6.0.0): Password encryption
- **resend**: Transactional email service
- **google-auth-library**: Google OAuth2 verification
- **swagger-jsdoc**, **swagger-ui-express**: API documentation
- **typescript** (5.9.3): Language

## Password Validation

Passwords must meet these requirements:
- Minimum 8 characters
- At least one uppercase letter
- At least one number
- At least one special character: `.@$!%*?&`

Validation regex: `/^(?=.*[A-Z])(?=.*\d)(?=.*[.@$!%*?&])[A-Za-z\d.@$!%*?&]{8,}$/`

Located in `src/domain/value-objects/contrasena.vo.ts`
