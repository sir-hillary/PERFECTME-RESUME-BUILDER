# PerfectMe Resume Builder

Use Node 24 and Docker Compose v2 or newer. Run these commands from the repository root after cloning.

```sh
npm --prefix server ci
npm --prefix client ci
bash scripts/dev.sh
```

For subsequent starts run only `bash scripts/dev.sh`. Visit http://localhost:5173 and create an account. Vite proxies /api to 127.0.0.1:3417. The script creates server/.env on first use. Without SMTP credentials, verification and password reset codes appear in the API terminal in development. For Brevo SMTP configure SMTP_USER, SMTP_PASS and SENDER_EMAIL.

MongoDB 8 runs on 127.0.0.1:27028 with a named volume. Stop the app with Ctrl+C and the database with `docker compose stop`. Local MongoDB has no password. Use this setup on a trusted development machine only.

Private drafts autosave after a short pause. Public resumes change only when you save. Use Duplicate on the dashboard for a private copy. Layout controls page size, spacing and section order. Review checks for missing details without an AI model. Print PDF opens the browser print dialog. Sharing saves the resume and makes it visible to anyone with the link who can reach the server. Localhost links only work locally.

Run `npm --prefix client run lint` and `npm --prefix client run build` for frontend checks. With Docker MongoDB running and the frontend built, use `npm --prefix server test`. It launches temporary development and production APIs on loopback and removes its isolated test database on completion.

## Optional summary assistance

Under **Summary → Explore AI options**, choose a mode and review the exact text. Only **Allow once & rewrite** starts generation. Each click authorizes one rewrite of that summary using the selected instruction. The app sends no other resume fields to Ollama. No cloud fallback or automatic retries are configured. Stop, discard or apply the suggestion. Applying it counts as an edit and follows the usual autosave rules.

To restart Ollama locally with the installed qwen2.5-coder:3b model, use a separate terminal.

```sh
OLLAMA_HOST=127.0.0.1:11434 OLLAMA_NO_CLOUD=1 OLLAMA_NUM_PARALLEL=1 ollama serve
```

The API asks Ollama to unload the model after each generation. The first response may take a few seconds longer. All manual features work without Ollama.

Run `node server/tests/writing.mjs --allow-local-rewrite` only when you want one live test with synthetic text. It also checks unauthenticated requests, invalid consent and replay protection. Request IDs are held in memory for ten minutes per server process.

## Production

Deploy one Node 24 service behind an HTTPS reverse proxy. Express serves the built SPA and API together. Leave VITE_BACKEND_URL unset. Use a dedicated MongoDB database with authentication, TLS, restricted network access and backups. The local Compose database is for development only.

1. Install and build with `npm --prefix client ci && npm --prefix client run build && npm --prefix server ci --omit=dev`.
2. Set the variables listed in server/.env.example in the host secret manager. Generate a unique JWT_SECRET with `openssl rand -hex 48`. Set APP_ORIGIN to the exact HTTPS origin with no trailing slash. Use a verified sender and SMTP credentials unless email is explicitly disabled. Never copy a development .env to production.
3. Keep HOST on loopback for a local reverse proxy or use 0.0.0.0 on a private container network. Configure TRUST_PROXY_HOPS only for a known fixed proxy path with direct access blocked. Configure HTTPS redirection, forwarded headers and a 4 MB request limit at the proxy.
4. Start with `npm --prefix server start`. Check `/api/health`, refresh a nested SPA route, and test delivery of verification and reset emails before directing users to the service.
5. Rate limits are in memory per instance. Add a shared limiter before horizontal scaling. The writing API and AI controls are disabled in production. No external AI provider is configured.

Old public URLs based on database IDs no longer work. Save a public resume and copy its new link. Switching back to private revokes that link. Verification and reset codes issued before the upgrade must be requested again. The 12-character minimum applies to new and reset passwords. Existing accounts can still log in.

For rollback, retain the prior release and a tested database backup. Never restore old public links or plaintext codes as part of a rollback.

### Render and Atlas

Use the root render.yaml Blueprint with the GitHub main branch. It sets up one free Frankfurt web service, builds the frontend with dev dependencies, serves it through Express, and generates a private JWT secret. APP_ORIGIN defaults to Render’s RENDER_EXTERNAL_URL. Set APP_ORIGIN explicitly for a custom domain. Free instances can sleep and are intended for evaluation.

Create a separate Atlas database user with readWrite only on perfectme. Allow the service’s outbound IP ranges in Atlas. Use an Atlas SRV URI with /perfectme before its query string. Enter MONGODB_URI as a secret on Render. The Blueprint disables verification and password reset with VITE_EMAIL_ENABLED=false. To enable them, add SMTP_USER, SMTP_PASS (Brevo SMTP key) and SENDER_EMAIL (verified sender) as Render secrets, change the flag to "true" in render.yaml and rebuild. Keep the flag identical at build time and runtime. The Blueprint uses port 2525 with STARTTLS. Never commit credentials.

After deployment check /api/health and verify signup, persistent resume edits, private links and email delivery on the assigned HTTPS domain.
