1# Education Platform Monorepo

This workspace is organized into 3 separate apps:

- `frontend`: Public website for users/students.
- `backend`: API server and business logic.
- `admin`: Admin dashboard for managing content.

## Quick Start

1. Frontend:
   - `cd frontend`
   - `npm install`
   - `npm run dev`
2. Backend:
   - `cd backend`
   - `npm install`
   - Copy `.env.example` to `.env`
   - Set `MONGODB_URI` (required, MongoDB only)
   - `npm run dev`
3. Admin:
   - `cd admin`
   - `npm install`
   - `npm run dev`

## Backend Storage

- Backend is configured for MongoDB-only persistence.
- `MONGODB_URI` is mandatory in `backend/.env`.
- Legacy JSON file storage is removed from runtime.
