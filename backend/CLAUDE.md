# Backend — Habitat V2

## Stack
Node.js · Express · TypeScript · Prisma · PostgreSQL (Supabase) · Hexagonal Architecture

## Commands
```bash
npm run dev
npx prisma migrate dev
npx prisma db push
npx prisma studio
npm run deploy:cloudrun
```

## Pitfalls no inferibles del código

### ESModules — extensión `.js` obligatoria en imports locales
```typescript
// ❌ Falla en runtime
import { Proyecto } from "../entities/proyecto.entity";
// ✅
import { Proyecto } from "../entities/proyecto.entity.js";
```

### Beneficiarios — sin campos fijos
Los beneficiarios NO tienen columnas propias (ni nombre, ni cédula). TODO es dinámico via `ValorCampoBeneficiario`. El campo identificador (cédula) se detecta por `es_identificador: true` en `CampoPersonalizado`.

### Emails — solo en el controller, no en use cases
El envío de email va en la capa de infraestructura (controller), no en el use case, para mantener el dominio limpio.

### Passwords
Regex requerido: `/^(?=.*[A-Z])(?=.*\d)(?=.*[.@$!%*?&])[A-Za-z\d.@$!%*?&]{8,}$/`
Usuarios de Google tienen `password: null`.

### Cloud Run — Socket.IO
Con `max-instances > 1`, el estado de sockets no se comparte entre instancias. Usar `max-instances=1` hasta implementar Redis adapter.
