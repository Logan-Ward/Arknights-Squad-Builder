/**
 * Fetches all stages from the HellaAPI and seeds MongoDB via
 * the /api/stages/seed endpoint. Requires the server to be running.
 *
 * Usage: npm run seed:stages --workspace=server
 */

const HELLA_BASE = 'https://awedtan.ca/api';
const SEED_ENDPOINT = process.env.SEED_URL ?? 'http://localhost:5000/api/stages/seed';

interface HellaStageDoc {
  canon: string;
  value: Array<{
    excel?: {
      code?: string;
      name?: string;
      apCost?: number;
      dangerLevel?: string;
      stageId?: string;
      zoneId?: string;
    };
  }>;
}

async function fetchAllStages(): Promise<HellaStageDoc[]> {
  console.log('Fetching stages from HellaAPI...');
  const params = new URLSearchParams([
    ['include', 'excel.code'],
    ['include', 'excel.name'],
    ['include', 'excel.apCost'],
    ['include', 'excel.dangerLevel'],
    ['include', 'excel.stageId'],
    ['include', 'excel.zoneId'],
  ]);
  const res = await fetch(`${HELLA_BASE}/stage?${params}`);
  if (!res.ok) throw new Error(`HellaAPI returned ${res.status}`);
  return res.json() as Promise<HellaStageDoc[]>;
}

function mapStage(doc: HellaStageDoc) {
  const excel = doc.value[0].excel!;
  return {
    code: excel.code!,
    name: excel.name ?? '',
    stageId: excel.stageId ?? doc.canon,
    apCost: excel.apCost ?? 0,
    dangerLevel: excel.dangerLevel ?? '',
    zoneId: excel.zoneId ?? '',
  };
}

async function main() {
  const docs = await fetchAllStages();
  console.log(`Received ${docs.length} documents from HellaAPI`);

  // HellaAPI resends some stages as identical duplicate documents; dedupe by
  // stageId (the true unique identifier - unlike `code`, which multiple
  // stage types can share, e.g. "TR-1" for both a MAIN stage and a
  // CLIMB_TOWER stage) before seeding so upserts can't race on the same key.
  const stagesById = new Map<string, ReturnType<typeof mapStage>>();
  for (const doc of docs) {
    if (!doc.value?.[0]?.excel?.code) continue;
    const stage = mapStage(doc);
    stagesById.set(stage.stageId, stage);
  }
  const stages = [...stagesById.values()];

  console.log(`Mapped ${stages.length} unique stages`);

  const res = await fetch(SEED_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stages }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Seed endpoint returned ${res.status}: ${text}`);
  }

  const result = await res.json() as { upserted: number };
  console.log(`Seeded ${result.upserted} stages into MongoDB`);
}

main().catch((err) => { console.error(err); process.exit(1); });
