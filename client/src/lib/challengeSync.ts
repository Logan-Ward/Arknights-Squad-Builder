import { challenges as challengesApi } from '../api';
import { getLocalChallenges, saveLocalChallenges, type LocalChallenge } from './localSquads';

// See squadSync.ts's mergeSquadsFromAccount — identical merge rules.
export async function mergeChallengesFromAccount(): Promise<LocalChallenge[]> {
  const serverChallenges = await challengesApi.my();
  const local = getLocalChallenges();
  const byId = new Map(local.map((c) => [c.id, c]));

  for (const c of serverChallenges) {
    const existing = byId.get(c.clientId);
    if (!existing || new Date(c.updatedAt) > new Date(existing.updatedAt)) {
      byId.set(c.clientId, {
        id: c.clientId,
        name: c.name,
        stage: c.stage,
        slotCount: c.constraints.slots.length,
        constraints: c.constraints,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        syncedAt: c.updatedAt,
      });
    }
  }

  const merged = Array.from(byId.values());
  saveLocalChallenges(merged);
  return merged;
}
