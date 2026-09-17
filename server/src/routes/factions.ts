import { Router, Request, Response } from 'express';

const router = Router();
let cache: { id: string; name: string }[] | null = null;

router.get('/', async (_req: Request, res: Response) => {
  if (cache) { res.json(cache); return; }
  try {
    const r = await fetch('https://awedtan.ca/api/faction');
    if (!r.ok) throw new Error(`HellaAPI returned ${r.status}`);
    const docs = await r.json() as { canon: string; value: { powerName: string } }[];
    cache = docs
      .filter((d) => d.canon !== 'none')
      .map((d) => ({ id: d.canon, name: d.value.powerName }));
    res.json(cache);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch factions' });
  }
});

export default router;
