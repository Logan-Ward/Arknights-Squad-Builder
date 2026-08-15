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

dotenv.config();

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

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

mongoose
  .connect(process.env.MONGO_URI ?? 'mongodb://localhost:27017/arknights-squad-builder')
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
