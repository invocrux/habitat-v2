# Configurar Campo y Cambio de Tipo de Dato

## Goal
Introducir un nuevo flujo `Configurar campo` en la toolbar de Fases para editar metadata de columnas ya registradas del proyecto, incluyendo cambio de `tipoDato`, con análisis previo de compatibilidad y limpieza explícita de valores incompatibles cuando el usuario lo confirme.

## Approved Constraints
- El botón naranja actual pasa de `Agregar campo` a **`Configurar campo`**.
- El botón secundario actual `Configurar` pasa a llamarse **`Configurar tabla`** y sigue abriendo el modal actual de buckets/visibilidad.
- `Agregar campo` permanece disponible desde el menú de acciones de tres puntos.
- `Configurar campo` abre un **modal nuevo**, no reutiliza el modal actual de configurar tabla.
- El modal trabaja sobre **todas las columnas registradas del proyecto**.
- Debe permitir editar:
  - nombre
  - tipo de dato
  - opciones si el tipo es `LIST`
- Si el usuario cambia el tipo de dato y hay incompatibilidades con valores existentes:
  - se le debe mostrar un **análisis previo con conteo exacto**
  - si confirma, los valores incompatibles se **borran / nullifican**
- Si cambia a `LIST`, las opciones son **obligatorias** antes de guardar.
- El campo identificador queda **solo lectura** en v1.

## Current State Verified
- `table-toolbar.component.html` hoy muestra CTA principal `Agregar campo` y CTA secundaria `Configurar`.
- `fase-layout.component.ts` usa `configRequested` para abrir `ConfigurarProyectoModalComponent`, que hoy configura estructura/visibilidad por fase.
- `import-projects-modal.component.ts` infiere `dataType` automáticamente durante importación mediante `inferDataType(...)`.
- `AddFieldModalComponent` en modo `edit` hoy no permite cambiar `dataType`.
- `ActualizarCampoDTO` y `ActualizarCampoUseCase` actualmente no aceptan `dataType`.

## Chosen Approach
Crear un flujo nuevo y dedicado: **`ConfigurarCampoModal`**.

### Reasoning
Reusar `AddFieldModalComponent` para esto mezclaría responsabilidades:
- crear campo nuevo
- editar metadata
- configurar proceso
- analizar compatibilidad de tipos

Eso volvería el modal actual demasiado complejo y difícil de mantener.

## Toolbar Changes

### Primary CTA
- Label nuevo: `Configurar campo`
- Acción: abrir `ConfigurarCampoModal`

### Secondary CTA
- Label nuevo: `Configurar tabla`
- Acción: abrir `ConfigurarProyectoModalComponent` (sin cambio funcional)

### Actions Menu
- Mantener `Agregar campo` dentro del menú.
- No duplicar `Configurar campo` ahí en v1.

## New Modal Flow — Configurar Campo

### Step 1 — Selección de columna
El modal muestra todas las columnas registradas del proyecto, con metadata mínima:
- nombre
- tipo actual
- indicador si es identificador
- indicador si es global / de fase si aplica

### Step 2 — Edición
Al elegir una columna, el usuario puede editar:
- `fieldName`
- `dataType`
- `listOptions` si `dataType = LIST`

### Step 3 — Preview de compatibilidad
Si el tipo no cambió:
- no hay preview de compatibilidad

Si el tipo cambió:
- backend analiza valores existentes del campo en beneficiarios
- devuelve:
  - total con valor
  - compatibles
  - incompatibles
  - ejemplos incompatibles
  - `willClearIncompatibleValues`

### Step 4 — Confirmación
Si hay incompatibles:
- mostrar mensaje explícito al usuario
- explicar que continuar **borrará** los valores incompatibles
- el usuario confirma o cancela

### Step 5 — Guardado
Backend actualiza en transacción:
1. metadata del campo
2. opciones de lista si aplica
3. limpieza de incompatibles si fue confirmada

## Compatibility Rules

### TEXTO
- todos los valores existentes son compatibles
- no requiere limpieza

### NUMERO
- compatibles: strings parseables como número
- incompatibles: texto libre, fechas no parseables, booleanos no mapeables

### FECHA
- compatibles: valores parseables como fecha
- incompatibles: strings no parseables, datos arbitrarios

### BOOLEAN
- compatibles sugeridos:
  - `true`, `false`
  - `si`, `sí`, `no`
  - `1`, `0`
- el resto es incompatible

### LIST
- requiere opciones obligatorias antes de guardar
- compatibles: valores existentes que estén dentro de las opciones nuevas
- incompatibles: todo valor fuera del catálogo

## Data Safety Rules
- Si `dataType` no cambia, no se corre preview.
- Si deja de ser `LIST`, las `opciones` anteriores deben limpiarse para evitar metadata zombie.
- Si el campo es identificador, no se permite editar el tipo en v1.

## Backend Changes Required

### 1. Preview endpoint
Propuesta conceptual:
`POST /api/proyectos/:proyectoId/campos/:campoId/preview-tipo`

Body:
- `nextDataType`
- `listOptions` opcional

Response:
- `currentDataType`
- `nextDataType`
- `totalWithValue`
- `compatibleCount`
- `incompatibleCount`
- `incompatibleSamples`
- `willClearIncompatibleValues`

### 2. Update field endpoint extension
Extender actualización de campo para aceptar:
- `dataType`
- `listOptions`
- `clearIncompatibleValues`

La actualización debe ejecutarse en **transacción**.

### 3. Cleanup strategy
Los valores incompatibles deben quedar en `null` / vacío según el modelo real usado por `valor_campo_beneficiario.valor`. La implementación debe elegir un único criterio consistente y documentarlo.

## Frontend Changes Required
- Renombrar labels en toolbar.
- Crear componente/modal nuevo `ConfigurarCampoModal`.
- Añadir servicio para preview + save.
- Integrar en `fase-layout`.
- Deshabilitar `Configurar campo` si el proyecto no tiene columnas registradas.

## Auditing Recommendation
Como esta operación puede borrar datos incompatibles de beneficiarios, conviene registrar una auditoría masiva con:
- campo afectado
- tipo anterior
- tipo nuevo
- cantidad de valores limpiados

## Validation Criteria
- La toolbar muestra `Configurar campo` y `Configurar tabla` correctamente.
- `Configurar tabla` conserva el comportamiento actual.
- `Configurar campo` abre un modal nuevo con lista de columnas del proyecto.
- El usuario puede cambiar `dataType` de una columna no identificadora.
- Si cambia a `LIST`, las opciones son obligatorias.
- Si hay incompatibles, el sistema muestra conteo exacto antes de guardar.
- Si el usuario confirma, los valores incompatibles se limpian.
- Si el usuario cancela, no se aplica ningún cambio.

## Out of Scope for v1
- Configuración visual de tabla/fase dentro del mismo modal.
- Edición del campo identificador.
- Conversión inteligente de valores incompatibles.
- Pantalla dedicada para administración de columnas.
