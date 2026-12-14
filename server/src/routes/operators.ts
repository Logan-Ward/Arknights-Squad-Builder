import { Router, Request, Response } from 'express';
import Operator from '../models/Operator';
import { asyncRoute } from '../lib/asyncRoute';
import { isOptionalText } from '../lib/validate';

const router = Router();

router.get(
  '/',
  asyncRoute(async (req: Request, res: Response) => {
    const { class: operatorClass, rarity, tag, search, gameIds, nums } = req.query;
    // A repeated or bracketed parameter (?tag=a&tag=b, ?tag[$ne]=a) parses to an
    // array or object rather than a string.
    if (
      !isOptionalText(operatorClass) ||
      !isOptionalText(rarity) ||
      !isOptionalText(tag) ||
      !isOptionalText(search) ||
      !isOptionalText(gameIds) ||
      !isOptionalText(nums)
    ) {
      res.status(400).json({ error: 'Each filter must be a single value' });
      return;
    }
    if (rarity && Number.isNaN(Number(rarity))) {
      res.status(400).json({ error: 'rarity must be a number' });
      return;
    }

    const filter: Record<string, unknown> = {};
    if (gameIds) filter.gameId = { $in: gameIds.split(',') };
    if (nums)
      filter.gameId = {
        $in: nums.split(',').map((n) => new RegExp(`^char_0*${parseInt(n, 10)}_`)),
      };
    if (operatorClass) filter.operatorClass = operatorClass;
    if (rarity) filter.rarity = Number(rarity);
    if (tag) filter.tags = tag;
    if (search) filter.name = { $regex: escapeRegex(search), $options: 'i' };

    try {
      const operators = await Operator.find(filter).sort({ rarity: -1, name: 1 });
      res.json(operators);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }),
);

router.get(
  '/:gameId',
  asyncRoute(async (req: Request, res: Response) => {
    try {
      const operator = await Operator.findOne({ gameId: req.params.gameId });
      if (!operator) {
        res.status(404).json({ error: 'Operator not found' });
        return;
      }
      res.json(operator);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  }),
);

// Search text is matched literally; unescaped, it could be an invalid pattern
// or one that's very slow to evaluate.
function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default router;
