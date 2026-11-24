import { Router, Request, Response } from 'express';
import Faction from '../models/Faction';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const factions = await Faction.find().sort({ name: 1 });
    res.json(factions.map(({ factionId, name }) => ({ id: factionId, name })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
