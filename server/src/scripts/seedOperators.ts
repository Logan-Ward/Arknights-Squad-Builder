/**
 * Fetches all operators from the HellaAPI and upserts them into MongoDB by
 * gameId. Connects to the database directly (see seedDb.ts), so the server
 * doesn't need to be running.
 *
 * Usage: npm run seed:operators --workspace=server
 */

import mongoose from 'mongoose';
import Operator, { type IOperator, type OperatorClass } from '../models/Operator';
import { connectSeedDb, describeUpsert } from './seedDb';

const HELLA_BASE = 'https://awedtan.ca/api';

const PROFESSION_MAP: Record<string, OperatorClass> = {
  PIONEER: 'Vanguard',
  WARRIOR: 'Guard',
  TANK: 'Defender',
  SNIPER: 'Sniper',
  CASTER: 'Caster',
  MEDIC: 'Medic',
  SUPPORT: 'Supporter',
  SPECIAL: 'Specialist',
};

function rarityFromTier(tier: string): number {
  const match = tier.match(/TIER_(\d)/);
  return match ? parseInt(match[1], 10) : 0;
}

const AVATAR_OVERRIDES: Record<string, string> = {
  // Base avatar missing in asset repo; E2 art exists
  char_1037_amiya3: 'char_1037_amiya3_2',
};

function avatarUrl(gameId: string): string {
  const assetId = AVATAR_OVERRIDES[gameId] ?? gameId;
  return `https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/avatar/${assetId}.png`;
}

interface HellaOperatorDoc {
  canon: string;
  value: {
    data?: {
      name?: string;
      profession?: string;
      subProfessionId?: string;
      rarity?: string;
      tagList?: string[];
      isNotObtainable?: boolean;
      nationId?: string | null;
      groupId?: string | null;
      teamId?: string | null;
    };
    archetype?: string;
    skins?: { displaySkin?: { drawerList?: string[] | null } }[];
    [key: string]: unknown;
  };
}

async function fetchAllOperators(): Promise<HellaOperatorDoc[]> {
  console.log('Fetching operators from HellaAPI...');
  const params = new URLSearchParams([
    ['include', 'data.name'],
    ['include', 'data.profession'],
    ['include', 'data.subProfessionId'],
    ['include', 'data.rarity'],
    ['include', 'data.tagList'],
    ['include', 'data.isNotObtainable'],
    ['include', 'data.nationId'],
    ['include', 'data.groupId'],
    ['include', 'data.teamId'],
    ['include', 'archetype'],
    ['include', 'skins.displaySkin.drawerList'],
  ]);
  const res = await fetch(`${HELLA_BASE}/operator?${params}`);
  if (!res.ok) throw new Error(`HellaAPI returned ${res.status}`);
  return res.json() as Promise<HellaOperatorDoc[]>;
}

function mapOperator(doc: HellaOperatorDoc) {
  const d = doc.value.data ?? (doc.value as HellaOperatorDoc['value']['data']);
  const profession = d?.profession ?? '';
  const operatorClass = PROFESSION_MAP[profession];

  const factions = [d?.nationId, d?.groupId, d?.teamId].filter(Boolean) as string[];
  const artists = doc.value.skins?.[0]?.displaySkin?.drawerList ?? [];

  return {
    gameId: doc.canon,
    name: d?.name ?? '',
    operatorClass,
    subclass: doc.value.archetype ?? d?.subProfessionId ?? '',
    rarity: rarityFromTier(d?.rarity ?? ''),
    imageUrl: avatarUrl(doc.canon),
    tags: d?.tagList ?? [],
    factions,
    artists,
  };
}

type MappedOperator = ReturnType<typeof mapOperator>;

/** Drops operators HellaAPI returned incomplete; narrows rarity to the model's 1-6. */
function isComplete(op: MappedOperator): op is MappedOperator & { rarity: IOperator['rarity'] } {
  return Boolean(op.name && op.operatorClass) && op.rarity >= 1 && op.rarity <= 6;
}

async function main() {
  const docs = await fetchAllOperators();
  console.log(`Received ${docs.length} documents from HellaAPI`);

  const playable = docs.filter((doc) => doc.canon.startsWith('char_'));

  const unobtainable = playable.filter((doc) => doc.value.data?.isNotObtainable);
  console.log(`\nUnobtainable operators (${unobtainable.length}):`);
  unobtainable.forEach((doc) => console.log(`  ${doc.value.data?.name} (${doc.canon})`));

  const operators = playable
    .filter((doc) => !doc.value.data?.isNotObtainable)
    .map(mapOperator)
    .filter(isComplete);

  console.log(`\nMapped ${operators.length} obtainable operators`);

  await connectSeedDb();
  try {
    const result = await Operator.bulkWrite(
      operators.map((op) => ({
        updateOne: { filter: { gameId: op.gameId }, update: { $set: op }, upsert: true },
      })),
      { ordered: false },
    );
    console.log(describeUpsert('Operators', result));
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
