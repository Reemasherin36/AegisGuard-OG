# Deploy checklist (confirm current free-tier limits of your hosts first)
1. Backend: `docker compose up --build` or run the image on a container host / small VPS.
   Env (.env): strong HMAC_SECRET and JWT_SECRET, GEMINI_API_KEY, LLM_PROVIDER=gemini,
   COOKIE_SECURE=1, CORS_ORIGINS=https://your-frontend, VERIFIER=fallback if RAM is low.
2. Create the first admin on the server: `python -m backend.db.seed_admin you@example.com "Name"`.
3. Frontend: `cd frontend && npm run build`; upload `dist/` to a static host; set VITE_API_URL to the backend URL at build time.
4. Serve both over HTTPS. Put the frontend and API on the same site (e.g. app.example.com and api.example.com) so SameSite=Lax cookies work.
5. Add reverse-proxy request-size limits. In-app rate limits exist for /auth and /run (in-memory, single process).
6. Smoke test: `python scripts/smoke_test.py https://your-backend` (needs a logged-in session; use /health for a basic check).
