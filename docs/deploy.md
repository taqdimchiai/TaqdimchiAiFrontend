# Deploy: foydalanuvchiga sezdirmay

Sayt statik SPA: `npm run build` → `dist/`. Serverda nginx uni beradi va `/api`
ni backendga uzatadi (bitta origin, CORS kerak emas). Trello #342.

## Qanday ishlaydi

`.github/workflows/ci.yml`:

| Job      | Qachon                            | Nima qiladi                                                                                                                           |
| -------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `check`  | har push va PR                    | typecheck → lint → test → build (`VITE_APP_VERSION` = commit sha); `main` da `dist/` artefakt boʻladi                                 |
| `deploy` | `main` ga push, `check` dan keyin | oʻsha artefaktni `releases/<vaqt>-<sha7>/` ga `rsync` qiladi → `release.sh activate` → smoke test → xato boʻlsa `release.sh rollback` |

Foydalanuvchi uchun nima uchun sezilmaydi:

1. **Atomik almashinuv.** Yuklash paytida `current` eski relizga qaraydi;
   oxirida symlink bitta `rename` bilan almashadi. Yarim koʻchirilgan papka
   hech qachon berilmaydi; `nginx -s reload` kerak emas.
2. **Eski assetlar qoladi.** `release.sh` joriy relizning `assets/` ini yangisiga
   qoʻshadi (14 kundan eskisi oʻchadi). Ochiq turgan eski tab oʻz chunkʼlarini topadi.
3. **Kesh.** `assets/*` — `immutable` (xeshli nom); `index.html` va `version.json` —
   `no-cache`, shuning uchun yangi versiya darhol yetadi.
4. **Ochiq tab yangilanadi** (`src/lib/app-version.ts`): har 10 daqiqada va tab
   qaytganda `version.json` ni tekshiradi; versiya boshqa boʻlsa, foydalanuvchi
   **keyingi sahifaga oʻtganda** jim yangilanadi (yozib turgan forma ustida emas,
   har versiya uchun bir marta). Chunk baribir topilmasa (`vite:preloadError`) —
   bir marta yangilanadi.

## Serverda bir marta

```bash
# 1. Deploy foydalanuvchisi va papka (rsync kerak)
sudo apt install -y rsync
sudo adduser --disabled-password deploy
sudo mkdir -p /var/www/taqdimchi-web && sudo chown deploy: /var/www/taqdimchi-web

# 2. CI kaliti: lokal mashinada `ssh-keygen -t ed25519 -f taqdimchi-web-deploy -N ''`,
#    .pub qismini serverda ~deploy/.ssh/authorized_keys ga qoʻying.

# 3. nginx: deploy/nginx.conf → /etc/nginx/sites-available/app.taqdimchi.uz, keyin certbot (TLS) va
sudo nginx -t && sudo systemctl reload nginx
```

nginx foydalanuvchisi (`www-data`) `/var/www/taqdimchi-web` ni oʻqiy olishi kerak
(papkalar `755`, fayllar `644` — `rsync -a` CIʼdagi huquqlarni saqlaydi).

Backend `.env` da: `WLCM_WEB_RETURN_URL=https://app.taqdimchi.uz/balans/tolov`. Sayt va API
bitta domenda boʻlsa `WEB_ORIGINS` kerak emas.

## GitHub (Settings → Secrets and variables → Actions)

Backend reposidagidek: har nom Variables yoki Secrets dan oʻqiladi; kalit — faqat secret.

| Nom                  | Turi     | Misol                                         |
| -------------------- | -------- | --------------------------------------------- |
| `DEPLOY_HOST`        | variable | server IP yoki domeni                         |
| `DEPLOY_USER`        | variable | `deploy`                                      |
| `DEPLOY_PATH`        | variable | `/var/www/taqdimchi-web`                      |
| `DEPLOY_PORT`        | variable | ixtiyoriy, `22`                               |
| `SITE_URL`           | variable | `https://app.taqdimchi.uz` — smoke test uchun |
| `DEPLOY_SSH_KEY`     | secret   | yopiq kalit (butun fayl)                      |
| `DEPLOY_KNOWN_HOSTS` | secret   | ixtiyoriy, `ssh-keyscan <host>` natijasi      |

`DEPLOY_HOST` boʻsh boʻlsa deploy oʻtkazib yuboriladi (faqat tekshiruv). `deploy`
job `production` environmentʼida: deploy odam tasdigʻini kutsin desangiz, u yerga
required reviewer qoʻshing.

## Qoʻlda

```bash
cd /var/www/taqdimchi-web
sh release.sh list                 # relizlar, joriysi *
sh release.sh rollback             # oldingisiga qaytish
sh release.sh rollback <reliz>     # aniq relizga
```

Oxirgi 5 ta reliz saqlanadi (`KEEP_RELEASES`), assetlar 14 kun (`ASSET_DAYS`).

## Deploy tartibi

Yangi endpointga tayangan sayt versiyasi **backend deploydan keyin** chiqadi.
Yaxshisi — backend oʻzgarishi orqaga mos boʻlsin (avval qoʻshiladi, eskisi keyingi
relizda olib tashlanadi), shunda tartib muhim emas.
