# Frontend — Habitat V2

## Stack
Angular 19 · Standalone components · TypeScript strict · Tailwind CSS v3 · Karma/Jasmine

## Commands
```bash
npm start
npm test -- --watch=false --browsers=ChromeHeadless
npm test -- --watch=false --browsers=ChromeHeadless --code-coverage
npm run build
```

## Pitfalls no inferibles del código

### Tailwind — NO usar sintaxis `/` en bindings de clase
```html
<!-- ❌ Rompe el parser de Angular -->
<div [class.bg-red-50/50]="condition">
<!-- ✅ -->
<div [class]="getClasses()">
```

### Iconos — `@ng-icons/lucide`, NO `lucide-angular`
- Todos los iconos se registran en `app.config.ts` — los componentes solo importan `NgIcon`
- Nombres difieren del sitio de Lucide: `lucideCircleAlert` no `lucideAlertCircle`
- Tailwind v3 fijo — v4 tiene incompatibilidades, no actualizar

### Signals + FormControl — mirror signals
`FormControl.valid` no es signal. Actualizar via `valueChanges + takeUntilDestroyed`:
```typescript
private nameValid = signal(false);
constructor() {
  this.nameControl.valueChanges
    .pipe(takeUntilDestroyed())
    .subscribe(() => this.nameValid.set(this.nameControl.valid));
}
```

### Animaciones de modales
Usar `@backdrop` / `@modalContent` de `shared/animations/modal.animations.ts` — NO clases Tailwind. El `@if` elimina el DOM inmediatamente; Angular Animations espera la animación de salida.

### Inputs de formulario — usar `app-form-field`
NO crear `<input>` manuales con validación propia. Usar `FormFieldComponent` (`app-form-field`) que ya integra `PopoverErrorComponent` para errores:
```html
<app-form-field
  [control]="nameControl"
  label="Nombre"
  placeholder="Ej: Mi tabla"
  [errors]="{ required: 'Campo obligatorio.', minlength: 'Mínimo 3 caracteres.' }"
/>
```

### Loading — usar `app-loading-state` con Lottie
NO usar texto plano como "Cargando...". Usar `LoadingStateComponent` con animación Lottie:
```html
<div class="relative min-h-[200px]">
  <app-loading-state
    title="Cargando datos"
    subtitle="Obteniendo información..."
    animationPath="assets/animations/loading-habitat.json"
    size="sm"
  />
</div>
```

### Collapse/expand — acordeón CSS, NO `@if`
`@if` elimina el DOM de golpe y causa saltos bruscos. Usar `grid-template-rows` para transiciones suaves:
```html
<div class="accordion" [class.accordion--collapsed]="isCollapsed()">
  <div class="accordion__content">
    <!-- contenido colapsable -->
  </div>
</div>
```
```scss
.accordion {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows 250ms ease;
}
.accordion--collapsed { grid-template-rows: 0fr; }
.accordion__content { overflow: hidden; }
```

### Supabase Realtime
Auto-reload + Realtime causa loops infinitos. Usar modo notificación: Realtime activa un badge visual, el usuario refresca manualmente.

## Testing
- Suite verde actual: **241 tests**
- Patrón: `overrideComponent` + `jasmine.createSpyObj`, no DOM snapshots
