# Hostinger VPS Deployment

This project is now prepared for a standard Node.js + Nginx + PM2 deployment on a Hostinger VPS.

## Recommended topology

- Public site: `https://nexto.com`
- Admin panel: `https://admin.nexto.com`
- Backend process: `http://127.0.0.1:5000`
- Nginx reverse proxy: exposes backend as `/api` for both frontend and admin

## 1. Server packages

```bash
sudo apt update
sudo apt install -y nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

## 2. Project path

```bash
sudo mkdir -p /var/www/nexto
sudo chown -R $USER:$USER /var/www/nexto
cd /var/www/nexto
git clone <your-repository-url> .
```

## 3. Backend env

```bash
cp backend/.env.production.example backend/.env
nano backend/.env
```

Required values:

- `MONGODB_URI`
- `JWT_SECRET`
- `REFRESH_TOKEN_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH`
- `FRONTEND_URL`
- `ADMIN_URL`
- `CORS_ORIGINS`

## 4. Frontend and admin env

```bash
cp frontend/.env.production.example frontend/.env
cp admin/.env.production.example admin/.env
```

If Nginx is proxying `/api`, keep `VITE_API_BASE_URL=/api`.

## 5. Install and build

```bash
npm --prefix backend install
npm --prefix frontend install
npm --prefix admin install
npm --prefix frontend run build
npm --prefix admin run build
```

Optional sitemap generation after backend is reachable:

```bash
cd /var/www/nexto/frontend
FRONTEND_SITE_URL=https://nexto.com BACKEND_API_URL=https://nexto.com/api npm run sitemap
```

## 6. Start backend with PM2

```bash
cd /var/www/nexto
pm2 start deployment/hostinger/ecosystem.config.cjs
pm2 save
pm2 startup
```

Health check:

```bash
curl http://127.0.0.1:5000/api/health
```

## 7. Nginx setup

```bash
sudo cp deployment/hostinger/nginx-nexto.conf.example /etc/nginx/sites-available/nexto.conf
sudo nano /etc/nginx/sites-available/nexto.conf
```

Replace these values before enabling:

- `nexto.com`
- `www.nexto.com`
- `admin.nexto.com`
- `/var/www/nexto/frontend/dist`
- `/var/www/nexto/admin/dist`

Enable site:

```bash
sudo ln -s /etc/nginx/sites-available/nexto.conf /etc/nginx/sites-enabled/nexto.conf
sudo nginx -t
sudo systemctl reload nginx
```

## 8. SSL

If your VPS has Certbot available:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d nexto.com -d www.nexto.com -d admin.nexto.com
```

## 9. Update deploy flow

```bash
cd /var/www/nexto
git pull
npm --prefix backend install
npm --prefix frontend install
npm --prefix admin install
npm --prefix frontend run build
npm --prefix admin run build
pm2 restart nexto-backend
```

## Notes

- Frontend and admin both use `/api` by default, so production routing stays simple.
- Backend now supports comma-separated `CORS_ORIGINS` and proxy-aware IP handling through `TRUST_PROXY_HOPS`.
- Keep MongoDB on Atlas or another managed MongoDB service; this backend expects MongoDB only.
