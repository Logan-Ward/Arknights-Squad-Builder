/**
 * Fetches all factions from the HellaAPI and upserts them into MongoDB by
 * factionId. Connects to the database directly (see seedDb.ts), so the server
 * doesn't need to be running.
 *
 * Usage: npm run seed:factions --workspace=server
 */

import mongoose from 'mongoose';
import Faction from '../models/Faction';
import { connectSeedDb, describeUpsert } from './seedDb';

const HELLA_BASE = 'https://awedtan.ca/api';

interface HellaFactionDoc {
  canon: string;
  value: { powerName?: string };
}

async function main() {
  const docs = await fetchAllFactions();
  console.log(`Received ${docs.length} documents from HellaAPI`);

  // 'none' is HellaAPI's placeholder for "no faction", not a real one.
  const factions = docs
    .filter((doc) => doc.canon !== 'none' && doc.value.powerName)
    .map((doc) => ({ factionId: doc.canon, name: doc.value.powerName! }));
  console.log(`Mapped ${factions.length} factions`);

  await connectSeedDb();
  try {
    const result = await Faction.bulkWrite(
      factions.map((faction) => ({
        updateOne: {
          filter: { factionId: faction.factionId },
          update: { $set: faction },
          upsert: true,
        },
      })),
      { ordered: false },
    );
    console.log(describeUpsert('Factions', result));
  } finally {
    await mongoose.disconnect();
  }
}

async function fetchAllFactions(): Promise<HellaFactionDoc[]> {
  console.log('Fetching factions from HellaAPI...');
  const res = await fetch(`${HELLA_BASE}/faction`);
  if (!res.ok) throw new Error(`HellaAPI returned ${res.status}`);
  return res.json() as Promise<HellaFactionDoc[]>;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
