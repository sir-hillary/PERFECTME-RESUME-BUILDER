# PerfectMe Resume Builder

[**Try PerfectMe**](https://perfectme-resume-builder-5mos.onrender.com) · [API health](https://perfectme-resume-builder-5mos.onrender.com/api/health) · [Deployment configuration](render.yaml)

Build a resume, tailor a copy for each application, and export a PDF or share a link. PerfectMe runs on desktop and mobile browsers.

## Using PerfectMe

1. Choose **Editorial**, **Meridian**, **Forma**, or **Atelier**. You can switch designs without retyping your details.
2. Edit your sections alongside a live preview. Adjust page size, spacing, and section order. **Review** flags missing details.
3. Private drafts autosave. Use **Duplicate** on the dashboard to tailor a private copy to another role.
4. Choose **Print PDF** and save as PDF in your browser. Check page breaks before sending.
5. If you share a resume, anyone with its link can view it. Save edits to update the public version. Switching back to private revokes the link.

The free Render service may take a moment to start after inactivity. Email verification and password resets are disabled on the live site, so keep your password safe. AI assistance is available only in local development.

## Run locally

Install Node.js 24 and Docker Compose v2 or newer. From the repository root, run the following commands.

```sh
npm --prefix server ci
npm --prefix client ci
bash scripts/dev.sh
```

Open [localhost:5173](http://localhost:5173). Vite proxies `/api` to Express at `127.0.0.1:3417`. The [startup script](scripts/dev.sh) creates `server/.env` on first use. Without SMTP credentials, the development API prints verification and password reset codes to its terminal.

[Docker Compose](compose.yaml) runs MongoDB 8 on `127.0.0.1:27028` and persists data in a named volume. This local database has no password. Use it only on a trusted development machine.

Stop the app with Ctrl+C and the database with `docker compose stop`. Restart both with `bash scripts/dev.sh`. Localhost sharing links only work locally.

## Run checks

Start Docker MongoDB before running the API tests. The tests use a temporary database and remove it on completion.

```sh
docker compose up -d --wait
npm --prefix client run lint
npm --prefix client run build
npm --prefix server test
```

## Deployment on Render and MongoDB Atlas

The [Render Blueprint](render.yaml) deploys the `main` branch after [GitHub checks](.github/workflows/checks.yml) pass. One Node.js 24 service in Frankfurt serves both the React build and the Express API over HTTPS. The live database is a separate MongoDB Atlas cluster in Frankfurt.

| Setting | Configuration |
| --- | --- |
| Frontend | Build `client/dist` with Vite. Leave `VITE_BACKEND_URL` unset for same-origin API calls. |
| Server | Start with `npm --prefix server start`. Use the port assigned by Render. |
| Readiness | `GET /api/health` returns HTTP 200 and `{"ready":true}` when MongoDB is connected. |
| Database | Set `MONGODB_URI` in Render using an Atlas SRV URI with `/perfectme` before the query string. Grant the app user `readWrite` only on that database. |
| Network | Allow the Render service’s outbound IP ranges in the Atlas project access list. Review these entries if you move regions. |
| Authentication | Render generates `JWT_SECRET`. For a separate installation, generate a unique secret with `openssl rand -hex 48`. |
| Origin | The server uses `RENDER_EXTERNAL_URL` by default. For a custom domain, set `APP_ORIGIN` to the exact HTTPS origin without a trailing slash. |
| Email | `VITE_EMAIL_ENABLED=false` disables verification and password recovery in both the frontend and API. |
| AI | The production API does not mount the writing routes. No external AI provider is configured. |

Keep credentials in Render’s environment settings. Never commit secrets or copy the development environment into production. See [server/.env.example](server/.env.example) for variable names.

To enable email, configure `SMTP_USER`, `SMTP_PASS` and a verified `SENDER_EMAIL` in Render. The Blueprint uses Brevo on port 2525 with STARTTLS. Set `VITE_EMAIL_ENABLED` to `"true"` in the Blueprint and rebuild so the build and runtime flags match. Test verification and password reset delivery.

After deploying, check readiness, refresh a nested route, sign in, save a resume and confirm it persists across sessions. Test sharing and revocation with fictional data. Rate limits are per instance. Use a shared limiter before scaling horizontally. Retain a tested database backup and the previous release for rollback.

## Optional local summary assistance

Under **Summary → Explore AI options**, choose a mode and review the exact text. Only **Allow once & rewrite** starts generation. Each click authorizes one rewrite of that summary using the selected instruction. The app sends no other resume fields to Ollama. No cloud fallback or automatic retries are configured. Stop, discard or apply the suggestion. Applying it counts as an edit and follows the usual autosave rules.

To restart Ollama locally with the installed qwen2.5-coder:3b model, use a separate terminal.

```sh
OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 OLLAMA_NUM_PARALLEL=1 ollama serve
```

The API asks Ollama to unload the model after each generation. The first response may take a few seconds longer. All manual features work without Ollama.

Run `node server/tests/writing.mjs --allow-local-rewrite` only when you want one live test with synthetic text. It also checks unauthenticated requests, invalid consent and replay protection. Request IDs are held in memory for ten minutes per server process.
