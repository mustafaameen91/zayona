# Deploying بورصة زيونة to the VPS

Target: `https://zayone.codility.tech` on a VPS that already runs nginx, pm2 and Node, next to other apps.

```
browser ──https──► nginx ─┬─ /            → Next.js (pm2)        127.0.0.1:3210
                          └─ /sb/{auth,rest,storage}/v1/ → Supabase Kong  127.0.0.1:8210
```

Only nginx faces the internet. The app port and every Supabase port stay on 127.0.0.1.

## 0. Before you start

- **DNS:** an `A` record `zayone.codility.tech` → the VPS IP.
- **Docker and Docker Compose** on the VPS (Supabase runs as containers): `docker compose version`.
- **Ports:** 3210 (app) and 8210 (Supabase API) must be free. Check with `sudo ss -ltnp | grep -E ':3210|:8210'`. If either is taken, choose others and change them in the steps below and in `deploy/nginx-zayone.codility.tech.conf`.
- **Node 20+** (`node -v`).

## 1. Supabase (self-hosted)

```bash
sudo mkdir -p /opt/supabase && sudo chown $USER /opt/supabase && cd /opt/supabase
git clone --depth 1 https://github.com/supabase/supabase src
cp -r src/docker/. . && cp src/docker/.env.example .env
sh ./utils/generate-keys.sh   # writes a fresh JWT_SECRET, ANON_KEY and SERVICE_ROLE_KEY into .env (if your version has it; otherwise follow the self-hosting docs to generate them)
```

Edit `/opt/supabase/.env`:

| Key | Value |
|---|---|
| `POSTGRES_PASSWORD` | a long random password |
| `DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD` | change both (the dashboard is not exposed, but never leave defaults) |
| `SITE_URL` | `https://zayone.codility.tech` |
| `API_EXTERNAL_URL` | `https://zayone.codility.tech/sb` |
| `SUPABASE_PUBLIC_URL` | `https://zayone.codility.tech/sb` |
| `DISABLE_SIGNUP` | `true` (only the partners' accounts, created by script) |
| `ENABLE_EMAIL_AUTOCONFIRM` | `true` |
| `KONG_HTTP_PORT` | `8210` |
| `KONG_HTTPS_PORT` | `8643` |

Edit `/opt/supabase/docker-compose.yml`:

1. **Bind Supabase to localhost.** In the `kong` service, change its `ports` to `"127.0.0.1:${KONG_HTTP_PORT}:8000"` and `"127.0.0.1:${KONG_HTTPS_PORT}:8443"`. In the `supavisor` (pooler) service, prefix its ports with `127.0.0.1:` the same way. Nothing from Supabase should listen on `0.0.0.0`.
2. **Row limit:** under the `rest` service's `environment`, add `PGRST_DB_MAX_ROWS: 10000`. Monthly lists and reports need more than 1,000 rows.
3. **Password length:** under the `auth` service's `environment`, add `GOTRUE_PASSWORD_MIN_LENGTH: 8`.

Start it:

```bash
docker compose up -d
docker compose ps        # all services healthy; the db container is named supabase-db
```

## 2. The app

```bash
sudo mkdir -p /opt/zayona && sudo chown $USER /opt/zayona
git clone https://github.com/mustafaameen91/zayona.git /opt/zayona
cd /opt/zayona
cp .env.example .env.production && chmod 600 .env.production
```

Fill `/opt/zayona/.env.production`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://zayone.codility.tech/sb
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<ANON_KEY from /opt/supabase/.env>
SUPABASE_SECRET_KEY=<SERVICE_ROLE_KEY from /opt/supabase/.env>
NEXT_PUBLIC_VAPID_PUBLIC_KEY=   # npx web-push generate-vapid-keys
VAPID_PRIVATE_KEY=
CRON_SECRET=                    # openssl rand -hex 24
```

Create the database tables, build, and start:

```bash
npm ci
./deploy/migrate.sh             # applies supabase/migrations in order and records each one
npm run build
pm2 start ecosystem.config.cjs  # name: zayona, port 3210 (set ZAYONA_PORT to change it)
pm2 save
pm2 startup                     # once per VPS, if not already done for your other apps
```

## 3. nginx and HTTPS

```bash
sudo cp deploy/nginx-zayone.codility.tech.conf /etc/nginx/sites-available/zayone.codility.tech
sudo ln -s /etc/nginx/sites-available/zayone.codility.tech /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d zayone.codility.tech   # adds the 443 server and the http→https redirect
```

Open `https://zayone.codility.tech`. You should land on the login page.

## 4. Partner accounts

Public sign-up is off. The only way in is this script, which also adds the account to the admin list:

```bash
cd /opt/zayona
node --env-file=.env.production scripts/create-user.mjs partner1@example.com 'a-strong-password' "اسم الشريك الأول"
node --env-file=.env.production scripts/create-user.mjs partner2@example.com 'another-password' "اسم الشريك الثاني"
```

Then sign in. In **الإعدادات**, set the USD rate and the overdue-alert days, and turn on notifications on each phone. On an iPhone, add the app to the home screen first. In **الصناديق**, record the opening balance of each box.

## 5. Daily jobs (crontab -e)

Times below assume the server clock is UTC (Baghdad is UTC+3). Check with `timedatectl`.

```cron
# 09:00 Baghdad: overdue and liquidity push alerts
0 6 * * *  . /opt/zayona/.env.production; curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://zayone.codility.tech/api/cron/daily > /dev/null
# 02:30 Baghdad: backup of the database and uploaded files
30 23 * * * DB_CONTAINER=supabase-db STORAGE_CONTAINER=supabase-storage STORAGE_PATH=/var/lib/storage BACKUP_DIR=/var/backups/zayona /opt/zayona/scripts/backup.sh >> /var/log/zayona-backup.log 2>&1
```

After the first backup has run, check that it can be restored:

```bash
DB_CONTAINER=supabase-db STORAGE_CONTAINER=supabase-storage STORAGE_PATH=/var/lib/storage \
  /opt/zayona/scripts/restore.sh --verify /var/backups/zayona/<latest folder>
```

**Off-server copy:** a backup on the same disk dies with the disk. Install `rclone`, configure an encrypted (`crypt`) remote, and add `BACKUP_REMOTE=<remote>:zayona` to the backup line.

## 6. Updating

```bash
cd /opt/zayona && ./deploy/deploy.sh   # pull, install, migrate, build, pm2 reload
```

## Checklist

- [ ] `https://zayone.codility.tech` shows the login page over HTTPS.
- [ ] `https://zayone.codility.tech/sb/` returns 404 (the Supabase dashboard is not exposed).
- [ ] `sudo ss -ltnp` shows 3210 and 8210 on `127.0.0.1` only.
- [ ] Both partners can sign in, and a test account created outside the script cannot.
- [ ] The cron line returns `{"sent":...}` when run by hand.
- [ ] The first backup exists, and `restore.sh --verify` counts its rows.
- [ ] The production database starts empty: no test data and no `dev@zayona.local` account (those exist only on the development machine).
