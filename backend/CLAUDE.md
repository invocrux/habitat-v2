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

# Deploy to Google Cloud Run (PowerShell helper)
npm run deploy:cloudrun

# Deploy using Cloud Build config
npm run deploy:cloudbuild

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
  - `importar-proyecto.use-case.ts`

### Application Layer (`src/application/`)
- **DTOs** (`dtos/`): Data transfer objects for request/response validation

### Infrastructure Layer (`src/infrastructure/`)
- **Adapters** (`adapters/`):
  - `controllers/`: HTTP handlers (`usuario.controller.ts`, `proyecto.controller.ts`)
  - `repositories/`: Prisma-based repository implementations
  - `routes/`: Express route definitions (`usuario.routes.ts`, `auth.routes.ts`, `proyecto.routes.ts`)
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
- `Beneficiario`: Project beneficiaries (only contains id, proyecto_id, fase, modificado_by, timestamps - all data is dynamic)
- `CampoPersonalizado`: Custom field definitions per project (column definitions)
- `ValorCampoBeneficiario`: Field values per beneficiary (cell values in the grid)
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
- **Table-based layout** required
- **Inline styles** only
- **External images** only (no SVG/Base64)
- **Variables**: `RESEND_KEY`, `RESEND_FROM`

## Deployment (Firebase/Cloud Run)

Backend deployment target is Google Cloud Run (the practical "Firebase backend server" option for Express APIs).

### Preferred Model
- **Cloud Run pure** for backend-only hosting.
- Keep existing stack unchanged: Node.js/Express backend + Supabase PostgreSQL.
- Use Firebase Hosting proxy only if user explicitly wants same-domain frontend + `/api` routing.

### Local Deploy Assets in Repo
- `Dockerfile`: production multi-stage build for Cloud Run.
- `cloudbuild.yaml`: build/push/deploy pipeline.
- `scripts/deploy-cloud-run.ps1`: one-command setup/deploy helper.
- `.env.cloudrun.example`: production env template.
- `../docs/DEPLOY_BACKEND_CLOUD_RUN.md`: full guide.

### Prerequisites
- `gcloud` authenticated and project selected.
- Billing enabled in GCP project.
- APIs enabled: `run.googleapis.com`, `cloudbuild.googleapis.com`, `artifactregistry.googleapis.com`.

### Runtime Defaults (initial)
- `min-instances=1`
- `max-instances=3..5`
- `concurrency=40`
- `cpu=1`
- `memory=512Mi` (increase to `1Gi` for heavy imports)

### Required Environment Variables
- `NODE_ENV=production`
- `DATABASE_URL`
- `DIRECT_URL`
- `JWT_SECRET`
- `ALLOWED_ORIGINS`

Optional (feature-dependent):
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `RESEND_KEY`, `RESEND_FROM`

### Socket.IO Scaling Note
Cloud Run supports WebSockets. If multiple instances are active, in-memory socket/event state may not propagate across instances. For predictable behavior, start with `max-instances=1` and add a shared adapter (e.g., Redis) before scaling out.

## Password Validation

Passwords must meet these requirements:
- Minimum 8 characters
- At least one uppercase letter
- At least one number
- At least one special character: `.@$!%*?&`

Validation regex: `/^(?=.*[A-Z])(?=.*\d)(?=.*[.@$!%*?&])[A-Za-z\d.@$!%*?&]{8,}$/`

Located in `src/domain/value-objects/contrasena.vo.ts`

## Project Import System

### Architecture
The import system allows creating projects from Excel/CSV files with fully dynamic fields.

**Key Concept**: Beneficiaries have NO fixed fields (no nombre, cedula, etc.). ALL data is stored as dynamic field values in `valor_campo_beneficiario`.

### Data Model
```
Proyecto (1) ──→ (N) CampoPersonalizado (column definitions)
Proyecto (1) ──→ (N) Beneficiario (row identifiers only)
CampoPersonalizado (1) ──→ (N) ValorCampoBeneficiario (cell values)
Beneficiario (1) ──→ (N) ValorCampoBeneficiario (cell values)
```

### Flow
1. User uploads Excel/CSV in frontend
2. User maps columns to field definitions (name, data type, if it defines process, etc.)
3. Frontend sends to `POST /api/proyectos/importar`:
   - `nombre`: Project name
   - `columnMappings`: Array of field definitions
   - `data`: Array of rows (each row is a beneficiary)
4. Backend creates in order:
   - Proyecto
   - CampoPersonalizado (one per column)
   - Beneficiario (one per row)
   - ValorCampoBeneficiario (one per cell)

### Field Types
- `esBasico: true` → Basic field visible in all phases
- `esBasico: false` → Custom field tied to a specific phase
- `defineProceso: true` → Field that defines workflow (INICIO, ETAPA, FIN)

### Endpoint
```
POST /api/proyectos/importar
Headers: Authorization: Bearer <jwt>
Body: {
  nombre: "Proyecto 2024",
  columnMappings: [
    { excelColumn: "CEDULA", fieldName: "cedula", dataType: "TEXTO", esBasico: true, definesProcess: false, processType: null, stageNumber: null }
  ],
  data: [
    { "CEDULA": "123456", "NOMBRE": "Juan" }
  ]
}
Response: { idProyecto: "uuid" }
```

## Beneficiarios Query System

### Architecture
The query system allows fetching beneficiaries with dynamic columns and filters.

**Key Concept**: Columns are determined by `es_basico` (always visible) + `fase` (phase-specific fields). Filters are applied dynamically on any field by `fieldName`.

### Endpoint
```
POST /api/proyectos/beneficiarios
Headers: Authorization: Bearer <jwt>
Body: {
  proyectoId: "uuid",
  fase: "FORMULACION" | "EJECUCION" | "FACTURACION" | "RECHAZADO",
  filtros: {                    // Optional - dynamic filters by fieldName
    cedula: ["12345", "67890"], // OR within field
    nombre: ["Juan"]            // AND between fields
  },
  page: 1,                      // Optional, default 1
  limit: 100                    // Optional, default 100, max 500
}
Response: {
  nombreProyecto: "Proyecto Vivienda 2024",
  headers: [
    { id: "uuid", fieldName: "cedula", dataType: "TEXTO", esBasico: true, orden: 0 },
    { id: "uuid", fieldName: "nombre", dataType: "TEXTO", esBasico: true, orden: 1 }
  ],
  rows: [
    { id: "uuid-beneficiario", valores: { cedula: "12345", nombre: "Juan" } }
  ],
  total: 1500,
  page: 1,
  limit: 100
}
```

### Filter Logic
- Empty `filtros` or `{}` → returns paginated results (limit applies)
- `filtros: { cedula: ["123"] }` → filters AND respects limit
- Multiple values in array → OR condition (cedula = "123" OR cedula = "456")
- Multiple fields → AND condition (cedula IN [...] AND nombre IN [...])

### Use Case Flow
1. Validate DTO (proyectoId, fase, filtros, pagination)
2. Fetch project name
3. Fetch columns: `es_basico = true` + `fase = requested_fase`
4. Convert `filtros` from `fieldName` to `campoId`
5. Query beneficiaries with filters (uses Prisma relations)
6. Map values to `{ fieldName: value }` format

## Cell Update System (Manual Save)

### Architecture
- **Use Case**: `ActualizarCeldasUseCase` (`src/domain/use-cases/actualizar-celdas.use-case.ts`)
- **DTO**: `ActualizarCeldasDTO` (`src/application/dtos/actualizar-celdas.dto.ts`)
- **Controller method**: `ProyectoController.actualizarCeldas()`
- **Repository method**: `actualizarCeldasBatch()` for optimized batch updates

### Overview
Handles manual save from the table component. The frontend sends ONLY modified cells (not all rows), and the backend updates them in a single transaction.

### Endpoint
```
PATCH /api/proyectos/beneficiarios/celdas
Headers: Authorization: Bearer <jwt>
Body: {
  proyectoId: "uuid",
  celdas: [
    {
      beneficiarioId: "uuid",
      cambios: {
        "Nombre": "Juan Pérez",
        "Estado": "APROBADO"
      }
    }
  ]
}
Response: {
  updated: 2,
  errors: []
}
```

### Batch Update Implementation

The `actualizarCeldasBatch()` method in the repository is optimized for performance:

1. **Single query** to find all existing records
2. **Separate into updates vs creates**
3. **Execute in transaction**:
   - Updates use individual queries within transaction (Prisma limitation)
   - Creates use `createMany` for single INSERT

```typescript
async actualizarCeldasBatch(
  celdas: Array<{ beneficiarioId: string; campoId: string; valor: string }>,
  modificadoBy: string,
): Promise<number>
```

### Performance

| Scenario | Before (individual) | After (batch) |
|----------|---------------------|---------------|
| 100 cells | ~200 queries | ~3 queries |
| Time | 30+ seconds | < 2 seconds |

### History Tracking

Each beneficiary with changes gets a `historial_beneficiario` record with:
- `tipo_evento: 'EDICION'`
- `descripcion`: List of modified fields
- `datos_nuevos`: Object with new values

---

## Bulk Edit System (Editar en Pila)

### Architecture
- **Use Case**: `EditarPilaUseCase` (`src/domain/use-cases/editar-pila.use-case.ts`)
- **DTO**: `EditarPilaDTO` (`src/application/dtos/editar-pila.dto.ts`)
- **Controller method**: `ProyectoController.editarPila()`

### Frontend Integration
The frontend has an "Editar en pila" modal (`EditarPilaComponent`) that allows bulk editing beneficiaries. The modal collects:
- `cedulas`: Array of beneficiary IDs (cédulas)
- `fieldName`: The column/field to modify
- `newValue`: The new value to set

### Endpoint
```
PUT /api/proyectos/editar-pila
Headers: Authorization: Bearer <jwt>
Body: {
  proyectoId: "uuid",
  cedulas: ["123456", "789012"],
  fieldName: "estado",
  newValue: "APROBADO"
}
Response: {
  modified: 2,
  notFound: ["999999"]  // Cédulas that didn't exist
}
```

### Implementation Notes
- Lookup beneficiaries by cédula field value (not by beneficiario.id)
- Update `valor_campo_beneficiario` for the specified field
- Track `modificado_by` and `updated_at`
- Return count of modified + list of not found

---

## Add Field System

### Architecture
- **Use Case**: `AgregarCampoUseCase` (`src/domain/use-cases/agregar-campo.use-case.ts`)
- **DTO**: `AgregarCampoDTO` (`src/application/dtos/agregar-campo.dto.ts`)
- **Controller method**: `ProyectoController.agregarCampo()`

### Overview
Allows adding new custom fields to an existing project. When a field is added:
1. Creates `CampoPersonalizado` record with field definition
2. Creates empty `ValorCampoBeneficiario` for ALL existing beneficiaries in the project

### Endpoint
```
POST /api/proyectos/:id/campos
Headers: Authorization: Bearer <jwt>
Body: {
  fieldName: "nuevo_campo",
  dataType: "TEXTO" | "NUMERO" | "FECHA" | "BOOLEAN",
  definesProceso: false,
  processType: null,        // Required if definesProceso is true
  stageNumber: null         // Required if processType is "ETAPA"
}
Response: {
  id: "uuid",
  fieldName: "nuevo_campo",
  dataType: "TEXTO",
  ...
}
```

### Business Rules
- Field is created with `es_basico: false` (not a basic field)
- Field order is set to max(existing orders) + 1
- Empty values are created for ALL beneficiaries in the project
- `creado_by` tracks which user created the field

---

## Change Phase System (Cambiar Fase)

### Architecture
- **Use Case**: `CambiarFaseUseCase` (`src/domain/use-cases/cambiar-fase.use-case.ts`)
- **DTO**: `CambiarFaseDTO` (`src/application/dtos/cambiar-fase.dto.ts`)
- **Controller method**: `ProyectoController.cambiarFase()`

### Overview
Moves one or more beneficiaries from their current phase to a new phase. Records the change in `historial_beneficiario`.

### Endpoint
```
POST /api/proyectos/beneficiarios/cambiar-fase
Headers: Authorization: Bearer <jwt>
Body: {
  proyectoId: "uuid",
  cedulas: ["123456", "789012"],
  faseDestino: "EJECUCION" | "FORMULACION" | "FACTURACION" | "RECHAZADO"
}
Response: {
  moved: 2,
  faseDestino: "EJECUCION",
  notFound: []
}
```

### Implementation Notes
- Lookup beneficiaries by cédula field value (field with `es_identificador: true`)
- Updates `beneficiario.fase` to the new phase
- Creates `historial_beneficiario` record with `tipo_evento: 'CAMBIO_FASE'`
- Returns count of moved + list of not found cédulas

### Database
- `historial_beneficiario.tipo_evento` uses enum `tipo_evento_historial` with values: `CREACION`, `EDICION`, `CAMBIO_FASE`, `ELIMINACION`

---

## Beneficiary History System (Historial)

### Architecture
- **Use Case**: `ObtenerHistorialUseCase` (`src/domain/use-cases/obtener-historial.use-case.ts`)
- **Controller method**: `ProyectoController.getHistorial()`

### Overview
Retrieves the change history for a specific beneficiary, including creations, edits, and phase changes.

### Endpoint
```
GET /api/proyectos/beneficiarios/:beneficiarioId/historial
Headers: Authorization: Bearer <jwt>
Response: [
  {
    id: "uuid",
    tipoEvento: "CAMBIO_FASE",
    descripcion: "Cambio de fase: FORMULACION → EJECUCION",
    usuario: "Juan Pérez",
    fecha: "2024-01-15T10:30:00Z"
  }
]
```

---

## Identifier Field (Campo Identificador)

### Overview
Each project has one field marked as `es_identificador: true`. This field (typically "cédula") is used to identify beneficiaries in bulk operations.

### Database Schema
```prisma
model CampoPersonalizado {
  es_identificador Boolean @default(false)
  // ... other fields
}
```

### API Response
The `esIdentificador` field is included in the headers response from `/api/proyectos/beneficiarios`:
```json
{
  "headers": [
    { "fieldName": "cedula", "esIdentificador": true, ... },
    { "fieldName": "nombre", "esIdentificador": false, ... }
  ]
}
```

### Usage
Frontend uses `esIdentificador` to:
1. Find the correct field for cédula values
2. Send cédulas to bulk operations (cambiar-fase, editar-pila)

---

## ESModules Import Convention

**IMPORTANT**: All local imports MUST include the `.js` extension:

```typescript
// Correct
import { Proyecto } from "../entities/proyecto.entity.js";

// Incorrect - will fail at runtime
import { Proyecto } from "../entities/proyecto.entity";
```

This is required because the project uses ESModules (`"type": "module"` in package.json).
