import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import Challenge from '../models/Challenge';
import { requireAuth, AuthRequest } from '../middleware/auth';
import { challengeCreateLimiter } from '../middleware/security';
import { asyncRoute } from '../lib/asyncRoute';
import { isText, isOptionalText } from '../lib/validate';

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

router.post('/', challengeCreateLimiter, asyncRoute(async (req: Request, res: Response) => {
  const { name, stage, constraints } = req.body;

  if (!isText(name)) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  if (!isOptionalText(stage)) {
    res.status(400).json({ error: 'stage must be text' });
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
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}));

// Account sync mirrors squads' per-item upsert (see squads.ts), keyed by shareId
// — already the unique, meaningful id here — instead of a separate clientId.
router.get('/my', requireAuth, asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
  try {
    const challenges = await Challenge.find({ userId: req.userId }).sort({ updatedAt: -1 });
    res.json(challenges);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}));

// A challenge can already exist anonymously — created and shared before its
// author ever logs in (see POST / above) — so this both saves the latest local
// content and claims it under the syncing user, rather than assuming it needs
// creating from scratch.
router.put('/my/:shareId', requireAuth, asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
  const { name, stage, constraints } = req.body;
  if (!isText(name)) { res.status(400).json({ error: 'name is required' }); return; }
  if (!isOptionalText(stage)) {
    res.status(400).json({ error: 'stage must be text' });
    return;
  }
  if (!constraints || hasInvalidSlot(constraints)) {
    res.status(400).json({ error: 'constraints.slots must be an array of slot objects' });
    return;
  }

  try {
    const challenge = await Challenge.findOneAndUpdate(
      { shareId: req.params.shareId },
      { name: name.trim(), stage: stage || undefined, constraints, userId: req.userId },
      { upsert: true, new: true, runValidators: true }
    );
    res.json(challenge);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}));

// Unclaims rather than deletes: a challenge's shareId may still be a public link
// someone else has open, which removing it from this account's local list must
// not be able to break for them (same invariant the old sync route preserved).
router.delete('/my/:shareId', requireAuth, asyncRoute<AuthRequest>(async (req: AuthRequest, res: Response) => {
  try {
    const challenge = await Challenge.findOneAndUpdate(
      { shareId: req.params.shareId, userId: req.userId },
      { $unset: { userId: 1 } }
    );
    if (!challenge) { res.status(404).json({ error: 'Challenge not found or not yours' }); return; }
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}));

router.put('/:shareId', asyncRoute(async (req: Request, res: Response) => {
  const { name, stage, constraints } = req.body;

  if (!isText(name)) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  if (!isOptionalText(stage)) {
    res.status(400).json({ error: 'stage must be text' });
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
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}));

router.get('/:shareId', asyncRoute(async (req: Request, res: Response) => {
  try {
    const challenge = await Challenge.findOne({ shareId: req.params.shareId });
    if (!challenge) {
      res.status(404).json({ error: 'Challenge not found' });
      return;
    }
    res.json(challenge);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}));

export default router;
