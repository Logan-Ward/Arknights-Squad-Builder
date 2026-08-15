import { Router, Response } from 'express';
import Squad from '../models/Squad';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/my', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const squads = await Squad.find({ userId: req.userId }).sort({ updatedAt: -1 });
    res.json(squads);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/my', requireAuth, async (req: AuthRequest, res: Response) => {
  const { name, operators, stage, notes, challengeId } = req.body;
  if (!name) { res.status(400).json({ error: 'Squad name is required' }); return; }

  try {
    const squad = await Squad.create({ name, operators: operators ?? [], stage, notes, challengeId, userId: req.userId });
    res.status(201).json(squad);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// Full-replace sync: deletes all user's squads and inserts the provided batch.
router.post('/my/sync', requireAuth, async (req: AuthRequest, res: Response) => {
  const { squads } = req.body;
  if (!Array.isArray(squads)) { res.status(400).json({ error: 'squads must be an array' }); return; }

  try {
    await Squad.deleteMany({ userId: req.userId });
    const docs = squads.map((s: { name: string; operators: string[]; stage?: string; notes?: string }) => ({
      name: s.name,
      operators: s.operators ?? [],
      stage: s.stage,
      notes: s.notes,
      userId: req.userId,
    }));
    const inserted = await Squad.insertMany(docs);
    res.json({ synced: inserted.length });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/my/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const { name, operators, stage, notes } = req.body;

  try {
    const squad = await Squad.findOne({ _id: req.params.id, userId: req.userId });
    if (!squad) { res.status(404).json({ error: 'Squad not found or not yours' }); return; }

    if (name !== undefined) squad.name = name;
    if (operators !== undefined) squad.operators = operators;
    if (stage !== undefined) squad.stage = stage;
    if (notes !== undefined) squad.notes = notes;
    if (req.body.challengeId !== undefined) squad.challengeId = req.body.challengeId;

    await squad.save();
    res.json(squad);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/my/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const result = await Squad.deleteOne({ _id: req.params.id, userId: req.userId });
    if (result.deletedCount === 0) { res.status(404).json({ error: 'Squad not found or not yours' }); return; }
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
