import { challenges as challengesApi } from '../api';
import { getLocalChallenges, saveLocalChallenges, type LocalChallenge } from './localSquads';

// See squadSync.ts's mergeSquadsFromAccount — identical merge rules, keyed by
// shareId instead of a separate clientId since shareId is already the challenge's
// stable, meaningful id.
export async function mergeChallengesFromAccount(): Promise<LocalChallenge[]> {
  const serverChallenges = await challengesApi.my();
  const local = getLocalChallenges();
  const byShareId = new Map(local.map((c) => [c.shareId, c]));

  for (const c of serverChallenges) {
    const existing = byShareId.get(c.shareId);
    if (!existing || new Date(c.updatedAt) > new Date(existing.updatedAt)) {
      byShareId.set(c.shareId, {
        shareId: c.shareId,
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

  const merged = Array.from(byShareId.values());
  saveLocalChallenges(merged);
  return merged;
}
