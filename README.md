# Education Platform Monorepo

This workspace is organized into 3 separate apps:

- `frontend`: Public website for users/students.
- `backend`: API server and business logic.
- `admin`: Admin dashboard for managing content.

## Quick Start

1. Frontend:
   - `cd frontend`
   - `npm install`
   - Copy `.env.example` to `.env`
   - `npm run dev`
   - Optional SEO sitemap refresh: `npm run sitemap`
2. Backend:
   - `cd backend`
   - `npm install`
   - Copy `.env.example` to `.env`
   - Set `MONGODB_URI` (required, MongoDB only)
   - Configure `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` for admin authentication
   - Optional local fallback only: `ADMIN_PASSWORD` (plain text, not recommended in production)
   - `npm run dev`
3. Admin:
   - `cd admin`
   - `npm install`
   - Copy `.env.example` to `.env`
   - `npm run dev`

## Local API Routing

- Frontend and admin now default to `/api`.
- During local development, Vite proxies `/api` to `http://localhost:5000` automatically.
- Only set `VITE_API_BASE_URL` when the API is on a different origin.
- Optional override for dev proxy target: `VITE_DEV_API_PROXY_TARGET=http://localhost:5000`

## Backend Storage

- Backend is configured for MongoDB-only persistence.
- `MONGODB_URI` is mandatory in `backend/.env`.
- Legacy JSON file storage is removed from runtime.

## Admin Authentication

- Admin login now uses backend API (`POST /api/auth/login`) with JWT.
- Refresh flow endpoints: `POST /api/auth/refresh`, `POST /api/auth/logout`.
- Protected write endpoints (`POST/PUT/DELETE`) in news/pages/navigation/footer/ads require `Authorization: Bearer <token>`.
- Session validation endpoint: `GET /api/auth/me`.
- Login API is rate-limited to reduce brute-force attempts.

## Sitemap Generation

- Frontend sitemap is generated from published backend content.
- Run from `frontend`: `npm run sitemap`
- Optional env overrides:
   - `FRONTEND_SITE_URL` (default: `http://localhost:5173`)
   - `BACKEND_API_URL` (default: `http://localhost:5000/api`)
- `npm run sitemap` now updates both:
   - `frontend/public/sitemap.xml`
   - `frontend/public/robots.txt`
- Production example:
   - `FRONTEND_SITE_URL=https://your-domain.com BACKEND_API_URL=https://api.your-domain.com/api npm run sitemap`

## Week 2 Landing Pages

- Generate 50 high-intent SEO landing pages (exam × state × category) directly in MongoDB:
   - `npm --prefix backend run landing-pages`
- This command creates/updates published pages with SEO title, description, keywords, and content templates.

## Hostinger VPS Deployment

- Recommended setup:
   - Public site on main domain, for example `https://nexto.com`
   - Admin panel on subdomain, for example `https://admin.nexto.com`
   - Backend kept private on local port `5000` and exposed through Nginx as `/api`
- Use the templates in `deployment/hostinger` for PM2 and Nginx.
- Production backend env should set:
   - `NODE_ENV=production`
   - `PORT=5000`
   - `FRONTEND_URL=https://nexto.com`
   - `ADMIN_URL=https://admin.nexto.com`
   - `CORS_ORIGINS=https://nexto.com,https://www.nexto.com,https://admin.nexto.com`
   - `TRUST_PROXY_HOPS=1`
   - `SERVER_PUBLIC_URL=https://nexto.com/api`
- Frontend/admin production env usually does not need a custom API URL when Nginx proxies `/api`. Keep `VITE_API_BASE_URL=/api`.
- After building frontend/admin, configure Nginx SPA fallback with `try_files $uri $uri/ /index.html`.
