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
  - `ports/services/`: Service interfaces (JWT, password encryption)
- **Use Cases** (`use-cases/`): Business logic orchestration
  - `crear-usuario.use-case.ts`
  - `autenticar-usuario.use-case.ts`
  - `cambiar-contrasena.use-case.ts`
  - `obtener-usuario.use-case.ts`

### Application Layer (`src/application/`)
- **DTOs** (`dtos/`): Data transfer objects for request/response validation

### Infrastructure Layer (`src/infrastructure/`)
- **Adapters** (`adapters/`):
  - `controllers/`: HTTP handlers
  - `repositories/`: Prisma-based repository implementations
  - `routes/`: Express route definitions
  - `services/`: Service implementations (bcrypt, JWT)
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
- Routes configured in `src/infrastructure/adapters/routes/usuario.routes.ts`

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
```

## Key Dependencies

- **express** (5.2.1): Web framework
- **@prisma/client** (6.19.2): ORM
- **jsonwebtoken** (9.0.3): JWT handling
- **bcrypt** (6.0.0): Password encryption
- **swagger-jsdoc**, **swagger-ui-express**: API documentation
- **typescript** (5.9.3): Language
