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

### Supabase Realtime
Auto-reload + Realtime causa loops infinitos. Usar modo notificación: Realtime activa un badge visual, el usuario refresca manualmente.

## Testing
- Suite verde actual: **206 tests**
- Patrón: `overrideComponent` + `jasmine.createSpyObj`, no DOM snapshots
