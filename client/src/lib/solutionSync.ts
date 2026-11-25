import { solutions as solutionsApi } from '../api';
import { getLocalSolutions, saveLocalSolutions, type LocalSolution } from './localSquads';

// See squadSync.ts's mergeSquadsFromAccount — identical merge rules, applied to
// solutions instead: add what's server-only, overwrite a local match only when
// the server's copy is strictly newer, otherwise leave the local copy alone.
export async function mergeSolutionsFromAccount(): Promise<LocalSolution[]> {
  const serverSolutions = await solutionsApi.my();
  const local = getLocalSolutions();
  const byId = new Map(local.map((s) => [s.id, s]));

  for (const s of serverSolutions) {
    const existing = byId.get(s.clientId);
    if (!existing || new Date(s.updatedAt) > new Date(existing.updatedAt)) {
      byId.set(s.clientId, {
        id: s.clientId,
        challengeId: s.challengeId,
        challenge: s.challenge ?? undefined,
        name: s.name,
        operators: s.operators,
        stage: s.stage,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        syncedAt: s.updatedAt,
      });
    }
  }

  const merged = Array.from(byId.values());
  saveLocalSolutions(merged);
  return merged;
}
