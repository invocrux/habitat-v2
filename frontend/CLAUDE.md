# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Habitat V2** is an Angular 19 web application featuring a modular architecture with lazy-loaded feature modules. The app uses Tailwind CSS v3 for styling and follows a feature-based folder structure for scalability.

**Tech Stack:**
- Angular 19.2.0 with standalone components
- TypeScript 5.7 with strict mode
- Tailwind CSS v3 (downgraded from v4 due to compatibility issues)
- `@ng-icons/core` + `@ng-icons/lucide` for icons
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

- **Tailwind CSS v3** with custom theme defined in `tailwind.config.js`
- **Custom Colors:** Primary color (orange) palette defined (`primary-500: #F97415`)
- **Use `primary-*`** classes instead of hardcoded `orange-*` for consistency
- **Component Styles:** SCSS files (configured in `angular.json` schematics)
- **IMPORTANT:** Don't use `[class.bg-red-50/50]` syntax with `/` - Angular template parser fails. Use methods that return class strings instead:
  ```typescript
  getClasses(type: string): string {
    return type === 'critical' ? 'bg-red-50/50 border-red-100' : 'bg-amber-50/50';
  }
  ```
  ```html
  <div [class]="getClasses(alert.type)">
  ```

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

## Icons (ng-icons + Lucide)

**IMPORTANT:** `lucide-angular` is NOT compatible with Angular 19 standalone components. Use `@ng-icons/core` + `@ng-icons/lucide` instead.

### Usage Pattern
```typescript
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell, lucidePlus } from '@ng-icons/lucide';

@Component({
  imports: [NgIcon],
  viewProviders: [provideIcons({ lucideBell, lucidePlus })],
})
```
```html
<ng-icon name="lucideBell" size="20"></ng-icon>
```

### Icon Naming Convention
- Icons use camelCase with `lucide` prefix
- Names may differ from Lucide website (e.g., `lucideCircleAlert` NOT `lucideAlertCircle`)
- To find correct names: `cat node_modules/@ng-icons/lucide/index.d.ts | grep -i "search-term"`

### Commonly Used Icons
- `lucideLayoutDashboard`, `lucidePencilRuler`, `lucideHardHat`, `lucideReceipt`
- `lucideBan` (for rejected/banned - `lucideXCircle` doesn't exist)
- `lucideUsers`, `lucideSettings`, `lucidePanelLeft`, `lucidePlus`
- `lucideCircleAlert`, `lucideClock` (for alerts)
- `lucideChevronLeft`, `lucideChevronRight` (for pagination)

## Key Components

### Layout (`layout/components/`)
- **Header** - Top navigation with notifications
- **Sidebar** - Collapsible navigation with:
  - Logo swap on collapse (habitat-icono.svg → lucidePanelLeft on hover)
  - Tooltips with slide-in animation
  - Active state indicator (orange bar)

### Shared (`shared/components/`)
- **MetricCard** - Dashboard metric display
- **Table** - Dynamic table with pagination, sorting, column reorder, editable cells
- **TableToolbar** - Search, filters, export/import
- **FilterModal** - Advanced filtering

### Feature-specific (`features/home/components/`)
- **AlertsCard** - Alerts and pending items with severity colors
- **ActivityCard** - Recent activity timeline

## File Locations

### Configuration
- `tailwind.config.js` - Primary color palette
- `src/app/app.config.ts` - App configuration

### Assets
- `src/assets/habitat-horizontal.svg` - Logo for expanded sidebar
- `src/assets/habitat-icono.svg` - Icon for collapsed sidebar

### Barrel Exports
- `shared/components/index.ts`
- `shared/services/index.ts`
- `features/home/components/index.ts`
