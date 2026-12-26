# Despliegue de tienda-ana-admin

Panel administrativo publicado en **https://admin.boutiqueana.com.pe**. Cada push a `main` ejecuta
`.github/workflows/deploy.yml`: instala, pasa lint, tests y build, sube `dist/` por rsync/SSH a
`$DEPLOY_PATH/releases/<commit>`, apunta el enlace `current` a esa versión, recarga pm2 y verifica con `curl`.
Si la verificación falla, vuelve a la versión anterior. Se conservan las 3 últimas releases.

## Suposiciones a confirmar

| Qué            | Valor por defecto                     | Dónde cambiarlo                                                       |
| -------------- | ------------------------------------- | --------------------------------------------------------------------- |
| Dominio        | `admin.boutiqueana.com.pe`            | variable del repo `APP_HOSTS` (lista separada por comas)              |
| Puerto         | `4005` (sitio público 4003, API 4004) | variable del repo `APP_PORT` y el `proxy_pass` de nginx               |
| Ruta en el VPS | `/var/www/admin.boutiqueana.com.pe`   | variable del repo `DEPLOY_PATH`                                       |
| Node en el VPS | `~/.nvm/versions/node/v22.24.0/bin`   | `export PATH=...` dentro de `deploy.yml` (igual que el sitio público) |

## Pasos manuales (una sola vez)

1. **DNS**: registro `A` (y `AAAA` si aplica) `admin` → IP del VPS.
2. **Carpetas** con dueño el usuario de despliegue:
   ```bash
   sudo mkdir -p /var/www/admin.boutiqueana.com.pe/releases
   sudo chown -R "$DEPLOY_USER": /var/www/admin.boutiqueana.com.pe
   ```
3. **Node 22 y pm2** para ese usuario (`nvm install 22.24.0 && npm i -g pm2`). Para arrancar pm2 al reiniciar el servidor:
   `pm2 startup` y ejecutar el comando que imprime.
4. **nginx** (`/etc/nginx/sites-available/admin.boutiqueana.com.pe`):
   ```nginx
   server {
       listen 80;
       server_name admin.boutiqueana.com.pe;

       location / {
           proxy_pass http://127.0.0.1:4005;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
   Luego `sudo ln -s` a `sites-enabled`, `sudo nginx -t && sudo systemctl reload nginx` y
   `sudo certbot --nginx -d admin.boutiqueana.com.pe` para el HTTPS. Después de certbot, añade al bloque `server` de 443:
   ```nginx
   add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
   add_header X-Content-Type-Options "nosniff" always;
   add_header X-Frame-Options "DENY" always;
   add_header Referrer-Policy "strict-origin-when-cross-origin" always;
   add_header X-Robots-Tag "noindex, nofollow" always;
   ```
5. **Limitar intentos de login** (en el nginx de la API, `api.boutiqueana.com.pe`, no en este sitio):
   ```nginx
   # en http { }
   limit_req_zone $binary_remote_addr zone=auth:10m rate=5r/m;
   # en el server de la API
   location /api/v1/auth/ {
       limit_req zone=auth burst=5 nodelay;
       proxy_pass http://127.0.0.1:4004;
   }
   ```
6. **Secretos del repo** (Settings → Secrets → Actions): `SSH_KEY` (clave privada del usuario de despliegue),
   `VPS_HOST` y `SSH_USER`. La clave pública va en `~/.ssh/authorized_keys` del VPS.
7. **Variables opcionales** (Settings → Variables → Actions): `DEPLOY_PATH`, `APP_PORT`, `APP_HOSTS`.
8. **Backend**: añade `https://admin.boutiqueana.com.pe` a `CORS_ALLOWED_ORIGINS` en el env de la API y reinicia el servicio.
   Sin esto el navegador bloqueará las llamadas del panel.

## Operación

- Estado: `pm2 status tienda-ana-admin` · logs: `pm2 logs tienda-ana-admin`.
- Release activa: `readlink -f /var/www/admin.boutiqueana.com.pe/current`.
- Volver a mano a una versión anterior:
  ```bash
  cd /var/www/admin.boutiqueana.com.pe
  ln -sfn "$PWD/releases/<commit>" current.tmp && mv -T current.tmp current
  pm2 startOrReload ecosystem.config.cjs --update-env
  ```
- El servidor Express solo entrega archivos estáticos (el panel se renderiza en el navegador). Rechaza cualquier `Host`
  que no esté en `NG_ALLOWED_HOSTS`, que sale de `APP_HOSTS`.
