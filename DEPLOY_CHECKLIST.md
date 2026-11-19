# Deployment Checklist

The repo has no deployment setup yet (no Dockerfile, host config, or CI), so this starts from zero.

## 0. Decisions to make first
- [ ] **Where the server runs:** Render, Railway, Fly, a VPS, or similar.
- [ ] **How the client is served:** either Express serves `client/dist` from the same origin, or a separate static host (Vercel, Netlify, Cloudflare Pages) talks to the API on another domain. The client calls relative `/api/...` and has no base-URL config, so serving both from one origin needs the fewest code changes.
- [ ] **Where the database lives:** probably MongoDB Atlas, whose free tier is enough here.
- [ ] **A domain name**, if wanted.

## 1. Commit what's in progress
- [ ] Commit the uncommitted work: `SharedSquadPage` removed and the `/share` route dropped, plus edits to `ChallengeReceivedPage`, `SquadBuilderPage` and `localSquads`.
- [ ] If any `/share?...` links were already handed out, they will now show a blank route. Add a redirect to `/builder`, or accept that they break.

## 2. Lock down endpoints that must not be public (blocking)
Anyone on the internet can currently call these:
- [ ] `DELETE /api/auth/dev-clear` **deletes every user account.** Remove it or disable it in production.
- [ ] `POST /api/auth/dev-seed` creates accounts with a password committed to the repo (`DevPass123!`). Remove it or disable it in production.
- [ ] `POST /api/operators/seed` and `POST /api/stages/seed` let anyone upsert any data, so the operator and stage tables could be vandalised. Protect them with a shared secret header (e.g. a `SEED_TOKEN` env var the seed scripts send), or seed straight through Mongoose instead of over HTTP.
- [ ] Remove the `/dev/seed` client route (`client/src/App.tsx`), or include it only in dev builds (`import.meta.env.DEV`).

## 3. Server hardening
- [ ] **Refuse to start without `JWT_SECRET`.** It currently falls back to `''` (`server/src/routes/auth.ts`, `server/src/middleware/auth.ts`), so a missing env var means anyone can forge a token.
- [ ] **Refuse to start without `MONGO_URI`** instead of quietly using localhost.
- [ ] **Restrict CORS:** `app.use(cors())` allows every origin. If client and API share an origin, CORS can be dropped entirely; otherwise allow only the client's domain.
- [ ] **Add rate limiting** to `/api/auth/login`, `/register`, `/recover` (each call sends an email) and `/reset-password` (e.g. `express-rate-limit`), and to anonymous `POST /api/challenges`, which anyone can call without an account.
- [ ] **Reconsider the 5 MB JSON body limit** for public routes.
- [ ] **Optional:** add `helmet` for security headers.
- [ ] **Optional:** `app.set('trust proxy', 1)` if the server sits behind a host's proxy (rate limiting needs it).

## 4. Build and serve
- [ ] If serving from one origin: add `express.static(client/dist)` plus a catch-all route that returns `index.html` for client-side routes like `/challenge/:shareId` and `/my-squads`. Without that fallback, those pages 404 when opened directly or refreshed.
- [ ] If hosting the client separately: add a configurable API base URL (e.g. `VITE_API_URL`) in `client/src/api/index.ts`, plus an SPA rewrite rule on the static host.
- [ ] Check how `.env` loads in production. `server/src/index.ts` always reads `../../.env` relative to `dist/`. If the file is missing, dotenv does nothing and the host's env vars are used, which is fine, but confirm it on the chosen host.
- [ ] Set the start command to `npm run build && npm start` (root). `typescript` is a devDependency, so the host has to install devDependencies at build time.
- [ ] Pin a Node version (the `engines` field in `package.json`, or `.nvmrc`). The seed scripts use the global `fetch`, which needs Node 18 or later.

## 5. Database
- [ ] Create the production MongoDB cluster and database user, and allowlist the server's IP or network.
- [ ] Set the production env vars: `MONGO_URI`, a fresh strong `JWT_SECRET` (not the dev one), `PORT` if the host doesn't inject it, and the seed token if one is added.
- [ ] Seed production by running the seed scripts with `SEED_URL` pointing at the deployed API (or at Mongo directly). That's about 403 operators and about 1994 stages.
- [ ] Confirm the unique indexes build on first boot: Stage `stageId`, and the sparse `{userId, clientId}` indexes on Squad and Solution.
- [ ] Turn on Atlas backups if they're available.

## 6. Runtime dependencies to know about
- [ ] `/api/factions` fetches HellaAPI live at runtime, cached in memory per process. If HellaAPI is down on a cold start, the faction filter fails. Either accept that, or seed factions into Mongo like the other data. CLAUDE.md currently says there's no runtime proxying, which is wrong for this route.
- [ ] Images are hotlinked from `raw.githubusercontent.com`. That's fine, but GitHub may rate-limit it under heavy traffic.

## 7. Product gaps users will hit
- [ ] Account recovery emails need an SMTP provider: set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` and `APP_URL` (the client's public origin, used in reset links). Without `SMTP_HOST` the server only prints the emails to its log. Verify the sending domain (SPF/DKIM) so they don't land in spam.
- [ ] Add the game-icons.net CC BY 3.0 attribution/credits page if any emblem icons from there are used (the design system requires it). Check the licensing of the `ak-branch-icons` font as well.
- [ ] Update the README: it still says "~589 main story stages" and "filter by ownership" (that feature was removed). Add a deployment section.

## 8. After deploying, smoke test
- [ ] `GET /api/health` returns ok.
- [ ] Use the app anonymously: build a squad, save it locally, share the link, then create a challenge and open its `/challenge/view?d=` link in a private window.
- [ ] Register and log in. Upload a squad, challenge and solution, then check they pull down on a second browser.
- [ ] Refresh directly on a deep route like `/challenge/<shareId>` to confirm the SPA fallback works.
- [ ] Confirm `/api/auth/dev-clear` and the seed endpoints are rejected.
