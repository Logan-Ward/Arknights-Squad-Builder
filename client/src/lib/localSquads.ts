import type { ChallengeConstraints } from '../types';

const KEY = 'arknights-squads';

export interface LocalSquad {
  id: string;
  name: string;
  operators: string[];
  stage?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  // The value `updatedAt` held at the moment this squad was last pushed to (or
  // pulled from, in agreement with) the account. Synced iff this equals `updatedAt`
  // exactly — any local edit bumps `updatedAt` and immediately breaks that equality.
  syncedAt?: string;
}

export interface LocalSolution {
  id: string;
  challengeId: string;
  name: string;
  operators: string[];
  stage?: string;
  createdAt: string;
  updatedAt: string;
  // See LocalSquad.syncedAt — same convention.
  syncedAt?: string;
}

// Records saved before `updatedAt` existed won't have it once read back out of
// localStorage — fall back to createdAt so old data still sorts sensibly
// instead of floating to the bottom (or crashing on `undefined.localeCompare`).
function sortByRecency<T extends { createdAt: string; updatedAt: string }>(records: T[]): T[] {
  return [...records].sort((a, b) => (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt));
}

function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function getLocalSquads(): LocalSquad[] {
  try {
    return sortByRecency(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  } catch {
    return [];
  }
}

export function saveLocalSquads(squads: LocalSquad[]): void {
  localStorage.setItem(KEY, JSON.stringify(squads));
}

export function addLocalSquad(data: Omit<LocalSquad, 'id' | 'createdAt' | 'updatedAt'>): LocalSquad {
  const now = new Date().toISOString();
  const squad: LocalSquad = { ...data, id: genId(), createdAt: now, updatedAt: now };
  saveLocalSquads([...getLocalSquads(), squad]);
  return squad;
}

export function updateLocalSquad(id: string, data: Omit<LocalSquad, 'id' | 'createdAt' | 'updatedAt'>): void {
  saveLocalSquads(getLocalSquads().map((s) => s.id === id ? { ...s, ...data, updatedAt: new Date().toISOString() } : s));
}

export function deleteLocalSquad(id: string): void {
  saveLocalSquads(getLocalSquads().filter((s) => s.id !== id));
}

// Records a successful account push/pull without touching `updatedAt` — marking a
// squad synced must not itself look like a local edit, or it would immediately
// re-flag as unsynced (see LocalSquad.syncedAt).
export function markSquadSynced(id: string, syncedAt: string): void {
  saveLocalSquads(getLocalSquads().map((s) => s.id === id ? { ...s, syncedAt } : s));
}

export function isSquadSynced(squad: LocalSquad): boolean {
  return squad.syncedAt === squad.updatedAt;
}

export function gameIdToNum(gameId: string): number {
  return parseInt(gameId.match(/^char_(\d+)_/)?.[1] ?? '0', 10);
}

// ── Challenge solutions ───────────────────────────────────────────────────────

const SOLUTIONS_KEY = 'arknights-solutions';

export function getLocalSolutions(): LocalSolution[] {
  try {
    return sortByRecency(JSON.parse(localStorage.getItem(SOLUTIONS_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

export function saveLocalSolutions(solutions: LocalSolution[]): void {
  localStorage.setItem(SOLUTIONS_KEY, JSON.stringify(solutions));
}

export function addLocalSolution(data: Omit<LocalSolution, 'id' | 'createdAt' | 'updatedAt'>): LocalSolution {
  const now = new Date().toISOString();
  const solution: LocalSolution = { ...data, id: genId(), createdAt: now, updatedAt: now };
  localStorage.setItem(SOLUTIONS_KEY, JSON.stringify([...getLocalSolutions(), solution]));
  return solution;
}

export function updateLocalSolution(id: string, data: Omit<LocalSolution, 'id' | 'createdAt' | 'updatedAt'>): void {
  localStorage.setItem(SOLUTIONS_KEY, JSON.stringify(
    getLocalSolutions().map((r) => r.id === id ? { ...r, ...data, updatedAt: new Date().toISOString() } : r)
  ));
}

export function deleteLocalSolution(id: string): void {
  localStorage.setItem(SOLUTIONS_KEY, JSON.stringify(getLocalSolutions().filter((r) => r.id !== id)));
}

// See markSquadSynced/isSquadSynced above — same convention.
export function markSolutionSynced(id: string, syncedAt: string): void {
  localStorage.setItem(SOLUTIONS_KEY, JSON.stringify(
    getLocalSolutions().map((s) => s.id === id ? { ...s, syncedAt } : s)
  ));
}

export function isSolutionSynced(solution: LocalSolution): boolean {
  return solution.syncedAt === solution.updatedAt;
}

// ── Created challenges ───────────────────────────────────────────────────────

const CHALLENGES_KEY = 'arknights-challenges-created';

export interface LocalChallenge {
  shareId: string;
  name: string;
  stage?: string;
  slotCount: number;
  constraints: ChallengeConstraints;
  createdAt: string;
  updatedAt: string;
  // See LocalSquad.syncedAt — same convention.
  syncedAt?: string;
}

export function getLocalChallenges(): LocalChallenge[] {
  try {
    return sortByRecency(JSON.parse(localStorage.getItem(CHALLENGES_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

export function saveLocalChallenges(challenges: LocalChallenge[]): void {
  localStorage.setItem(CHALLENGES_KEY, JSON.stringify(challenges));
}

// Doubles as the edit path (ChallengeBuilderPage re-saves via this same
// function for both a brand-new challenge and an existing one), so an
// existing shareId's original createdAt is preserved rather than stamped
// over — only updatedAt should move on an edit.
export function addLocalChallenge(data: Omit<LocalChallenge, 'createdAt' | 'updatedAt'>): LocalChallenge {
  const now = new Date().toISOString();
  const existing = getLocalChallenges().find((c) => c.shareId === data.shareId);
  const challenge: LocalChallenge = { ...data, createdAt: existing?.createdAt ?? now, updatedAt: now };
  const deduped = getLocalChallenges().filter((c) => c.shareId !== data.shareId);
  localStorage.setItem(CHALLENGES_KEY, JSON.stringify([challenge, ...deduped]));
  return challenge;
}

export function updateLocalChallenge(shareId: string, data: Omit<LocalChallenge, 'shareId' | 'createdAt' | 'updatedAt'>): void {
  localStorage.setItem(CHALLENGES_KEY, JSON.stringify(
    getLocalChallenges().map((c) => c.shareId === shareId ? { ...c, ...data, updatedAt: new Date().toISOString() } : c)
  ));
}

export function deleteLocalChallenge(shareId: string): void {
  localStorage.setItem(CHALLENGES_KEY, JSON.stringify(getLocalChallenges().filter((c) => c.shareId !== shareId)));
}

// See markSquadSynced/isSquadSynced above — same convention.
export function markChallengeSynced(shareId: string, syncedAt: string): void {
  localStorage.setItem(CHALLENGES_KEY, JSON.stringify(
    getLocalChallenges().map((c) => c.shareId === shareId ? { ...c, syncedAt } : c)
  ));
}

export function isChallengeSynced(challenge: LocalChallenge): boolean {
  return challenge.syncedAt === challenge.updatedAt;
}

// ── Squad share URLs ─────────────────────────────────────────────────────────

export function buildShareUrl(squad: Pick<LocalSquad, 'name' | 'operators' | 'stage'>): string {
  const params = new URLSearchParams();
  params.set('name', squad.name);
  params.set('ops', squad.operators.map(gameIdToNum).join(','));
  if (squad.stage) params.set('stage', squad.stage);
  return `${window.location.origin}/builder?${params}`;
}

// ── Challenge share URLs ──────────────────────────────────────────────────────

export function buildChallengeUrl(data: { name: string; stage?: string; constraints: ChallengeConstraints }): string {
  const encoded = btoa(JSON.stringify(data));
  return `${window.location.origin}/challenge/view?d=${encodeURIComponent(encoded)}`;
}

/**
 * Share link for a saved solution: the challenge's own link plus the
 * solution's name and operators, in the same `name`/`ops` form as
 * buildShareUrl. ChallengeReceivedPage reads them back to open the solution
 * editor prefilled, as a new unsaved solution for whoever opens it.
 *
 * @param challengeUrl absolute link to the challenge itself — a
 *   buildChallengeUrl link, or `${origin}/challenge/${shareId}`
 */
export function buildSolutionUrl(
  challengeUrl: string,
  solution: Pick<LocalSolution, 'name' | 'operators'>,
): string {
  const url = new URL(challengeUrl);
  url.searchParams.set('name', solution.name);
  url.searchParams.set('ops', solution.operators.map(gameIdToNum).join(','));
  return url.toString();
}
export function decodeChallengeUrl(d: string): { name: string; stage?: string; constraints: ChallengeConstraints } {
  return JSON.parse(atob(decodeURIComponent(d)));
}

export function challengeUrlId(d: string): string {
  let h = 5381;
  for (let i = 0; i < d.length; i++) h = ((h << 5) + h) ^ d.charCodeAt(i);
  return 'url_' + (h >>> 0).toString(16);
}
