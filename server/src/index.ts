import path from 'path';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import operatorRoutes from './routes/operators';
import squadRoutes from './routes/squads';
import stageRoutes from './routes/stages';
import factionRoutes from './routes/factions';
import challengeRoutes from './routes/challenges';
import solutionRoutes from './routes/solutions';
import { assertRequiredEnv } from './lib/config';

// dotenv.config()'s default path is process.cwd()/.env, which is
// server/.env under `npm run dev --workspace=server` (npm runs a workspace
// script with that workspace as cwd) — but per the README/CLAUDE.md, the
// only .env lives at the repo root. Point at it explicitly so JWT_SECRET
// and MONGO_URI actually load instead of silently staying undefined.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
assertRequiredEnv();

const app = express();
const PORT = process.env.PORT ?? 5000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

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
