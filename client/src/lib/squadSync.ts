import { squads as squadsApi } from '../api';
import { getLocalSquads, saveLocalSquads, type LocalSquad } from './localSquads';

// Pulls the account's squads and folds in anything newer than the local copy —
// never a full replace, so a squad this device hasn't pushed yet survives:
// - A server squad with no local match (new on another device) is added.
// - A server squad newer than its local match overwrites that local squad and is
//   marked synced immediately, since the two now agree.
// - A server squad no newer than its local match is left alone — local wins.
// Deletions don't propagate this way; see MySquadsPage's delete handler, which
// deletes server-side directly instead of relying on this merge to notice absence.
export async function mergeSquadsFromAccount(): Promise<LocalSquad[]> {
  const serverSquads = await squadsApi.my();
  const local = getLocalSquads();
  const byId = new Map(local.map((s) => [s.id, s]));

  for (const s of serverSquads) {
    const existing = byId.get(s.clientId);
    if (!existing || new Date(s.updatedAt) > new Date(existing.updatedAt)) {
      byId.set(s.clientId, {
        id: s.clientId,
        name: s.name,
        operators: s.operators,
        stage: s.stage,
        notes: s.notes,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        syncedAt: s.updatedAt,
      });
    }
  }

  const merged = Array.from(byId.values());
  saveLocalSquads(merged);
  return merged;
}
