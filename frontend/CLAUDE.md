# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Habitat V2** is an Angular 19 web application featuring a modular architecture with lazy-loaded feature modules. The app uses Tailwind CSS v3 for styling and follows a feature-based folder structure for scalability.

**Tech Stack:**
- Angular 19.2.0 with standalone components
- TypeScript 5.7 with strict mode
- Tailwind CSS v3 (downgraded from v4 due to compatibility issues)
- `@ng-icons/core` + `@ng-icons/lucide` for icons
- `ngx-lottie` + `lottie-web` for Lottie animations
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
├── core/                  # Core services, guards, interceptors, directives
│   ├── directives/        # Reusable directives (TooltipDirective)
│   ├── guards/            # Route guards (authGuard)
│   ├── interceptors/      # HTTP interceptors (authInterceptor)
│   ├── services/          # Singleton services
│   └── utils/             # Utility functions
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

### Current Testing Baseline (Mar 2026)

- Run tests with: `npm test -- --watch=false --browsers=ChromeHeadless`
- Run coverage with: `npm test -- --watch=false --browsers=ChromeHeadless --code-coverage`
- Latest green suite: **206 SUCCESS**
- Latest coverage snapshot:
  - Statements: **47.94%**
  - Branches: **32.54%**
  - Functions: **42.09%**
  - Lines: **48.13%**

### Testing Work Completed Today

- Replaced many placeholder specs (`should create`) with behavior-focused tests.
- Fixed legacy failing specs by aligning providers/mocks (`HttpClient`, `ActivatedRoute`, template overrides when needed).
- Added broad test coverage across core/auth/services/guards/interceptors/shared components/feature pages.
- Added assistant chat component specs (`chat-layout`, `chat-header`, `chat-input`, `chat-message-ai`, `chat-message-user`, `chat-welcome`).
- Added login component specs (`register-form`, `forgot-password`, `contact-support`, `privacy-policy`, `terms-of-service`, `auth-layout`).
- Added project/home component specs (`project-card`, `project-card-menu`, `alerts-card`, `activity-card`) and expanded `home.component.spec.ts` with real behavior assertions.

### Recommended Testing Pattern in This Repo

- Prefer shallow specs with `overrideComponent(..., { set: { template: '' } })` for logic-heavy component unit tests.
- Mock services using `jasmine.createSpyObj` and assert signal/output behavior.
- Prioritize value tests (computed state, event emitters, branch logic, state transitions) over DOM snapshots.
- Keep full suite green after each batch by running both targeted specs and one full run.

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

### Global Icon Registration
All icons are registered globally in `app.config.ts` using `provideIcons()`. This means components don't need to import icons individually - just use `NgIcon` in the template.

```typescript
// app.config.ts - icons are already registered here
provideIcons({
  lucidePlus,
  lucideListFilter,
  lucideLayoutGrid,
  // ... all other icons
})
```

### Usage in Components
```typescript
import { NgIcon } from '@ng-icons/core';

@Component({
  imports: [NgIcon],
  // NO need for viewProviders: [provideIcons(...)] - icons are global
})
```
```html
<ng-icon name="lucideBell" size="20"></ng-icon>
```

### Adding New Icons
When you need a new icon, add it to `app.config.ts`:
1. Import from `@ng-icons/lucide`
2. Add to the `provideIcons()` object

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
- `lucideListFilter`, `lucideLayoutGrid` (for toolbars)
- `lucideLayers`, `lucideArrowRight`, `lucideCornerDownLeft`, `lucideExternalLink` (for modals/wizards)

## Lottie Animations

### Setup
Lottie is configured globally in `app.config.ts`:
```typescript
import { provideLottieOptions } from 'ngx-lottie';

provideLottieOptions({
  player: () => import('lottie-web'),
})
```

### Usage
```typescript
import { LottieComponent, AnimationOptions } from 'ngx-lottie';

@Component({
  imports: [LottieComponent],
  template: `<ng-lottie [options]="lottieOptions" class="w-full max-w-lg" />`
})
export class MyComponent {
  lottieOptions: AnimationOptions = {
    path: 'assets/animations/my-animation.json',
  };
}
```

### Animation Files
Store Lottie JSON files in `src/assets/animations/`:
- `login-animation.json` - Used in auth layout left panel
- `loading-habitat.json` - Habitat branded loading animation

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
- **FormFieldComponent** - Reusable form input with validation display and popover errors
- **PopoverErrorComponent** - Floating error popover with password requirements checklist
- **Toast** - Individual toast notification with icon, title, message, progress bar
- **ToastContainer** - Stacks toasts in bottom-right corner (auto-included in app.component)
- **Alert** - Inline feedback component (success, error, warning, info) for contextual messages
- **Spinner** - Loading spinner with sizes (sm, md, lg) for buttons and small areas
- **Skeleton** - Loading placeholder (text, card, table, avatar, button) for content areas
- **PageHeaderComponent** - Toolbar container with `justify-between` for left/right content projection
- **IconButtonComponent** - Square icon button (36x36) for toolbar actions
- **PrimaryButtonComponent** - Primary action button (orange) with icon + label
- **ModalHeaderComponent** - Reusable modal header with optional icon, title, and close button
- **ModalFooterComponent** - Reusable modal footer with wizard or single-button modes
- **EditarPilaComponent** - 3-step wizard modal for bulk editing beneficiaries
- **AddFieldModalComponent** - Modal for adding new custom fields to a phase (with saving state)
- **LoadingStateComponent** - Full-area loading with Lottie animation (supports overlay mode with blur)
- **FaseMenuComponent** - Mini menu for changing beneficiary phase

### Feature-specific (`features/home/components/`)
- **AlertsCard** - Alerts and pending items with severity colors
- **ActivityCard** - Recent activity timeline

## Authentication Module (`features/login/`)

### Architecture
Uses `AuthLayoutComponent` as a layout with child routes. Left panel (branding/illustration) stays fixed, right panel renders child components via `<router-outlet>`.

### Routes
| Route | Component | Description |
|-------|-----------|-------------|
| `/auth` | Redirect | Redirects to `/auth/login` |
| `/auth/login` | `LoginComponent` | Login form with email/password |
| `/auth/register` | `RegisterFormComponent` | Registration form |
| `/auth/forgot-password` | `ForgotPasswordComponent` | Password reset request |
| `/auth/privacy` | `PrivacyPolicyComponent` | Privacy policy document |
| `/auth/terms` | `TermsOfServiceComponent` | Terms of service document |
| `/auth/contact` | `ContactSupportComponent` | Contact/support form |

### File Structure
```
features/login/
├── pages/
│   ├── auth-layout/          # Layout with split-screen (left branding, right router-outlet)
│   └── login/                # Login form card
├── components/
│   ├── register-form/        # Registration form
│   ├── forgot-password/      # Password reset form
│   ├── privacy-policy/       # Privacy policy text
│   ├── terms-of-service/     # Terms of service text
│   ├── contact-support/      # Contact form
│   └── index.ts              # Barrel export
└── login.routes.ts           # Auth routes configuration
```

### Auth Services
- **AuthService** (`features/login/services/auth.service.ts`) - JWT auth with signals, login/logout, token management
- **GoogleAuthService** (`features/login/services/google-auth.service.ts`) - Google OAuth2 integration
- **authGuard** (`core/guards/auth.guard.ts`) - Protects routes, redirects to `/auth/login`
- **authInterceptor** (`core/interceptors/auth.interceptor.ts`) - Attaches Bearer token to requests

## Google OAuth2 Integration

### Overview
Users can sign in with Google using OAuth2 popup flow. The integration uses Google Identity Services SDK.

### Architecture
- **GoogleAuthService** handles SDK initialization, popup trigger, and backend authentication
- Uses OAuth2 `code` flow (not credential/id_token flow)
- Backend exchanges code for user info via `google-auth-library`

### Environment Configuration
```typescript
// environments/environment.local.ts
export const environment = {
  production: false,
  CONNECTIOS: [
    {
      API: 'http://localhost:3000/api',
      GOOGLE_CLIENT_ID: 'your-client-id.apps.googleusercontent.com'
    }
  ]
};
```

### Usage in Components
```typescript
// Inject the service
readonly googleAuth = inject(GoogleAuthService);

// Initialize on component init
ngOnInit() {
  this.googleAuth.initialize();
}

// Trigger sign in
loginWithGoogle(): void {
  this.googleAuth.signIn();
}
```

```html
<!-- Custom button with loading state -->
<button (click)="loginWithGoogle()" [disabled]="googleAuth.isLoading()">
  @if (googleAuth.isLoading()) {
    <span>Conectando...</span>
  } @else {
    <span>Continuar con Google</span>
  }
</button>
```

### Flow
1. User clicks "Continuar con Google"
2. `GoogleAuthService.signIn()` opens Google OAuth popup
3. User selects Google account
4. Google returns authorization `code`
5. Service sends code to backend `/auth/google`
6. Backend exchanges code for user data, creates/links user, returns JWT
7. Service calls `AuthService.handleExternalLogin()` and redirects to `/home`

### Account Linking
- If user signs in with Google and email already exists → links Google ID to existing account
- If email doesn't exist → creates new user with Google data (no password)
- Users who registered with Google have `password: null` in database

## UI Feedback System

Habitat uses a non-invasive, contextual feedback system. NO global loading overlays.

### Flow Pattern
```
Usuario hace acción → Spinner aparece → Petición → Spinner desaparece → Toast (éxito/error)
```

```typescript
async onSave() {
  this.isLoading.set(true);
  
  try {
    await this.projectService.save(this.data);
    this.toast.success({ title: 'Proyecto guardado' });
  } catch (error) {
    this.toast.error({ message: 'No se pudo guardar el proyecto' });
  } finally {
    this.isLoading.set(false);
  }
}
```

---

## Alert Component (`shared/components/alert/`)

Inline feedback for contextual messages within forms or sections.

### Usage
```html
<!-- Basic -->
<app-alert type="error" message="El correo ya está registrado" />

<!-- With title -->
<app-alert type="success" title="¡Listo!" message="Los cambios se guardaron" />

<!-- Dismissible -->
<app-alert 
  type="warning" 
  message="Tu sesión expira pronto" 
  [dismissible]="true"
  (dismissed)="onAlertClosed()"
/>
```

### Types & Colors
| Type | Icon | Colors |
|------|------|--------|
| `success` | Circle Check | Green (emerald) |
| `error` | Circle Alert | Red |
| `warning` | Triangle Alert | Yellow (amber) |
| `info` | Info | Orange (primary) |

---

## Spinner Component (`shared/components/spinner/`)

Minimal loading spinner for buttons and small areas.

### Usage
```html
<!-- In a button -->
<button [disabled]="isLoading()">
  @if (isLoading()) {
    <app-spinner size="sm" />
  } @else {
    Guardar
  }
</button>

<!-- Standalone -->
<app-spinner size="md" />
```

### Sizes
| Size | Dimensions | Use Case |
|------|------------|----------|
| `sm` | 16x16px | Buttons |
| `md` | 32x32px | Default, cards |
| `lg` | 48x48px | Large areas |

---

## Skeleton Component (`shared/components/skeleton/`)

Loading placeholder that mimics content structure.

### Usage
```html
<!-- Text paragraphs -->
<app-skeleton type="text" [rows]="4" />

<!-- Metric card -->
<app-skeleton type="card" />

<!-- Table with 5 rows -->
<app-skeleton type="table" [rows]="5" />

<!-- Avatar with text -->
<app-skeleton type="avatar" [showAvatar]="true" />

<!-- Button placeholder -->
<app-skeleton type="button" />
```

### Types
| Type | Description |
|------|-------------|
| `text` | Paragraph lines (configurable rows) |
| `card` | Metric card structure |
| `table` | Table with header and rows |
| `avatar` | Circle with optional text lines |
| `button` | Button placeholder |

---

## LoadingState Component (`shared/components/loading-state/`)

Full-area loading state with Lottie animation. Supports two modes: normal (solid background) and overlay (blur + semi-transparent).

### Usage
```html
<!-- Normal mode - solid white background (default) -->
<app-loading-state
  title="Cargando beneficiarios"
  subtitle="Obteniendo datos de la fase..."
  animationPath="assets/animations/loading-habitat.json"
/>

<!-- Overlay mode - blur background, blocks interaction -->
<app-loading-state
  title="Cambiando fase..."
  subtitle="Actualizando el beneficiario"
  animationPath="assets/animations/loading-habitat.json"
  size="sm"
  [overlay]="true"
/>
```

### Inputs
| Input | Type | Default | Description |
|-------|------|---------|-------------|
| `title` | `string` | `'Cargando...'` | Main loading text |
| `subtitle` | `string` | `'Preparando tu espacio...'` | Secondary text |
| `animationPath` | `string` | `'assets/animations/loading-animation.json'` | Path to Lottie JSON |
| `size` | `'sm'` \| `'md'` \| `'lg'` | `'md'` | Animation size (32/48/64) |
| `overlay` | `boolean` | `false` | When true, adds blur + blocks clicks |

### Overlay Mode
When `overlay="true"`:
- `backdrop-blur-sm` - Blurs content behind
- `bg-white/50` - Semi-transparent white background
- `z-50` - Appears above content, blocking all interaction

### Sizes
| Size | Dimensions |
|------|------------|
| `sm` | 128x128px (`w-32 h-32`) |
| `md` | 192x192px (`w-48 h-48`) |
| `lg` | 256x256px (`w-64 h-64`) |

---

## Toast System (`shared/services/toast.service.ts`)

Global notification system with minimal, non-invasive toasts. Slides in from the right with a progress bar indicating auto-dismiss countdown.

### Usage
```typescript
import { ToastService } from '@shared/services';

private toast = inject(ToastService);

// Success (auto-dismisses in 5s)
this.toast.success({ title: 'Guardado', message: 'Los cambios se guardaron correctamente' });

// Error (persists until dismissed)
this.toast.error({ title: 'Error', message: 'No se pudo guardar' });

// Warning
this.toast.warning({ title: 'Atención', message: 'El almacenamiento está llegando al límite' });

// Info (uses primary/orange color)
this.toast.info({ title: 'Actualización', message: 'Nueva versión disponible' });

// With action button
this.toast.info({
  title: 'Actualización disponible',
  message: 'Version 2.4 incluye nuevas herramientas',
  action: { label: 'Ver cambios', callback: () => this.showChangelog() }
});

// Custom duration (ms) - 0 means persistent
this.toast.success({ title: 'Hecho', duration: 3000 });
```

### Toast Types & Colors
| Type | Icon Color | Progress Bar |
|------|------------|--------------|
| `success` | Emerald/Green | `bg-emerald-500` |
| `error` | Red | `bg-red-500` |
| `warning` | Amber/Yellow | `bg-amber-500` |
| `info` | Primary/Orange | `bg-primary-500` |

### Behavior
- **Auto-dismiss**: 5 seconds by default (errors persist until manual dismiss)
- **Stacking**: Multiple toasts stack vertically, newest at bottom
- **Manual dismiss**: X button always visible
- **Progress bar**: Shows remaining time before auto-dismiss

### Default Messages
When called without arguments, toasts use default messages:
```typescript
this.toast.success();  // "Operación exitosa" / "El registro se guardó correctamente"
this.toast.error();    // "Error" / "Ocurrió un error al procesar la solicitud"
this.toast.warning();  // "Atención" / "Hay una situación que requiere tu atención"
this.toast.info();     // "Información" / "Hay información nueva disponible"
```

---

## Error Handler Service (`shared/services/error-handler.service.ts`)

Centralized HTTP error handling. Parses errors and shows appropriate toasts automatically.

### Usage
```typescript
private errorHandler = inject(ErrorHandlerService);

// Direct in catchError - no extra steps
this.projectService.getProjects()
  .pipe(
    catchError(this.errorHandler.handle)
  )
  .subscribe();

// Works with combineLatest, forkJoin, etc.
combineLatest([
  this.projectService.getProjects(),
  this.userService.getUsers(),
])
  .pipe(
    catchError(this.errorHandler.handle)
  )
  .subscribe();
```

### Handled Status Codes
| Status | Title | Message |
|--------|-------|---------|
| 0 | Sin conexión | No se pudo conectar con el servidor... |
| 400 | Solicitud inválida | Los datos enviados no son válidos |
| 401 | No autorizado | Tu sesión expiró... |
| 403 | Acceso denegado | No tenés permisos... |
| 404 | No encontrado | El recurso solicitado no existe |
| 409 | Conflicto | El recurso ya existe... |
| 422 | Error de validación | Los datos no pasaron la validación |
| 500 | Error del servidor | Ocurrió un error interno... |
| 502/503/504 | Servicio no disponible | El servidor no está disponible... |

**Note:** If the backend returns a `message` in the response body, it will be used instead of the default.

## Animations

### Tailwind CSS Animations
Custom animations defined in `tailwind.config.js`:

#### Available Classes
- `animate-fade-in` - Fade in with slight slide up (0.3s)
- `animate-fade-in-scale` - Fade in with scale effect (0.3s)
- `animate-slide-in-right` - Slide in from right (0.3s) - used by toasts
- `animate-slide-out-right` - Slide out to right (0.3s) - used by toasts
- `animate-progress-bar` - Progress bar countdown (duration set dynamically)

#### Usage
```html
<div class="animate-fade-in">Content appears with animation</div>
```

### Angular Animations (for Modals)
For components that need **enter AND exit** animations (like modals), use Angular Animations instead of Tailwind classes. This is because `@if` removes elements from DOM immediately - Angular Animations let Angular wait for the exit animation to complete.

#### Available Triggers (`shared/animations/modal.animations.ts`)
- `@backdrop` - Fade in/out for modal backdrop (200ms in, 150ms out)
- `@modalContent` - Scale + fade for modal content (200ms in, 150ms out)

#### Usage in Modals
```typescript
import { backdropAnimation, modalContentAnimation } from '../../animations';

@Component({
  animations: [backdropAnimation, modalContentAnimation],
})
export class MyModalComponent { }
```

```html
@if (isOpen()) {
  <div @backdrop class="modal-backdrop fixed inset-0 bg-slate-900/40 ...">
    <div @modalContent class="bg-white rounded-xl ...">
      <!-- Modal content -->
    </div>
  </div>
}
```

**IMPORTANT:** When using Angular animations:
- Remove `animate-fade-in` and `animate-fade-in-scale` CSS classes from the elements
- Use `@backdrop` and `@modalContent` triggers instead
- The exit animation will play automatically when `isOpen()` becomes false

#### Modals Using Angular Animations
- `HistorialModalComponent`
- `EditarPilaComponent` 
- `AddFieldModalComponent`

### Configuration Location
- `tailwind.config.js` - Animation keyframes and classes for Tailwind
- `src/app/shared/animations/` - Angular animation triggers for modals
- `src/styles.scss` - CSS fallback for animations (if needed)

## File Locations

### Configuration
- `tailwind.config.js` - Primary color palette, custom animations
- `src/app/app.config.ts` - App configuration

### Assets
- `src/assets/habitat-horizontal.svg` - Logo for expanded sidebar
- `src/assets/habitat-icono.svg` - Icon for collapsed sidebar

### Barrel Exports
- `core/directives/index.ts`
- `shared/animations/index.ts` - Modal animations (backdropAnimation, modalContentAnimation)
- `shared/components/index.ts` - Includes ModalHeaderComponent, ModalFooterComponent, EditarPilaComponent, AddFieldModalComponent
- `shared/services/index.ts`
- `features/home/components/index.ts`
- `features/login/components/index.ts`
- `features/proyectos/components/index.ts`
- `features/proyectos/utils/index.ts`
- `features/fases/components/index.ts`

### Path Aliases (tsconfig.json)
```typescript
"@core/*"     -> "src/app/core/*"
"@shared/*"   -> "src/app/shared/*"
"@features/*" -> "src/app/features/*"
"@env/*"      -> "src/environments/*"
```

---

## PopoverError Component (`shared/components/popover-error/`)

Floating error popover that appears below form fields. Supports simple messages or password requirements checklist.

### Usage (via FormFieldComponent)
```html
<!-- Simple error message -->
<app-form-field
  [control]="emailControl"
  [errors]="{ required: 'Este campo es obligatorio', email: 'Email inválido' }"
/>

<!-- Password with requirements checklist -->
<app-form-field
  [control]="passwordControl"
  type="password"
  [showPasswordRequirements]="true"
  [errors]="{ required: 'Este campo es obligatorio', contrasenaInsegura: 'No cumple requisitos' }"
/>
```

### Features
- **Floating**: Uses `position: absolute`, doesn't push DOM content
- **Arrow**: Visual indicator pointing to the field
- **Password checklist**: Shows ✓/✗ for each requirement:
  - Mínimo 8 caracteres
  - Una letra mayúscula
  - Un número
  - Un carácter especial (.@$!%*?&)

### Direct Usage (standalone)
```html
<app-popover-error
  [message]="'Error message'"
  [showPasswordRequirements]="false"
/>

<app-popover-error
  [showPasswordRequirements]="true"
  [passwordValue]="passwordControl.value"
/>
```

---

## Signals + Reactive Forms Pattern

### The Problem
Angular's `FormControl.valid` is NOT a signal - it's a regular property. Using it inside a `computed()` will NOT trigger reactivity:

```typescript
// ❌ WRONG - computed never re-evaluates
canSave = computed(() => this.myControl.valid && this.otherControl.valid);
```

### The Solution: Mirror Signals
Create signals that mirror the FormControl validity state, updated via `valueChanges`:

```typescript
// ✅ CORRECT - mirror signals pattern
private fieldNameValid = signal(false);
private dataTypeValid = signal(false);

canSave = computed(() => this.fieldNameValid() && this.dataTypeValid());

constructor() {
  // Update mirror signals on value changes
  this.fieldNameControl.valueChanges
    .pipe(takeUntilDestroyed())
    .subscribe(() => this.fieldNameValid.set(this.fieldNameControl.valid));

  this.dataTypeControl.valueChanges
    .pipe(takeUntilDestroyed())
    .subscribe(() => this.dataTypeValid.set(this.dataTypeControl.valid));
}
```

### When to Use
- Modal forms with conditional validation (checkbox enables/disables fields)
- Any `computed()` that depends on FormControl state
- Save button enablement based on form validity

### Alternative for Simple Cases
For simple forms without conditional logic, consider template-driven forms with `[(ngModel)]` + signals directly.

---

## Modal Saving State Pattern

### Overview
Modals that perform async operations (save to backend) should show a saving state with spinner and disabled buttons.

### Components Involved
1. **ModalFooterComponent** - Has `isSaving` input and shows spinner
2. **Modal Component** (e.g., AddFieldModalComponent) - Has `isSaving` signal and `finishSaving()` method
3. **Parent Component** (e.g., FaseLayoutComponent) - Calls `finishSaving()` on success/error

### Implementation Pattern

**Modal Component:**
```typescript
export class AddFieldModalComponent {
  isSaving = signal(false);

  finishSaving(): void {
    this.isSaving.set(false);
  }

  onSave(): void {
    this.isSaving.set(true);
    this.saved.emit(this.formData);
    // Parent will call finishSaving() after API response
  }
}
```

**Parent Component:**
```typescript
export class FaseLayoutComponent {
  addFieldModal = viewChild<AddFieldModalComponent>('addFieldModal');

  onFieldSaved(data: FieldData): void {
    this.fieldService.create(data).subscribe({
      next: () => {
        this.addFieldModal()?.finishSaving();
        this.showModal.set(false);
        this.toast.success({ title: 'Campo creado' });
      },
      error: () => {
        this.addFieldModal()?.finishSaving();
        // ErrorHandlerService already shows toast
      }
    });
  }
}
```

**Template:**
```html
<app-add-field-modal
  #addFieldModal
  (saved)="onFieldSaved($event)"
/>
```

### Saving State Behavior
- Spinner + "Guardando..." text in save button
- Both Cancel and Save buttons disabled
- Backdrop click disabled (modal can't be closed)
- Close (X) button disabled
- State resets via `finishSaving()` regardless of success/error

---

## Form Validation Patterns

### Custom Validators

**Password strength validator:**
```typescript
contrasenaSeguraValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (!value) return null;
    
    const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[.@$!%*?&])[A-Za-z\d.@$!%*?&]{8,}$/;
    return regex.test(value) ? null : { contrasenaInsegura: true };
  };
}
```

**Passwords match validator (group-level):**
```typescript
passwordsMatchValidator(): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;

    if (!password || !confirmPassword) return null;

    if (password !== confirmPassword) {
      group.get('confirmPassword')?.setErrors({ passwordsMismatch: true });
      return { passwordsMismatch: true };
    }
    return null;
  };
}
```

### Error Keys Convention
| Validator | Error Key | Usage |
|-----------|-----------|-------|
| `Validators.required` | `required` | Built-in |
| `Validators.email` | `email` | Built-in |
| `contrasenaSeguraValidator()` | `contrasenaInsegura` | Custom |
| `passwordsMatchValidator()` | `passwordsMismatch` | Custom (group)

## Page Toolbar Components

### PageHeaderComponent (`shared/components/page-header/`)

Container component with `justify-between` layout. Uses content projection with `[left]` and `[right]` attribute selectors.

```html
<app-page-header class="mb-6">
  <app-icon-button left icon="lucideListFilter" />
  <app-icon-button left icon="lucideLayoutGrid" />
  <app-primary-button right label="Nuevo Proyecto" (clicked)="onNuevoProyecto()" />
</app-page-header>
```

### IconButtonComponent (`shared/components/icon-button/`)

Square button (36x36) with centered icon. Used for toolbar actions like filter, grid view, etc. Supports built-in tooltip.

```html
<app-icon-button icon="lucideListFilter" (clicked)="onFilter()" />
<app-icon-button icon="lucideLayoutGrid" tooltip="Cambiar vista" />
<app-icon-button icon="lucideFilter" tooltip="Filtrar" tooltipPosition="bottom" />
```

**Inputs:**
- `icon` (required) - Lucide icon name (e.g., `lucideListFilter`)
- `size` - Icon size in pixels (default: `'20'`)
- `tooltip` - Tooltip text (optional)
- `tooltipPosition` - Tooltip position: `'top'` | `'bottom'` | `'left'` | `'right'` (default: `'top'`)

**Outputs:**
- `clicked` - Emits when button is clicked

### PrimaryButtonComponent (`shared/components/primary-button/`)

Primary action button with icon + label. Orange background with shadow.

```html
<app-primary-button label="Nuevo Proyecto" (clicked)="onCreate()" />
<app-primary-button label="Guardar" icon="lucideSave" (clicked)="onSave()" />
```

**Inputs:**
- `label` (required) - Button text
- `icon` - Lucide icon name (default: `'lucidePlus'`)
- `iconSize` - Icon size in pixels (default: `'18'`)

**Outputs:**
- `clicked` - Emits when button is clicked

---

## HeaderService (`shared/services/header.service.ts`)

Service for managing dynamic header content (title, subtitle). Pages set their header info on `ngOnInit`.

```typescript
export class ProyectosComponent implements OnInit {
  private readonly headerService = inject(HeaderService);

  ngOnInit(): void {
    this.headerService.set({
      title: 'Proyectos',
      subtitle: 'Gestiona y supervisa las mejoras habitacionales activas.'
    });
  }
}
```

---

## Proyectos Feature (`features/proyectos/`)

### Structure
```
features/proyectos/
├── pages/
│   ├── proyectos.component.ts      # Main page with project grid
│   ├── proyectos.component.html
│   └── proyectos.component.scss
├── components/
│   ├── project-card/               # Individual project card
│   │   ├── project-card.component.ts
│   │   ├── project-card.component.html
│   │   └── project-card.component.scss
│   └── index.ts                    # Barrel export
├── utils/
│   ├── proyecto.interface.ts       # Proyecto, Responsable, EstadoProyecto types
│   └── index.ts                    # Barrel export
└── proyectos.routes.ts
```

### Interfaces (`utils/proyecto.interface.ts`)
```typescript
type EstadoProyecto = 'PLANIFICACION' | 'EJECUCION' | 'FINALIZADO' | 'SUSPENDIDO';

interface Responsable {
  nombre: string;
  avatar?: string;
  iniciales?: string;
}

interface Proyecto {
  id: string;
  nombre: string;
  beneficiario: string;
  estado: EstadoProyecto;
  progreso: number;
  ultimaActualizacion: string;
  responsable: Responsable;
}
```

---

## Tooltip Directive (`core/directives/tooltip.directive.ts`)

Reusable tooltip directive with slide-in animation and arrow indicator. Same visual style as sidebar tooltips.

### Usage
```html
<!-- On any element -->
<button appTooltip="Guardar cambios">Save</button>

<!-- With position -->
<button appTooltip="Filtrar" position="bottom">Filter</button>
<div appTooltip="Info" position="left">Hover me</div>

<!-- With custom delay -->
<button appTooltip="Tooltip text" [delay]="500">Slow tooltip</button>
```

### Inputs
| Input | Type | Default | Description |
|-------|------|---------|-------------|
| `appTooltip` | `string` | required | Tooltip text |
| `position` | `'top'` \| `'bottom'` \| `'left'` \| `'right'` | `'top'` | Tooltip position |
| `delay` | `number` | `200` | Delay before showing (ms) |

### Features
- **Arrow**: Visual indicator pointing to the element
- **Animation**: Slide-in from opposite direction with fade
- **Auto-adjust**: Repositions if tooltip would overflow viewport
- **Consistent style**: Dark background (`#111827`), white text, rounded corners

### Integration with IconButtonComponent
`IconButtonComponent` has built-in tooltip support via `tooltip` and `tooltipPosition` inputs:
```html
<app-icon-button icon="lucideFilter" tooltip="Filtrar proyectos" />
```

---

## Modal Microcomponents

### ModalHeaderComponent (`shared/components/modal-header/`)
Reusable header for all modal dialogs. Supports optional icon display.

```html
<!-- Without icon -->
<app-modal-header title="Editar Usuario" (close)="onClose()" />

<!-- With icon -->
<app-modal-header title="Historial de Cambios" icon="lucideHistory" (close)="onClose()" />
<app-modal-header title="Agregar campo" icon="lucidePlus" (close)="onClose()" />
<app-modal-header title="Editar en Pila" icon="lucideLayers" (close)="onClose()" />
```

**Inputs:**
- `title` (required) - Modal title text
- `icon` (optional) - Lucide icon name (e.g., `lucideHistory`, `lucidePlus`)

**Outputs:**
- `close` - Emits when X button is clicked

### ModalFooterComponent (`shared/components/modal-footer/`)
Reusable footer for modal dialogs. Supports two modes: wizard (multi-step) and single button.

```html
<!-- Single button mode (for info/view modals like Historial) -->
<app-modal-footer 
  [singleButton]="true" 
  singleButtonLabel="Cerrar"
  (cancel)="onClose()" 
/>

<!-- Multi-step wizard -->
<app-modal-footer
  [currentStep]="currentStep()"
  [isLastStep]="isLastStep()"
  (cancel)="onClose()"
  (back)="previousStep()"
  (next)="nextStep()"
/>

<!-- With saving state -->
<app-modal-footer
  [currentStep]="1"
  [isLastStep]="true"
  [isSaving]="isSaving()"
  savingLabel="Guardando..."
  (cancel)="onClose()"
  (next)="onSave()"
/>
```

**Inputs:**
- `currentStep` - Current step number (1-indexed)
- `isLastStep` - Whether this is the last step (shows "Guardar" instead of "Siguiente")
- `canContinue` - Enable/disable the next/save button (default: true)
- `isSaving` - When true, shows spinner and disables buttons (default: false)
- `singleButton` - Single button mode, shows only one button aligned right (default: false)
- `cancelLabel` - Custom label for cancel button (default: "Cancelar")
- `backLabel` - Custom label for back button (default: "Atrás")
- `nextLabel` - Custom label for next button (default: "Siguiente")
- `saveLabel` - Custom label for save button (default: "Guardar")
- `savingLabel` - Text to show next to spinner (default: "Guardando...")
- `singleButtonLabel` - Label for single button mode (default: "Cerrar")

**Outputs:**
- `cancel` - Emits when Cancelar is clicked (or single button in singleButton mode)
- `back` - Emits when Atrás is clicked
- `next` - Emits when Siguiente/Guardar is clicked

**Button Behavior:**
| Step | Left Button | Right Button |
|------|-------------|--------------|
| First (step 1) | "Cancelar" | "Siguiente" |
| Middle | "Atrás" | "Siguiente" |
| Last | "Atrás" | "Guardar" |
| Single button mode | - | Custom label |

**Saving State Behavior:**
- Shows inline SVG spinner + savingLabel text
- Disables both Cancel and Save buttons
- Parent modal should also disable backdrop click and close button during save

---

## EditarPilaComponent (`shared/components/editar-pila/`)

3-step wizard modal for bulk editing beneficiaries. Triggered from table toolbar "Editar en pila" menu.

### Steps
1. **Cédulas** - Enter beneficiary IDs (one per line) in textarea
2. **Columna** - Select which column/field to modify
3. **Valor** - Enter the new value + see summary

### Saving State
The component exposes `isSaving` signal and `finishSaving()` method for parent components to manage saving state:

```typescript
// In parent component
editarPilaModal = viewChild<EditarPilaComponent>('editarPilaModal');

onBulkEditSave(data: BulkEditData): void {
  this.service.bulkEdit(data).subscribe({
    next: () => {
      this.editarPilaModal()?.finishSaving();
      this.showEditarPilaModal.set(false);
      this.toast.success({ title: 'Cambios guardados' });
    },
    error: () => {
      this.editarPilaModal()?.finishSaving();
    }
  });
}
```

### Usage
```html
@if (showEditarPilaModal()) {
  <app-editar-pila
    #editarPilaModal
    [columnOptions]="columnOptions()"
    (closed)="showEditarPilaModal.set(false)"
    (saved)="onBulkEditSave($event)"
  />
}
```

### Integration with FaseLayout
The `fase-layout` component connects the table toolbar's `bulkEditRequested` event to show this modal:

```typescript
// fase-layout.component.ts
showEditarPilaModal = signal(false);

columnOptions = computed(() => {
  const headers = this.rawHeaders();
  return headers.map((h) => ({
    value: h.fieldName,
    label: h.fieldName,
  }));
});

onBulkEdit(): void {
  this.showEditarPilaModal.set(true);
}
```

```html
<!-- fase-layout.component.html -->
<app-table-toolbar (bulkEditRequested)="onBulkEdit()" ... />

@if (showEditarPilaModal()) {
  <app-editar-pila
    [columnOptions]="columnOptions()"
    (closed)="showEditarPilaModal.set(false)"
    (saved)="onBulkEditSave($event)"
  />
}
```

---

## AddFieldModalComponent (`shared/components/add-field-modal/`)

Single-step modal for adding custom fields to a project phase. Uses the Signals + Reactive Forms pattern for save button enablement.

### Form Fields
- **Nombre del campo** (required) - Text input for field name
- **Tipo de dato** (required) - Select: TEXTO, NUMERO, FECHA, BOOLEAN
- **¿Este campo define proceso?** - Checkbox that conditionally shows:
  - **Tipo de proceso** (required if checkbox active) - Select: INICIO, ETAPA, FIN
  - **Número de etapa** (required if tipo is ETAPA) - Number input

### Validation Logic
Save button is enabled when:
1. Field name is filled AND data type is selected (basic case)
2. If checkbox is active: also requires process type selected
3. If process type is ETAPA: also requires stage number filled

### Reactivity Pattern
Uses mirror signals to track FormControl validity (see "Signals + Reactive Forms Pattern" section):

```typescript
private fieldNameValid = signal(false);
private dataTypeValid = signal(false);
private processTypeValid = signal(true); // true when checkbox inactive

canContinue = computed(() => {
  const basicValid = this.fieldNameValid() && this.dataTypeValid();
  if (!this.definesProceso()) return basicValid;
  // ... conditional validation
});
```

### Saving State
Exposes `isSaving` signal and `finishSaving()` method:

```typescript
addFieldModal = viewChild<AddFieldModalComponent>('addFieldModal');

onFieldSaved(data: AddFieldData): void {
  this.fieldService.addField(this.proyectoId(), data).subscribe({
    next: () => {
      this.addFieldModal()?.finishSaving();
      this.showAddFieldModal.set(false);
      this.toast.success({ title: 'Campo agregado' });
    },
    error: () => {
      this.addFieldModal()?.finishSaving();
    }
  });
}
```

### Usage
```html
@if (showAddFieldModal()) {
  <app-add-field-modal
    #addFieldModal
    [fase]="currentFase()"
    (closed)="showAddFieldModal.set(false)"
    (saved)="onFieldSaved($event)"
  />
}
```

### Output Data Structure
```typescript
interface AddFieldData {
  fieldName: string;
  dataType: 'TEXTO' | 'NUMERO' | 'FECHA' | 'BOOLEAN';
  definesProceso: boolean;
  processType: 'INICIO' | 'ETAPA' | 'FIN' | null;
  stageNumber: number | null;
}
```

---

## Deployment (Vercel)

The frontend is deployed on Vercel and connects to the backend on Render.

**Environment Configuration:**
- `src/environments/environment.local.ts` -> Used for `ng serve` (localhost)
- `src/environments/environment.ts` -> Used for `npm run build` (production)

**File Replacement:**
`angular.json` is configured to replace `environment.ts` with `environment.local.ts` ONLY in development mode. In production build, it uses `environment.ts` by default.

**Vercel Settings:**
- **Build Command:** `ng build --configuration=production`
- **Output Directory:** `dist/habitat-v2`
- **Root Directory:** `frontend`

---

## Asistente Habitat (`features/asistente-habitat/`)

AI-powered chat assistant that opens as a sidebar drawer from the header. Uses local AI provider with LangChain (tools, RAG) for database access.

### Architecture

The assistant is built as modular components (like puzzle pieces) assembled in a layout:

```
features/asistente-habitat/
├── components/
│   ├── chat-layout/           # Main container (450px sidebar drawer)
│   ├── chat-header/           # Toolbar (new chat, settings, more, close)
│   ├── chat-welcome/          # Welcome screen with Lottie + idea suggestions
│   ├── chat-input/            # Message input with file attachment
│   ├── chat-message-user/     # User message bubble with avatar/initials
│   ├── chat-message-ai/       # AI response bubble (Markdown support)
│   ├── chat-messages/         # Messages container (placeholder)
│   └── index.ts               # Barrel export
├── services/
│   └── asistente.service.ts   # AI communication service (placeholder)
└── utils/
    ├── asistente.interfaces.ts # Types/interfaces (placeholder)
    └── index.ts
```

### Opening the Assistant

The assistant is triggered from the header via a bot icon (`lucideBot`):

```typescript
// layout/components/header/header.component.ts
showAsistente = signal(false);

onAsistenteClick(): void {
  this.showAsistente.set(true);
}
```

```html
<!-- Header template -->
<button (click)="onAsistenteClick()" aria-label="Asistente Habitat">
  <ng-icon name="lucideBot" size="20"></ng-icon>
</button>

<!-- Chat Layout (always in DOM, controlled by isOpen) -->
<app-chat-layout [isOpen]="showAsistente()" (closed)="onCloseAsistente()" />
```

### Sidebar Animations (`shared/animations/sidebar.animations.ts`)

Custom Angular animations for the drawer:

```typescript
// Backdrop fade
@sidebarBackdrop - fade in (200ms) / fade out (150ms)

// Panel slide
@sidebarPanel - slide in from right (300ms) / slide out (200ms)
```

**Usage:**
```typescript
@Component({
  animations: [sidebarBackdropAnimation, sidebarPanelAnimation],
})
export class ChatLayoutComponent {
  isOpen = input<boolean>(false);
}
```

```html
@if (isOpen()) {
  <div @sidebarBackdrop class="chat-backdrop fixed inset-0 bg-slate-900/30 z-40">
    <aside @sidebarPanel class="absolute right-0 top-0 h-full w-[450px] ...">
      <!-- Content -->
    </aside>
  </div>
}
```

**IMPORTANT:** The `@if` must be INSIDE the component (not in the parent) for exit animations to work.

### ChatLayoutComponent

Main container that assembles all pieces:

**Inputs:**
- `isOpen` - Controls visibility with animations

**Outputs:**
- `closed` - Emits when backdrop or close button clicked

**Internal State:**
- `messages` - Array of `ChatMessage` objects
- `hasMessages` - Shows welcome screen when false, messages when true

### ChatWelcomeComponent

Welcome screen shown when no messages exist:

- Lottie animation (`assets/animations/animation-ia.json`)
- Title: "Hola, soy el asistente de Habitat."
- Subtitle: "¿En qué puedo ayudarte hoy?"
- Clickable idea suggestions that emit to parent

**Output:**
- `ideaClicked` - Emits the idea text when clicked

### ChatInputComponent

Message input with file attachment support:

**Features:**
- Text input with Enter to send (Shift+Enter for newline)
- File attachment button (accepts: `.pdf`, `.xlsx`, `.xls`, `.csv`)
- Send button
- Footer: "Markdown supported" | "Press ↵ to send"

**Outputs:**
- `messageSent` - Emits message text
- `fileAttached` - Emits File object

### ChatMessageUserComponent

User message bubble:

- Avatar with user photo or initials fallback
- Uses `UserService` to get user data
- Orange background (`bg-orange-50`)

**Input:**
- `message` - Message text

### ChatMessageAiComponent

AI response bubble:

- White background
- Supports Markdown rendering (placeholder)
- No avatar

**Input:**
- `message` - Message text

### Message Interface

```typescript
interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
```

### Header Toolbar Buttons

All buttons use `TooltipDirective` with `position="bottom"`:

| Button | Icon | Action |
|--------|------|--------|
| New Chat | `lucidePlus` | Reset conversation |
| Settings | `lucideSettings` | Open settings (placeholder) |
| More | `lucideEllipsis` | More options (placeholder) |
| Close | `lucideX` | Close assistant |

### Icons Used

Added to `app.config.ts`:
- `lucideMessageSquarePlus` (not used, kept for reference)
- `lucidePaperclip` - Attach file
- `lucideArrowUp` - Send message
- `lucideType` - Markdown indicator
- `lucideBot` - Header trigger button

### Styling Notes

- Sidebar width: `w-[450px]`
- Backdrop: `bg-slate-900/30` (NO blur)
- User message: `bg-orange-50`
- AI message: `bg-white`
- Buttons: NO `hover:bg-slate-100` (per project convention)

### AI Backend Integration

The assistant communicates with a separate AI backend (`invocrux-labs-ia-tools` on Render):

- **Endpoint:** `POST /api/chat`
- **Request:** `{ message: string, context?: ChatContext }`
- **Response:** `{ response: string }`

The `ChatContext` includes:
- `proyectoId` - Current project UUID
- `proyectoNombre` - Project name for display
- `fase` - Current phase (FORMULACION, EJECUCION, etc.)
- `userId` - Current user ID

---

## Table Manual Save System

The table component supports **optimized manual saving** that only sends modified cells to the backend.

### Architecture

**Why not auto-save or Realtime?**
- Auto-save caused infinite loops when combined with Supabase Realtime
- Realtime couldn't distinguish between user changes and AI changes
- Solution: Manual save with granular change tracking + manual refresh button

### Change Tracking

The table tracks exactly which cells were modified using a `Map`:

```typescript
// Track modified cells: Map<"rowIndex_colKey", { rowId, colKey, newValue, originalValue }>
private modifiedCells = new Map<string, { rowId: string; colKey: string; newValue: any; originalValue: any }>();
```

### How It Works

1. **User edits a cell** → `valueChanges` fires on the FormControl
2. **Compare with original value**:
   - If different → add to `modifiedCells`
   - If same as original → remove from `modifiedCells` (user reverted)
3. **isDirty signal** = `modifiedCells.size > 0`
4. **Save button appears** when `isDirty() && editable()`
5. **On save** → `buildModifiedRows()` creates array with ONLY changed fields:
   ```typescript
   // If user edited "Nombre" in row 5 and "Estado" in row 7:
   [
     { id: "uuid-row-5", "Nombre": "new value" },
     { id: "uuid-row-7", "Estado": "APROBADO" }
   ]
   ```
6. **Backend receives minimal payload** → batch update only affected cells

### Refresh Button

Located in `TableToolbarComponent`, the refresh button allows users to manually reload data (e.g., after AI assistant makes changes).

```html
<app-table-toolbar
  (refreshRequested)="onRefresh()"
/>
```

### Key Methods

| Method | Purpose |
|--------|---------|
| `setupDirtyTracking()` | Subscribe to each FormControl, track changes vs original |
| `buildModifiedRows()` | Build array of only modified rows with only changed fields |
| `reinitializeForm()` | Reset tracking when data reloads |
| `setSaveStatus('success')` | Clear tracking after successful save |

### Performance

| Scenario | Before (all rows) | After (optimized) |
|----------|-------------------|-------------------|
| Edit 2 cells in 100 rows | 100 rows × 24 fields = 2400 cells | 2 cells |
| Backend queries | ~4800 | ~3 (batch) |

---

## Supabase Realtime (Notification Mode)

Supabase Realtime is used in `fase-layout.component.ts` to **detect** changes made by the AI assistant, but NOT to auto-reload (which caused infinite loops).

### Previous Problem

1. User saves changes → Backend updates Supabase
2. Supabase Realtime detects change → Emits event
3. Frontend reloads table → Resets form → Triggers save again
4. **Infinite loop**

### Current Solution: Notification Mode

Instead of auto-reloading, Realtime now activates a **visual indicator** on the refresh button:

```typescript
// fase-layout.component.ts
readonly hasPendingChanges = signal(false);

constructor() {
  effect(() => {
    const change = this.realtimeService.beneficiariosChanged();
    if (change) {
      this.hasPendingChanges.set(true);
    }
  });
}

onRefresh(): void {
  this.hasPendingChanges.set(false);  // Clear indicator
  this.loadBeneficiarios();
}
```

### Visual Indicator

When `hasPendingChanges` is true, the refresh button in `TableToolbarComponent`:
- Changes to primary color (orange)
- Shows a pulsing badge (ping animation)
- Updates tooltip to "Hay cambios nuevos - Click para actualizar"

### Flow

```
AI modifies data → Supabase Realtime detects → hasPendingChanges = true
                                                       ↓
                                              Refresh button pulses orange
                                                       ↓
                                              User clicks refresh → indicator clears
```

### Service: `SupabaseRealtimeService`

Located in `core/services/supabase-realtime.service.ts`:
- `suscribirACambiosBeneficiarios(proyectoId?)` - Subscribe to changes
- `desuscribir()` - Unsubscribe (call in ngOnDestroy)
- `beneficiariosChanged` - Signal that emits when changes detected
