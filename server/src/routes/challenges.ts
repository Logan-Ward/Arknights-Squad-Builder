import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import Challenge from '../models/Challenge';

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
  const { name, stage, constraints, createdBy } = req.body;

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
      createdBy: createdBy || undefined,
    });
    res.status(201).json(challenge);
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
