# Habitat V2 - Product Requirements Document

## Overview
Habitat V2 is a web application for managing housing improvement projects and beneficiaries. It allows users to track projects through different phases (Formulacion, Ejecucion, Facturacion) and manage beneficiary data.

## Core Features

### 1. Authentication
- **Login**: Users can login with email/password or Google OAuth
- **Registration**: New users can register with email, password, and personal information
- **Password Reset**: Users can request password reset via email

### 2. Dashboard (Home)
- View project metrics and statistics
- View recent activity timeline
- View alerts and pending items

### 3. Projects Management
- View all projects in card grid layout
- Create new projects
- Import beneficiaries from Excel/CSV files

### 4. Beneficiaries Management (Fases)
- View beneficiaries in editable data table
- Edit cell values inline with manual save
- Bulk edit multiple beneficiaries (Editar en pila)
- Add custom fields to phases
- Change beneficiary phase
- Filter and search records
- View beneficiary history

### 5. AI Assistant
- Chat interface for help with tasks
- File attachment support (PDF, Excel, CSV)
- Context-aware responses based on current project/phase

## User Roles
- Admin: Full access to all features
- User: Limited access based on permissions

## Technical Requirements
- Angular 19 with standalone components
- TypeScript with strict mode
- Tailwind CSS for styling
- JWT-based authentication
- PostgreSQL database via Prisma ORM
