import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import Challenge from '../models/Challenge';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

// Mongoose casts a subdocument-array element to `null` if the raw object
// doesn't match the slot schema at all (e.g. a legacy `maxRarity` field from
// before the rename to `rarity`/`rarityMode`) — reject those here so a save
// can never write a slot the API will later hand back as `null`.
function hasInvalidSlot(constraints: { slots?: unknown }): boolean {
  return !Array.isArray(constraints.slots) || constraints.slots.some(
    (s) => s === null || typeof s !== 'object'
  );
}

router.post('/', async (req: Request, res: Response) => {
  const { name, stage, constraints } = req.body;

  if (!name?.trim()) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  if (!constraints || hasInvalidSlot(constraints)) {
    res.status(400).json({ error: 'constraints.slots must be an array of slot objects' });
    return;
  }

  try {
    const challenge = await Challenge.create({
      shareId: crypto.randomBytes(5).toString('hex'),
      name: name.trim(),
      stage: stage || undefined,
      constraints,
    });
    res.status(201).json(challenge);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// Account sync, mirroring squads' GET /my + POST /my/sync (see squads.ts).
// A challenge can already exist anonymously — created and shared before its
// author ever logs in — so unlike squads' delete-then-reinsert, this claims
// each incoming challenge by upserting on its shareId (the field that's
// actually unique) rather than replacing rows wholesale. And an omitted
// challenge is only unclaimed (userId unset), never deleted: its shareId may
// still be a public link someone else has open, which this account syncing
// out of its local list must not be able to break for them.
router.get('/my', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const challenges = await Challenge.find({ userId: req.userId }).sort({ updatedAt: -1 });
    res.json(challenges);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/my/sync', requireAuth, async (req: AuthRequest, res: Response) => {
  const { challenges } = req.body;
  if (!Array.isArray(challenges)) {
    res.status(400).json({ error: 'challenges must be an array' });
    return;
  }

  try {
    const incoming: string[] = [];
    for (const c of challenges as { shareId: string; name: string; stage?: string; constraints: unknown }[]) {
      if (!c.shareId || !c.name?.trim() || !c.constraints) continue;
      incoming.push(c.shareId);
      await Challenge.findOneAndUpdate(
        { shareId: c.shareId },
        { name: c.name.trim(), stage: c.stage || undefined, constraints: c.constraints, userId: req.userId },
        { upsert: true }
      );
    }
    await Challenge.updateMany(
      { userId: req.userId, shareId: { $nin: incoming } },
      { $unset: { userId: 1 } }
    );
    res.json({ synced: incoming.length });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/:shareId', async (req: Request, res: Response) => {
  const { name, stage, constraints } = req.body;

  if (!name?.trim()) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  if (!constraints || hasInvalidSlot(constraints)) {
    res.status(400).json({ error: 'constraints.slots must be an array of slot objects' });
    return;
  }

  try {
    const challenge = await Challenge.findOneAndUpdate(
      { shareId: req.params.shareId },
      { name: name.trim(), stage: stage || undefined, constraints },
      { new: true }
    );
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }
    res.json(challenge);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:shareId', async (req: Request, res: Response) => {
  try {
    const challenge = await Challenge.findOne({ shareId: req.params.shareId });
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }
    res.json(challenge);
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
