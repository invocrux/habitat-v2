# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Habitat V2** is an Angular 19 web application featuring a modular architecture with lazy-loaded feature modules. The app uses Tailwind CSS v4 for styling and follows a feature-based folder structure for scalability.

**Tech Stack:**
- Angular 19.2.0 with standalone components
- TypeScript 5.7 with strict mode
- Tailwind CSS v4 (with custom color theme)
- Karma + Jasmine for testing
- Standalone API (no NgModules)

## Key Commands

```bash
# Development
npm start              # Start dev server at http://localhost:4200/
npm run watch         # Build in watch mode with auto-reload

# Building
npm run build         # Production build (optimization, hashing, budgets enforced)

# Testing
npm test              # Run all tests with Karma
npm test -- --watch  # Run tests in watch mode

# Code Generation
ng generate component path/component-name   # Create component with SCSS
ng generate service path/service-name       # Create injectable service
ng generate --help                          # List all available schematics
```

## Architecture

### Folder Structure

```
src/app/
├── app.routes.ts          # Main application routes
├── app.config.ts          # Root application configuration
├── app.component.*        # Root component
├── core/                  # Core services (singleton, dependency injection)
├── layout/                # Shared layout components
│   └── components/
│       ├── main-layout/   # Root layout with router-outlet
│       ├── header/        # Top navigation
│       └── sidebar/       # Side navigation
└── features/              # Feature modules (lazy-loaded)
    ├── home/
    ├── fases/             # Main feature with multiple phases
    │   ├── pages/         # Route page components
    │   ├── components/    # Reusable feature components
    │   └── services/      # Feature-specific services
    ├── config/
    └── users/
```

### Routing Strategy

- **Standalone API:** No NgModules; routes use lazy loading via `loadChildren`
- **Feature Routes:** Each feature folder contains a `{feature}.routes.ts` file
- **Layout Wrapper:** All routes are children of `MainLayoutComponent` (header/sidebar wrapper)
- **Default Route:** `/` redirects to `/home`

Example from `fases.routes.ts`:
```typescript
export const fasesRoutes: Routes = [
  { path: '', redirectTo: 'formulacion', pathMatch: 'full' },
  { path: 'formulacion', component: FormulacionComponent },
  // ...
];
```

### Styling

- **Tailwind CSS v4** with custom theme defined in `src/styles.css`
- **Custom Colors:** Primary color (orange) palette defined via CSS custom properties (`--color-primary-*`)
- **Component Styles:** SCSS files (configured in `angular.json` schematics)
- **PostCSS:** Configured in `postcss.config.js`

### Services

- Use `@Injectable({ providedIn: 'root' })` for application-wide services
- Feature-specific services are placed in `features/{feature}/services/`
- Services are injected via constructor dependency injection

### Components

- All new components should be standalone (default with Angular 19)
- Components use SCSS for styling
- Test files follow naming: `*.component.spec.ts`

## Testing

- **Test Runner:** Karma with Jasmine framework
- **Test Files:** `*.spec.ts` in same directory as source file
- **Coverage:** Karma-coverage included (accessible via coverage reports)
- **Watch Mode:** Useful for TDD workflow

## TypeScript Configuration

**Key Compiler Options:**
- `strict: true` — Strict type checking enabled
- `noImplicitOverride: true` — Require explicit override keyword
- `noPropertyAccessFromIndexSignature: true` — Type safety for object properties
- `strictTemplates: true` — Strict Angular template type checking
- `target: ES2022` — Target modern JavaScript

**Template Strictness:**
- `strictInjectionParameters: true` — Validate dependency injection
- `strictInputAccessModifiers: true` — Input/output visibility checks
- `strictStandalone: true` — Standalone component validation

## Build Configuration

**Production Budgets (enforced):**
- Initial bundle: max 500kB warning / 1MB error
- Component styles: max 4kB warning / 8kB error

**Output:** `dist/habitat-v2/` with hashing for cache busting

## Development Notes

- **Standalone Components:** No module declarations needed; use `imports: []` in component decorator
- **Lazy Loading:** Feature modules are loaded on-demand through routes
- **Component Schematics:** Angular CLI configured to generate SCSS by default
- **TypeScript Strict:** All strict checks enabled; follow type safety practices
