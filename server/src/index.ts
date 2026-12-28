import path from 'path';
import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import operatorRoutes from './routes/operators';
import squadRoutes from './routes/squads';
import stageRoutes from './routes/stages';
import factionRoutes from './routes/factions';
import challengeRoutes from './routes/challenges';
import solutionRoutes from './routes/solutions';
import { assertRequiredEnv, isProduction } from './lib/config';
import { securityHeaders } from './middleware/security';
import { handleErrors } from './middleware/errors';

// dotenv.config()'s default path is process.cwd()/.env, which is
// server/.env under `npm run dev --workspace=server` (npm runs a workspace
// script with that workspace as cwd) — but per the README/CLAUDE.md, the
// only .env lives at the repo root. Point at it explicitly so JWT_SECRET
// and MONGO_URI actually load instead of silently staying undefined.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
assertRequiredEnv();

const app = express();
const PORT = process.env.PORT ?? 5000;

// No CORS middleware: the client is served from this same origin (and via
// the Vite proxy in dev), so cross-origin API access is never needed.
app.use(securityHeaders);
// Express's default 100kb cap; every request body is a single small squad,
// challenge or solution.
app.use(express.json());
// Express 5 leaves req.body undefined when a request has no JSON body, and the
// routes destructure it before validating; {} lets them answer 400, not 500.
app.use((req, _res, next) => {
  req.body ??= {};
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/operators', operatorRoutes);
app.use('/api/squads', squadRoutes);
app.use('/api/stages', stageRoutes);
app.use('/api/factions', factionRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/solutions', solutionRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Unmatched /api paths get a JSON 404 rather than falling through to the
// client app below, so API callers never receive its HTML.
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

if (isProduction()) serveClient(app);

// Must come after every route and static handler to catch their errors.
app.use(handleErrors);

mongoose
  .connect(process.env.MONGO_URI!) // presence checked by assertRequiredEnv
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

/**
 * Serves the built client (client/dist) from this same origin. Production
 * only: in dev the Vite server serves the client and proxies /api here.
 * / gets index.html, which has the homepage already rendered in it. Every
 * other non-API GET that isn't a file returns app.html, the same page with an
 * empty root (client/scripts/prerender.mjs writes both), so client-side
 * routes (/challenge/view, /my-squads, ...) survive a refresh or a
 * pasted link; React Router then renders the page, or NotFoundPage. Paths
 * that aren't client routes get the same page with a 404 status, so search
 * engines don't index them.
 */
function serveClient(server: express.Express): void {
  const clientDist = path.resolve(__dirname, '../../client/dist');
  // Vite content-hashes everything in assets/, so it can be cached forever.
  // fallthrough: false makes a missing asset (e.g. an old tab requesting a
  // chunk from a previous deploy) a real 404, not app.html served as JS.
  server.use(
    '/assets',
    express.static(path.join(clientDist, 'assets'), {
      immutable: true,
      maxAge: '1y',
      fallthrough: false,
    }),
  );
  server.use(express.static(clientDist));
  server.get('/{*splat}', (req, res) => {
    if (!isClientRoute(req.path)) res.status(404);
    // root keeps send's dotfile check to paths inside client/dist; an absolute
    // path would 404 whenever the app is installed under a dot-directory.
    res.sendFile('app.html', { root: clientDist });
  });
}

// The <Route> paths in client/src/App.tsx, which this list must match. A
// route missing here still works in the browser, but answers with a 404
// status that tells search engines it doesn't exist.
const CLIENT_ROUTES = new Set([
  '/',
  '/login',
  '/register',
  '/recover',
  '/reset-password',
  '/builder',
  '/my-squads',
  '/challenge/create',
  '/challenge/view',
  '/challenges/my',
  '/challenges/solutions',
]);
const CHALLENGE_ID_ROUTE = /^\/challenge\/[^/]+$/; // /challenge/:id

/** Matches the way React Router does: case-insensitive, trailing slash ignored. */
function isClientRoute(pathname: string): boolean {
  const normalized = pathname.toLowerCase().replace(/(.)\/+$/, '$1');
  return CLIENT_ROUTES.has(normalized) || CHALLENGE_ID_ROUTE.test(normalized);
}
