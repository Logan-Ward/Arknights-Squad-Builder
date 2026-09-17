import { Router, Request, Response } from 'express';
import Stage from '../models/Stage';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const stages = await Stage.find({}, '-_id -__v').sort({ code: 1 });
    res.json(stages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/seed', async (_req: Request, res: Response) => {
  res.status(405).json({ error: 'Use POST /api/stages/seed' });
});

router.get('/:code', async (req: Request, res: Response) => {
  try {
    const stage = await Stage.findOne({ code: req.params.code }, '-_id -__v');
    if (!stage) { res.status(404).json({ error: 'Stage not found' }); return; }
    res.json(stage);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/seed', async (req: Request, res: Response) => {
  const { stages } = req.body;
  if (!Array.isArray(stages)) {
    res.status(400).json({ error: 'stages must be an array' });
    return;
  }
  try {
    const results = await Promise.all(
      stages.map((s) => Stage.findOneAndUpdate({ stageId: s.stageId }, s, { upsert: true, new: true }))
    );
    res.json({ upserted: results.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
