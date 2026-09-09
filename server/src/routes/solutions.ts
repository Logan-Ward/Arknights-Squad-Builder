import { Router, Response } from 'express';
import Solution from '../models/Solution';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

// A solution has no public/anonymous existence at all (unlike a Squad, it
// isn't even shareable) — every route here requires auth, and account sync
// is the only way one ever reaches the server. Mirrors squads.ts's GET /my +
// POST /my/sync exactly, delete-then-reinsert included, since there's no
// shareId-style identifier a third party could be relying on.
router.get('/my', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const solutions = await Solution.find({ userId: req.userId }).sort({ updatedAt: -1 });
    res.json(solutions);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/my/sync', requireAuth, async (req: AuthRequest, res: Response) => {
  const { solutions } = req.body;
  if (!Array.isArray(solutions)) {
    res.status(400).json({ error: 'solutions must be an array' });
    return;
  }

  try {
    await Solution.deleteMany({ userId: req.userId });
    const docs = solutions.map((s: { name: string; challengeId: string; operators: string[]; stage?: string }) => ({
      name: s.name,
      challengeId: s.challengeId,
      operators: s.operators ?? [],
      stage: s.stage,
      userId: req.userId,
    }));
    const inserted = await Solution.insertMany(docs);
    res.json({ synced: inserted.length });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
