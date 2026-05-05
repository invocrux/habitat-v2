# Historial de Cambios por Beneficiario

## Goal
Crear un nuevo módulo de **Historial de Cambios** accesible desde el sidebar para consultar la auditoría completa de beneficiarios del **proyecto seleccionado**, cubriendo eventos directos como importación, edición de campos, cambio de fase y eliminación.

## Approved Constraints
- El módulo vive en una **ruta nueva del sidebar**, no en un modal.
- Solo muestra información del **proyecto seleccionado**.
- La pantalla entra **vacía** y obliga a seleccionar un beneficiario desde la lista izquierda.
- La lista izquierda muestra **todos** los beneficiarios del proyecto, incluyendo eliminados.
- Si el beneficiario no tiene historial, se muestra un **empty state** en el panel derecho.
- Si no hay proyecto seleccionado, la vista queda **bloqueada** con mensaje para seleccionar uno primero.
- Granularidad de auditoría:
  - cambios manuales: **un evento por campo**
  - importaciones/procesos masivos: **evento agrupado**
- Alcance de auditoría: **solo eventos directos del beneficiario**.
- El botón **Descargar reporte** queda fuera de v1.
- La auditoría completa empieza **desde esta implementación hacia adelante**; no se reconstruye el pasado incompleto.

## Design Reference
- Mock principal provisto por el usuario con layout split-screen de auditoría.
- Asset fuente adicional: `C:\Users\RobertoDeLaCruz\OneDrive - Krom Consulting\Imágenes\stitch_habitat_split_screen_login.zip`

## Chosen Approach
Se implementará la **Opción B**: un módulo nuevo de auditoría reutilizando la base existente de historial solo donde sirva, pero evolucionando modelo, endpoints y UI para soportar trazabilidad real.

## Screen Structure

### Left panel — Beneficiarios del proyecto
- Buscador por nombre o identificador.
- Lista scrolleable con todos los beneficiarios del proyecto.
- Cada item muestra:
  - nombre visible
  - identificador
  - avatar/iniciales
  - estado visual si fue eliminado
- La selección activa queda marcada visualmente.

### Right panel — Historial de cambios
- Header con título `Historial de Cambios` y subtítulo de auditoría.
- Timeline vertical descendente, del evento más reciente al más antiguo.
- CTA al final: `Cargar registros anteriores`.
- Estados vacíos:
  - sin proyecto seleccionado
  - sin beneficiario seleccionado
  - beneficiario sin historial

## UX States

### 1. No selected project
La pantalla se bloquea y muestra un mensaje claro indicando que primero debe seleccionarse un proyecto.

### 2. Initial state with selected project
La lista izquierda carga, pero el panel derecho muestra un estado vacío invitando a elegir un beneficiario.

### 3. Beneficiary without history
Al seleccionar un beneficiario sin eventos, el panel derecho muestra un empty state específico: el beneficiario no tiene historial disponible.

### 4. Deleted beneficiary
Los beneficiarios eliminados siguen apareciendo en la lista izquierda con marca visual de eliminado y mantienen su timeline disponible.

## Audit Model Requirements
El historial deja de ser texto libre y pasa a modelarse como **eventos auditables estructurados**.

Cada evento debe poder expresar:
- sujeto auditado
- actor
- tipo de evento
- origen
- fecha/hora
- resumen
- cambios (`before` / `after`)
- contexto adicional
- agrupación opcional para procesos masivos

## Data Model Evolution

### Problem with current model
El esquema actual enlaza el historial al beneficiario con `onDelete: Cascade`, lo que elimina también el historial al borrar el beneficiario. Eso contradice el requisito de mantener trazabilidad de eliminados.

### Required model direction
La auditoría debe separar el **registro histórico** del **row operativo** del beneficiario.

Campos esperados a nivel conceptual:
- `proyecto_id`
- `audit_subject_id` estable
- `beneficiario_id` nullable
- `event_type`
- `source`
- `summary`
- `changes` como JSON estructurado
- `context`
- `actor_user_id` nullable
- `actor_snapshot`
- `subject_snapshot`
- `group_id` nullable
- `created_at`

## Change Structure

### Manual change
Un evento por campo modificado:
- `fieldKey`
- `fieldLabel`
- `before`
- `after`
- `displayType`

### Bulk/import change
Un evento agrupado con múltiples cambios dentro del mismo `changes[]`.

## Event Types for v1
- `IMPORTACION`
- `CREACION`
- `EDICION_CAMPO`
- `CAMBIO_FASE`
- `ELIMINACION`

## Event Registration Rules

### Importación
- Registrar alta/importación de nuevos beneficiarios.
- Registrar cambios agrupados cuando importación actualiza varios campos.
- Registrar cambio de fase si el flujo de importación lo dispara.

### Edición manual
- Comparar valor anterior vs valor nuevo.
- Registrar solo si hubo cambio real.
- Un evento por campo modificado.

### Cambio de fase
- Registrar fase origen y fase destino.
- Guardar actor y timestamp.

### Eliminación
- Antes de eliminar físicamente el beneficiario, guardar evento `ELIMINACION` y snapshot final.

## API Proposal

### 1. Auditable beneficiaries list
`GET /api/proyectos/:proyectoId/historial/beneficiarios`

Debe devolver:
- `auditSubjectId`
- `beneficiarioId`
- `displayName`
- `identifier`
- `initials`
- `isDeleted`
- `hasHistory`
- `lastEventAt`

Con soporte de:
- búsqueda
- cursor
- limit

### 2. Beneficiary timeline
`GET /api/proyectos/:proyectoId/historial/beneficiarios/:auditSubjectId/eventos`

Debe devolver:
- metadata del sujeto seleccionado
- eventos ordenados desc
- `nextCursor`

## Frontend Architecture
Crear una feature nueva en `frontend/src/app/features/historial/` con:
- `pages/historial-cambios-page`
- `components/historial-sidebar-list`
- `components/historial-timeline`
- `components/historial-event-card`
- `services/historial.service`
- `historial.routes.ts`

## Routing and Navigation
- Agregar nuevo item en sidebar: `Historial`.
- Agregar ruta protegida: `/historial`.
- La página depende de `SelectedProjectService`.

## Compatibility with current modal
El modal actual de historial en fases queda como pieza legacy/compatibilidad temporal. No debe ser la base del nuevo módulo ni seguir creciendo como solución principal.

## Implementation Order
1. Evolución del modelo y migración Prisma.
2. Refactor de entidad/repository de historial.
3. Registro de eliminación.
4. Registro de cambio de fase.
5. Registro de edición manual.
6. Registro de importación.
7. Nuevos endpoints del módulo.
8. Nueva feature frontend.
9. Sidebar + route.
10. Polish visual final según mock.

## Validation Criteria
- El módulo aparece en sidebar y abre una ruta propia.
- Sin proyecto seleccionado, la vista se bloquea correctamente.
- La lista izquierda muestra beneficiarios activos y eliminados del proyecto.
- El panel derecho inicia vacío hasta seleccionar beneficiario.
- Beneficiarios sin historial muestran empty state específico.
- Ediciones manuales generan eventos por campo.
- Importaciones/procesos masivos generan eventos agrupados.
- Eliminación conserva el registro histórico visible después del borrado operativo.
- La timeline se pagina con `Cargar registros anteriores`.

## Out of Scope for v1
- Reporte/descarga.
- Historial global entre proyectos.
- Eventos indirectos del proyecto.
- Reconstrucción retroactiva del historial previo.
