/**
 * Fetches all stages from the HellaAPI and upserts them into MongoDB by
 * stageId. Connects to the database directly (see seedDb.ts), so the server
 * doesn't need to be running.
 *
 * Usage: npm run seed:stages --workspace=server
 */

import mongoose from 'mongoose';
import Stage from '../models/Stage';
import { connectSeedDb, describeUpsert } from './seedDb';

const HELLA_BASE = 'https://awedtan.ca/api';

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
  // CLIMB_TOWER stage) before seeding so the bulk write never sends two upserts for the same key.
  const stagesById = new Map<string, ReturnType<typeof mapStage>>();
  for (const doc of docs) {
    if (!doc.value?.[0]?.excel?.code) continue;
    const stage = mapStage(doc);
    stagesById.set(stage.stageId, stage);
  }
  const stages = [...stagesById.values()];

  console.log(`Mapped ${stages.length} unique stages`);

  await connectSeedDb();
  try {
    const result = await Stage.bulkWrite(
      stages.map((stage) => ({
        updateOne: { filter: { stageId: stage.stageId }, update: { $set: stage }, upsert: true },
      })),
      { ordered: false },
    );
    console.log(describeUpsert('Stages', result));
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
