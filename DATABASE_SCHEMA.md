# Database Schema - Habitat V2

## Overview

The database consists of 3 main tables with relationships to manage housing improvement projects and their beneficiaries.

---

## Table: usuario

**Description:** System users with different roles and permissions

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique user identifier |
| email | VARCHAR(255) | UNIQUE, NOT NULL | User email address |
| password | VARCHAR(255) | NOT NULL | Hashed password |
| nombre | VARCHAR(100) | NOT NULL | First name |
| apellido | VARCHAR(100) | NOT NULL | Last name |
| rol | ENUM('admin', 'supervisor', 'user') | NOT NULL, DEFAULT 'user' | User role |
| estado | ENUM('activo', 'inactivo') | NOT NULL, DEFAULT 'activo' | Account status |
| permisos | JSONB | DEFAULT '{}' | Additional permissions as JSON |
| photo_url | VARCHAR(500) | NULLABLE | Profile photo URL |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Creation date |
| fecha_actualizacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Last update date |

### Constraints
- Email must be unique
- Password must be hashed (never stored in plain text)
- Role determines access level in the system

---

## Table: proyecto

**Description:** Housing improvement projects with beneficiaries

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique project identifier |
| nombre | VARCHAR(255) | NOT NULL | Project name |
| estado | ENUM('planeacion', 'en_ejecucion', 'completado', 'cancelado') | NOT NULL, DEFAULT 'planeacion' | Project status |
| fase | VARCHAR(100) | NOT NULL | Current phase/stage |
| total_beneficiarios | INTEGER | NOT NULL, DEFAULT 0 | Total number of beneficiaries |
| creado_by | UUID | NOT NULL, FOREIGN KEY → usuario(id) | User who created the project |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Creation date |
| fecha_actualizacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Last update date |

### Constraints
- `creado_by` must reference an existing user
- Project name must be unique per creation context
- Total beneficiaries must be >= 0

---

## Table: beneficiario

**Description:** Individual beneficiaries within projects

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique beneficiary identifier |
| proyecto_id | UUID | NOT NULL, FOREIGN KEY → proyecto(id) | Associated project |
| nombre | VARCHAR(100) | NOT NULL | Beneficiary first name |
| apellido | VARCHAR(100) | NOT NULL | Beneficiary last name |
| cedula | VARCHAR(20) | UNIQUE, NOT NULL | National ID number |
| direccion | VARCHAR(255) | NOT NULL | Physical address |
| telefono | VARCHAR(20) | NULLABLE | Phone number |
| email | VARCHAR(255) | NULLABLE | Email address |
| fase | VARCHAR(100) | NOT NULL | Current phase in project |
| modificado_by | UUID | NOT NULL, FOREIGN KEY → usuario(id) | User who last modified record |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Creation date |
| fecha_update | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Last update date |

### Constraints
- `proyecto_id` must reference an existing project
- `modificado_by` must reference an existing user
- Cedula (ID) must be unique across all beneficiaries
- Phone and email are optional but if provided, must be valid format

---

## Relationships (ER Diagram)

```
usuario (1) ──────────────→ (many) proyecto
  ↑                                    ↓
  │                              (1) beneficiario (many)
  └─────────────────────────────────────┘
       (usuario.id ← modificado_by)
       (usuario.id ← creado_by)
```

---

## Indexes (for performance)

Recommended indexes:

```sql
-- Fast lookups by email
CREATE INDEX idx_usuario_email ON usuario(email);

-- Fast lookups by project
CREATE INDEX idx_beneficiario_proyecto_id ON beneficiario(proyecto_id);

-- Fast lookups by cedula
CREATE INDEX idx_beneficiario_cedula ON beneficiario(cedula);

-- Fast lookups by user (who created/modified)
CREATE INDEX idx_proyecto_creado_by ON proyecto(creado_by);
CREATE INDEX idx_beneficiario_modificado_by ON beneficiario(modificado_by);
```

---

## Notes

- All timestamps use UTC timezone
- Use Prisma ORM to interact with this schema
- Foreign keys will be enforced at database level
- Passwords should be hashed with bcrypt before storage
