# Esquema de Base de Datos - Habitat V2

## Descripción General

La base de datos consta de 8 tablas principales que gestiona usuarios, roles, permisos, proyectos y beneficiarios de un sistema de mejora de vivienda.

---

## Tablas Principales

### 1. USUARIO

**Descripción:** Usuarios del sistema con diferentes roles y permisos.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Identificador único del usuario |
| email | VARCHAR(255) | UNIQUE, NOT NULL | Correo electrónico del usuario |
| password | VARCHAR(255) | NOT NULL | Contraseña hasheada |
| nombre | VARCHAR(100) | NOT NULL | Nombre del usuario |
| apellido | VARCHAR(100) | NOT NULL | Apellido del usuario |
| rol_id | UUID | NOT NULL, FOREIGN KEY → rol(id) | Rol asignado al usuario |
| estado | ENUM('ACTIVO', 'INACTIVO') | NOT NULL, DEFAULT 'ACTIVO' | Estado de la cuenta |
| photo_url | VARCHAR(500) | NULLABLE | URL de foto de perfil |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha de creación |
| fecha_actualizacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha última actualización |

**Constraints:**
- Email debe ser único
- La contraseña debe estar hasheada (nunca en texto plano)
- El rol_id debe existir en la tabla rol
- ON DELETE RESTRICT en rol - no se puede eliminar un rol si hay usuarios con ese rol

---

### 2. ROL

**Descripción:** Roles disponibles en el sistema (ADMIN, SUPERVISOR, USUARIO).

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Identificador único del rol |
| nombre | VARCHAR(100) | UNIQUE, NOT NULL | Nombre del rol |
| descripcion | VARCHAR(255) | NULLABLE | Descripción del rol |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha de creación |

**Datos iniciales:**
- ADMIN - Administrador del sistema con acceso completo
- SUPERVISOR - Supervisor de proyectos
- USUARIO - Usuario estándar del sistema

---

### 3. MODULO

**Descripción:** Módulos o fases del proyecto (FORMULACION, EJECUCION, FACTURACION, RECHAZADO).

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Identificador único |
| nombre | VARCHAR(100) | UNIQUE, NOT NULL | Nombre del módulo |
| descripcion | VARCHAR(255) | NULLABLE | Descripción del módulo |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha de creación |

**Datos iniciales:**
- FORMULACION - Fase de formulación del proyecto
- EJECUCION - Fase de ejecución del proyecto
- FACTURACION - Fase de facturación del proyecto
- RECHAZADO - Proyecto rechazado

---

### 4. PROCESO

**Descripción:** Procesos o entidades que se pueden gestionar (BENEFICIARIOS, TABLAS, PROYECTO, USUARIO).

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Identificador único |
| nombre | VARCHAR(100) | UNIQUE, NOT NULL | Nombre del proceso |
| descripcion | VARCHAR(255) | NULLABLE | Descripción del proceso |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha de creación |

**Datos iniciales:**
- BENEFICIARIOS - Gestión de beneficiarios
- TABLAS - Gestión de tablas y datos
- PROYECTO - Gestión de proyectos
- USUARIO - Gestión de usuarios

---

### 5. PERMISO

**Descripción:** Permisos disponibles en el sistema (CREAR, EDITAR, ELIMINAR, ACCEDER).

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Identificador único |
| nombre | VARCHAR(100) | UNIQUE, NOT NULL | Nombre del permiso |
| descripcion | VARCHAR(255) | NULLABLE | Descripción del permiso |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha de creación |

**Datos iniciales:**
- CREAR - Permiso para crear registros
- EDITAR - Permiso para editar registros
- ELIMINAR - Permiso para eliminar registros
- ACCEDER - Permiso para acceder/ver registros

---

### 6. ROL_MODULO_PROCESO_PERMISO (Tabla Intermedia)

**Descripción:** Relaciona roles con módulos, procesos y permisos para definir qué puede hacer cada rol.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Identificador único |
| rol_id | UUID | NOT NULL, FOREIGN KEY → rol(id) | Referencia al rol |
| modulo_id | UUID | NOT NULL, FOREIGN KEY → modulo(id) | Referencia al módulo |
| proceso_id | UUID | NOT NULL, FOREIGN KEY → proceso(id) | Referencia al proceso |
| permiso_id | UUID | NOT NULL, FOREIGN KEY → permiso(id) | Referencia al permiso |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha de creación |

**Constraints:**
- UNIQUE (rol_id, modulo_id, proceso_id, permiso_id) - evita duplicados
- ON DELETE CASCADE en todas las FK - si se borra un rol/módulo/proceso/permiso, se eliminan sus referencias

**Datos iniciales:**
- ADMIN: Todos los módulos × procesos × permisos (64 combinaciones)
- SUPERVISOR: Todos los módulos × procesos con permisos ACCEDER y EDITAR (32 combinaciones)
- USUARIO: Todos los módulos × procesos solo con permiso ACCEDER (16 combinaciones)

---

### 7. PROYECTO

**Descripción:** Proyectos de mejora de vivienda.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Identificador único |
| nombre | VARCHAR(255) | NOT NULL | Nombre del proyecto |
| estado | ENUM('PLANEACION', 'EN_EJECUCION', 'COMPLETADO', 'CANCELADO') | NOT NULL, DEFAULT 'PLANEACION' | Estado actual |
| fase | ENUM('FORMULACION', 'EJECUCION', 'FACTURACION', 'RECHAZADO') | NOT NULL | Fase actual |
| total_beneficiarios | INT | NOT NULL, DEFAULT 0 | Cantidad de beneficiarios |
| creado_by | UUID | NOT NULL, FOREIGN KEY → usuario(id) | Usuario que creó el proyecto |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha de creación |
| fecha_actualizacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha última actualización |

**Constraints:**
- ON DELETE RESTRICT en creado_by - no se puede eliminar un usuario que creó un proyecto

---

### 8. BENEFICIARIO

**Descripción:** Beneficiarios individuales dentro de proyectos.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| id | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Identificador único |
| proyecto_id | UUID | NOT NULL, FOREIGN KEY → proyecto(id) | Proyecto al que pertenece |
| nombre | VARCHAR(100) | NOT NULL | Nombre del beneficiario |
| apellido | VARCHAR(100) | NOT NULL | Apellido del beneficiario |
| cedula | VARCHAR(20) | UNIQUE, NOT NULL | Documento de identidad |
| direccion | VARCHAR(255) | NOT NULL | Dirección del beneficiario |
| telefono | VARCHAR(20) | NULLABLE | Teléfono de contacto |
| email | VARCHAR(255) | NULLABLE | Correo electrónico |
| estado | ENUM('FORMULACION', 'EJECUCION', 'FACTURACION', 'RECHAZADO') | NOT NULL, DEFAULT 'FORMULACION' | Estado en el proyecto |
| modificado_by | UUID | NOT NULL, FOREIGN KEY → usuario(id) | Última persona que lo modificó |
| fecha_creacion | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha de creación |
| fecha_update | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Fecha última actualización |

**Constraints:**
- ON DELETE CASCADE en proyecto_id - si se borra un proyecto, se borran sus beneficiarios
- ON DELETE RESTRICT en modificado_by - no se puede eliminar un usuario si modificó beneficiarios

---

## Relaciones (Diagrama ER)

```
┌─────────────────────────────────────────────────────────┐
│                      usuario                             │
│  (id, email, password, nombre, apellido, rol_id...)    │
└────────────────┬────────────────────────────┬────────────┘
                 │                            │
                 │ FOREIGN KEY                │ FOREIGN KEY
                 │ (rol_id)                   │ (creado_by)
                 │                            │
┌────────────────▼─────────┐      ┌───────────▼──────────────┐
│         rol              │      │       proyecto           │
│ (id, nombre, desc...)    │      │ (id, nombre, estado...) │
└──────────────────────────┘      └───────────┬──────────────┘
         │                                     │
         │ FOREIGN KEY                         │ FOREIGN KEY
         │ (rol_id)                            │ (proyecto_id)
         │                                     │
┌────────▼──────────────────────────────────┐ │
│  rol_modulo_proceso_permiso               │ │
│  (rol_id, modulo_id, proceso_id, perm...) │ │
└───────────────────────────────────────────┘ │
         │                                     │
         ├─ FOREIGN KEY (modulo_id) ──────┐   │
         │                                 │   │
         ├─ FOREIGN KEY (proceso_id) ──┐  │   │
         │                              │  │   │
         └─ FOREIGN KEY (permiso_id) ─┐│  │   │
                                      ││  │   │
┌──────────────┐  ┌──────────────┐   ││  │   │
│   modulo     │  │   proceso    │   ││  │   │
│ (id, nombre) │  │ (id, nombre) │   ││  │   │
└──────────────┘  └──────────────┘   ││  │   │
                                      ││  │   │
                  ┌──────────────┐   ││  │   │
                  │   permiso    │   ││  │   │
                  │ (id, nombre) │   ││  │   │
                  └──────────────┘   ││  │   │
                                     ││  │   │
                ┌────────────────────▼▼──▼───▼──────────┐
                │        beneficiario                   │
                │ (id, proyecto_id, nombre, cedula...) │
                └──────────────────────────────────────┘
                     │
                     │ FOREIGN KEY
                     │ (modificado_by)
                     │
                ┌────▼─────────┐
                │    usuario    │
                └───────────────┘
```

---

## Índices para Optimización

Índices creados para acelerar consultas frecuentes:

```sql
idx_usuario_email                    -- Búsquedas por email
idx_usuario_rol_id                   -- Búsquedas por rol
idx_beneficiario_proyecto_id         -- Búsquedas de beneficiarios por proyecto
idx_beneficiario_cedula              -- Búsquedas por cédula
idx_beneficiario_modificado_by       -- Búsquedas por quién modificó
idx_proyecto_creado_by               -- Búsquedas de proyectos por creador
idx_rol_modulo_proceso_permiso_rol_id -- Búsquedas de permisos por rol
```

---

## Enumeradores (ENUMs)

Los siguientes tipos de datos personalizados están definidos:

### rol_usuario
- ADMIN
- SUPERVISOR
- USUARIO

### estado_usuario
- ACTIVO
- INACTIVO

### estado_proyecto
- PLANEACION
- EN_EJECUCION
- COMPLETADO
- CANCELADO

### fase_proyecto
- FORMULACION
- EJECUCION
- FACTURACION
- RECHAZADO

### estado_beneficiario
- FORMULACION
- EJECUCION
- FACTURACION
- RECHAZADO

---

## Notas Importantes

- Todos los campos de fecha/hora usan UTC
- Las contraseñas deben ser hasheadas con bcrypt antes de almacenarse
- Los UUIDs se generan automáticamente
- Las Foreign Keys se aplican a nivel de base de datos
- Los datos sensibles (contraseñas) nunca deben ser expuestos en APIs

---

## Próximos Pasos

1. Implementar Prisma ORM para interactuar con esta base de datos
2. Crear endpoints de API para CRUD operations
3. Implementar autenticación y autorización basada en permisos
4. Desarrollar lógica de negocio en el backend

---

**Versión del Documento:** 1.0  
**Última Actualización:** 2026-02-01  
**Equipo:** Habitat V2
