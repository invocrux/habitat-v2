# Fases Hybrid Premium Redesign

## Goal
Rediseñar el frontend manteniendo la paleta actual de Habitat V2, adoptando una jerarquía visual más sobria y premium inspirada en Supabase, empezando por la vista de **Fases / tabla de beneficiarios** y usando ese resultado como base para el resto de pantallas clave.

## Approved Constraints
- Mantener la **paleta actual** del producto.
- **No** adoptar dark mode.
- **No** usar el verde de Supabase como identidad visual.
- Reemplazar la tipografía actual por:
  - **Manrope** como sans principal.
  - **Source Code Pro** como soporte para labels técnicos, metadata y breadcrumbs técnicos.
- Priorizar una experiencia más premium, más escaneable y con acciones mejor jerarquizadas.
- Densidad de tabla: **media**.
- Dirección visual aprobada: **Hybrid Premium**.

## Design Direction

### Visual language
- Bordes más limpios y consistentes.
- Menos dependencia de sombras.
- Mejor contraste tipográfico y espaciado.
- Radios más controlados y sistemáticos.
- Componentes con apariencia de sistema, no piezas aisladas.

### Interaction hierarchy
En la vista de Fases, las acciones prioritarias arriba son:
1. **Buscar / filtrar**
2. **Agregar campo**
3. **Importar**

Las acciones secundarias quedan visualmente subordinadas:
- refrescar
- exportar
- edición en pila
- menú de más opciones

## Fases Screen Structure

### 1. Compact header
- Breadcrumb técnico con `Source Code Pro`.
- Título principal con `Manrope`.
- Subtítulo más corto y más limpio.
- Cabecera sobria: aporta contexto, pero no compite con la tabla.

### 2. Summary row
Fila de micro-resumen debajo del encabezado con tres indicadores:
- total de beneficiarios
- cantidad de campos
- estado de sincronización / cambios pendientes

Objetivo: elevar la percepción de producto sin robar protagonismo a los datos.

### 3. Hierarchical toolbar
- Campo de búsqueda dominante por ancho y peso visual.
- `Agregar campo` como acción primaria real.
- `Importar` como acción secundaria fuerte.
- Filtros, refresco y opciones adicionales con estilo más técnico y menos protagónico.

### 4. Premium table shell
- Contenedor sobrio, con borde limpio y mínima sombra.
- Header sticky más refinado.
- Mejor contraste entre encabezados, datos principales y secundarios.
- Hover sutil usando el color primario actual.
- Footer con guardado, paginación y estado integrados de forma más coherente.

### 5. Unified states
Los estados de loading, error, vacío, edición y guardado deben compartir la misma gramática visual del shell principal.

## Table Visual Grammar

### Header
- Fondo apenas diferenciado.
- Labels técnicos con `Source Code Pro`, uppercase, espaciado amplio.
- Sensación de consola premium, no de tabla genérica.

### Rows
- Altura media para mantener buena densidad.
- Separadores finos y consistentes.
- Hover sutil, no invasivo.
- Sin zebra agresiva ni sombras innecesarias.

### Editing state
- Celda activa claramente diferenciada con borde/focus usando el color primario actual.
- Fondo levemente distinto durante edición.
- Transiciones rápidas y limpias.

### Save state
- Badges sobrios y consistentes para:
  - guardando
  - guardado
  - error
  - cambios sin guardar

## Shared Components Affected
La implementación debe empezar por base compartida para evitar inconsistencias entre pantallas:
- `page-title`
- `table-toolbar`
- `table`
- estados de loading / error / empty
- menús contextuales y modales vinculados a Fases

## Technical Findings
- Hoy existe una inconsistencia global: `frontend/angular.json` carga `src/styles.css`, mientras que los tokens visuales actuales están en `src/styles.scss`.
- Antes del rediseño visual hay que consolidar correctamente la entrada global de estilos para que tipografías, tokens y reglas compartidas sí apliquen de forma confiable.

## Implementation Plan

### Phase 1 — Global foundation
- Consolidar el entrypoint real de estilos globales.
- Registrar tipografías nuevas.
- Definir tokens compartidos para tipografía, radios, superficies, bordes, estados y espaciado.

### Phase 2 — Shared UI system
- Rediseñar componentes compartidos que gobiernan la experiencia de Fases.

### Phase 3 — Fases screen
- Aplicar la composición Hybrid Premium a la vista `fase-layout`.
- Integrar cabecera, resumen, toolbar y tabla en un mismo sistema visual.

### Phase 4 — Rollout
- Reusar el patrón en Proyectos, Consolidado y pantallas principales.

## Validation Criteria
- Las fuentes nuevas cargan correctamente.
- Los tokens globales realmente aplican.
- No se rompe la interacción existente de tabla, filtros, importación, edición y guardado.
- Los estados de loading/error/empty siguen funcionando.
- El resultado mejora jerarquía visual, escaneo y claridad de acciones sin perder densidad media.

## Out of Scope for first implementation batch
- Cambio de identidad cromática.
- Dark mode.
- Reescritura funcional profunda de los flujos de negocio.
