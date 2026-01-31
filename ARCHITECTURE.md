# Architecture Document - Habitat V2

## 1. Project Overview

**Habitat V2** is a housing improvement management system designed to track and manage housing projects and their beneficiaries. The application is built with a modern, scalable architecture that prioritizes clarity, maintainability, and ease of onboarding for new developers.

---

## 2. Technology Stack

### Frontend
- **Framework:** Angular 17+
- **Styling:** Tailwind CSS
- **State Management:** RxJS + Angular Services
- **HTTP Client:** Angular HttpClientModule
- **Testing:** Playwright (E2E), Jasmine (Unit)

### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **ORM:** Prisma
- **Authentication:** JWT (JSON Web Tokens)
- **Database Driver:** PostgreSQL
- **Testing:** Jest, Supertest

### Database
- **System:** PostgreSQL
- **Provider:** Supabase (managed PostgreSQL)
- **Migrations:** Prisma Migrate

### Hosting
- **Frontend:** Vercel or Netlify
- **Backend:** Render or Railway
- **Database:** Supabase (free tier)
- **Version Control:** GitHub (private repository)

---

## 3. Architecture Decisions & Rationale

### Why Express.js over NestJS?
- **Faster MVP development** - Less boilerplate, more focus on features
- **Team familiarity** - Easier onboarding for developers with Node.js background
- **Lightweight** - No unnecessary overhead for current project scope
- **Decision trade-off:** NestJS would be considered for Phase 2 if project complexity increases

### Why Prisma ORM?
- **Type-safe queries** - Works seamlessly with TypeScript
- **Auto-generated migrations** - No manual SQL writing
- **Developer experience** - Introspection allows easy schema updates
- **Readability** - Other developers understand the code without SQL expertise
- **Alternative considered:** TypeORM (rejected due to steeper learning curve)

### Why PostgreSQL + Supabase?
- **Production-ready** - Battle-tested relational database
- **Free tier** - Sufficient for MVP phase
- **Managed service** - No DevOps overhead
- **Scalability** - Can handle growth without code changes
- **Alternative considered:** Firebase (rejected after V1 experience - lacks transparency)

### Why Angular?
- **Team expertise** - Already familiar with framework
- **Fast development** - Build features quickly
- **Professional portfolio** - Shows enterprise framework experience
- **Trade-off:** React is more in-demand, but learning curve would delay MVP

### Why JWT Authentication?
- **Stateless** - No session storage needed
- **Scalable** - Works with multiple backend instances
- **Standard** - Industry-accepted security approach
- **Flexible** - Can be used across frontend and mobile apps

---

## 4. System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     CLIENT LAYER                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Angular Application (Tailwind CSS)                  │   │
│  │  - Components, Services, Guards, Interceptors       │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────┘
                             │ HTTP/REST API
                             │
┌────────────────────────────▼────────────────────────────────┐
│                    API LAYER                                 │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Express.js Server                                  │   │
│  │  - Routes, Controllers, Middleware, Error Handling  │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Authentication (JWT)                               │   │
│  │  - Login, Token Verification, Role-based Access    │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────────────────────┬────────────────────────────────┘
                             │ SQL Queries
                             │
┌────────────────────────────▼────────────────────────────────┐
│                    DATA LAYER                                │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Prisma ORM                                         │   │
│  │  - Schema Definition, Type-safe Queries             │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  PostgreSQL Database (Supabase)                     │   │
│  │  - usuario, proyecto, beneficiario tables           │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 5. Project Structure

### Backend Structure
```
backend/
├── src/
│   ├── config/           # Configuration files (database, env)
│   ├── controllers/       # Request handlers
│   ├── routes/           # API route definitions
│   ├── services/         # Business logic
│   ├── middleware/       # Auth, validation, error handling
│   ├── utils/            # Helper functions
│   └── app.ts            # Express app initialization
├── prisma/
│   ├── schema.prisma     # Database schema definition
│   └── migrations/       # Database migration files
├── tests/                # Unit and integration tests
├── .env.example          # Environment variables template
├── package.json
└── tsconfig.json
```

### Frontend Structure
```
frontend/
├── src/
│   ├── app/
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Page components (routing)
│   │   ├── services/     # HTTP services, API calls
│   │   ├── guards/       # Route guards (auth)
│   │   ├── models/       # TypeScript interfaces
│   │   └── app.module.ts # Root module
│   ├── assets/           # Images, icons, fonts
│   ├── styles/           # Global styles, Tailwind config
│   └── main.ts           # Bootstrap
├── tailwind.config.js    # Tailwind CSS configuration
├── angular.json          # Angular CLI configuration
└── tsconfig.json
```

---

## 6. Data Flow

### User Registration/Login Flow
```
1. User submits email + password (Frontend)
   ↓
2. Angular Service sends POST request to /api/auth/register
   ↓
3. Express receives request, validates input
   ↓
4. Hash password with bcrypt
   ↓
5. Prisma creates user record in PostgreSQL
   ↓
6. Generate JWT token
   ↓
7. Return token to frontend
   ↓
8. Angular stores token in localStorage
   ↓
9. Subsequent requests include JWT in Authorization header
```

### Project CRUD Flow
```
1. User requests projects (GET /api/proyectos)
   ↓
2. Express middleware verifies JWT token
   ↓
3. Controller extracts user ID from token
   ↓
4. Prisma queries database for user's projects
   ↓
5. Express returns JSON response
   ↓
6. Angular receives data and renders in component
```

---

## 7. Security Considerations

### Authentication & Authorization
- ✅ JWT tokens for stateless authentication
- ✅ Bcrypt for password hashing (never store plain text)
- ✅ Role-based access control (admin, supervisor, user)
- ✅ Token expiration (refresh token strategy - Phase 2)

### API Security
- ✅ CORS configuration (only allow frontend origin)
- ✅ Input validation on all endpoints
- ✅ SQL injection prevention via Prisma ORM
- ✅ Rate limiting (Phase 2)
- ✅ HTTPS enforcement (production only)

### Environment Variables
- ✅ Never commit `.env` file to repository
- ✅ Use `.env.example` template
- ✅ Database credentials stored securely in Supabase

---

## 8. API Endpoints (Phase 1 MVP)

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Proyectos
- `GET /api/proyectos` - List all projects
- `POST /api/proyectos` - Create new project
- `GET /api/proyectos/:id` - Get project details
- `PUT /api/proyectos/:id` - Update project
- `DELETE /api/proyectos/:id` - Delete project

### Beneficiarios
- `GET /api/proyectos/:id/beneficiarios` - List beneficiaries by project
- `POST /api/proyectos/:id/beneficiarios` - Add beneficiary to project
- `GET /api/beneficiarios/:id` - Get beneficiary details
- `PUT /api/beneficiarios/:id` - Update beneficiary
- `DELETE /api/beneficiarios/:id` - Delete beneficiary

### Usuarios (Admin only)
- `GET /api/usuarios` - List all users
- `POST /api/usuarios` - Create new user
- `PUT /api/usuarios/:id` - Update user
- `DELETE /api/usuarios/:id` - Delete user

---

## 9. Error Handling Strategy

### Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Email is required",
    "details": { "field": "email" }
  }
}
```

### Error Codes
- `VALIDATION_ERROR` - Input validation failed
- `UNAUTHORIZED` - Missing/invalid JWT token
- `FORBIDDEN` - User lacks permission
- `NOT_FOUND` - Resource doesn't exist
- `INTERNAL_SERVER_ERROR` - Unexpected server error
- `CONFLICT` - Resource already exists (e.g., duplicate email)

---

## 10. Development Workflow

### Git Workflow
1. Create feature branch: `git checkout -b feature/feature-name`
2. Make changes and commit with clear messages
3. Push to GitHub: `git push origin feature/feature-name`
4. Create Pull Request with description
5. Code review by team member (future)
6. Merge to main after approval

### Commit Message Format
```
type(scope): short description

Longer explanation if needed.

type: feat, fix, docs, style, refactor, test
scope: auth, proyectos, beneficiarios, etc.
```

### Environment Variables Setup
```bash
# Backend .env
DATABASE_URL=postgresql://...
JWT_SECRET=your-secret-key
NODE_ENV=development

# Frontend environment.ts
API_URL=http://localhost:3000/api
```

---

## 11. Deployment Strategy

### Development
- Local development with hot reload
- Test with Postman/Insomnia before frontend integration

### Staging (Phase 2)
- Deploy to staging environment
- Run automated tests
- Manual QA testing

### Production
- Deploy backend to Render/Railway
- Deploy frontend to Vercel/Netlify
- Database: Supabase (managed)
- Monitor errors and performance

---

## 12. Future Considerations (Phase 2+)

- [ ] Refresh token mechanism
- [ ] Rate limiting and API throttling
- [ ] File uploads for project photos
- [ ] Email notifications
- [ ] Advanced filtering and search
- [ ] Dashboard with analytics
- [ ] Mobile app (React Native)
- [ ] Audit logging
- [ ] Two-factor authentication
- [ ] API documentation (Swagger/OpenAPI)

---

## 13. Getting Started

See `README.md` and specific setup guides for:
- Backend setup: `BACKEND_SETUP.md`
- Frontend setup: `FRONTEND_SETUP.md`
- Database setup: `DATABASE_SCHEMA.md`

---

## 14. References & Resources

- [Express.js Documentation](https://expressjs.com/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [Angular Documentation](https://angular.io/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [JWT Best Practices](https://tools.ietf.org/html/rfc7519)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

**Document Version:** 1.0  
**Last Updated:** 2026-01-31  
**Author:** Habitat V2 Team
