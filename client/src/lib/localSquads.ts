import type { ChallengeContent } from '../types';

const KEY = 'arknights-squads';

export interface LocalSquad {
  id: string;
  name: string;
  operators: string[];
  /** A Stage's stageId, not its code, which several stages can share. */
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
  // The id of the challenge in this browser, or challengeUrlId for one opened
  // from a link.
  challengeId: string;
  // The challenge as it was when the solution was last saved. Absent on older
  // records. Read it through challengeForSolution.
  challenge?: ChallengeContent;
  name: string;
  operators: string[];
  /** A Stage's stageId, not its code, which several stages can share. */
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
  return [...records].sort((a, b) =>
    (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt),
  );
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

export function addLocalSquad(
  data: Omit<LocalSquad, 'id' | 'createdAt' | 'updatedAt'>,
): LocalSquad {
  const now = new Date().toISOString();
  const squad: LocalSquad = { ...data, id: genId(), createdAt: now, updatedAt: now };
  saveLocalSquads([...getLocalSquads(), squad]);
  return squad;
}

export function updateLocalSquad(
  id: string,
  data: Omit<LocalSquad, 'id' | 'createdAt' | 'updatedAt'>,
): void {
  saveLocalSquads(
    getLocalSquads().map((s) =>
      s.id === id ? { ...s, ...data, updatedAt: new Date().toISOString() } : s,
    ),
  );
}

export function deleteLocalSquad(id: string): void {
  saveLocalSquads(getLocalSquads().filter((s) => s.id !== id));
}

// Records a successful account push/pull without touching `updatedAt` — marking a
// squad synced must not itself look like a local edit, or it would immediately
// re-flag as unsynced (see LocalSquad.syncedAt).
export function markSquadSynced(id: string, syncedAt: string): void {
  saveLocalSquads(getLocalSquads().map((s) => (s.id === id ? { ...s, syncedAt } : s)));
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

export function addLocalSolution(
  data: Omit<LocalSolution, 'id' | 'createdAt' | 'updatedAt'>,
): LocalSolution {
  const now = new Date().toISOString();
  const solution: LocalSolution = { ...data, id: genId(), createdAt: now, updatedAt: now };
  localStorage.setItem(SOLUTIONS_KEY, JSON.stringify([...getLocalSolutions(), solution]));
  return solution;
}

export function updateLocalSolution(
  id: string,
  data: Omit<LocalSolution, 'id' | 'createdAt' | 'updatedAt'>,
): void {
  localStorage.setItem(
    SOLUTIONS_KEY,
    JSON.stringify(
      getLocalSolutions().map((r) =>
        r.id === id ? { ...r, ...data, updatedAt: new Date().toISOString() } : r,
      ),
    ),
  );
}

export function deleteLocalSolution(id: string): void {
  localStorage.setItem(
    SOLUTIONS_KEY,
    JSON.stringify(getLocalSolutions().filter((r) => r.id !== id)),
  );
}

/**
 * The challenge a solution is for. Prefers this browser's own challenge, which
 * may have been edited since, over the copy stored with the solution. Undefined
 * if there is neither: an older solution whose challenge isn't saved here.
 */
export function challengeForSolution(
  solution: Pick<LocalSolution, 'challengeId' | 'challenge'>,
): ChallengeContent | undefined {
  const own = getLocalChallenges().find((c) => c.id === solution.challengeId);
  return own ? challengeContent(own) : solution.challenge;
}

// See markSquadSynced/isSquadSynced above — same convention.
export function markSolutionSynced(id: string, syncedAt: string): void {
  localStorage.setItem(
    SOLUTIONS_KEY,
    JSON.stringify(getLocalSolutions().map((s) => (s.id === id ? { ...s, syncedAt } : s))),
  );
}

export function isSolutionSynced(solution: LocalSolution): boolean {
  return solution.syncedAt === solution.updatedAt;
}

// ── Created challenges ───────────────────────────────────────────────────────

const CHALLENGES_KEY = 'arknights-challenges-created';

export interface LocalChallenge extends ChallengeContent {
  id: string;
  slotCount: number;
  createdAt: string;
  updatedAt: string;
  // See LocalSquad.syncedAt — same convention.
  syncedAt?: string;
}

/** Just the shareable part of a challenge, without local ids or timestamps. */
export function challengeContent({ name, stage, constraints }: ChallengeContent): ChallengeContent {
  return { name, stage, constraints };
}

export function getLocalChallenges(): LocalChallenge[] {
  try {
    // Older records keep their id under `shareId`.
    const records: (LocalChallenge & { shareId?: string })[] = JSON.parse(
      localStorage.getItem(CHALLENGES_KEY) ?? '[]',
    );
    return sortByRecency(records.map(({ shareId, ...c }) => ({ ...c, id: c.id ?? shareId! })));
  } catch {
    return [];
  }
}

export function saveLocalChallenges(challenges: LocalChallenge[]): void {
  localStorage.setItem(CHALLENGES_KEY, JSON.stringify(challenges));
}

export function addLocalChallenge(
  data: Omit<LocalChallenge, 'id' | 'createdAt' | 'updatedAt'>,
): LocalChallenge {
  const now = new Date().toISOString();
  const challenge: LocalChallenge = { ...data, id: genId(), createdAt: now, updatedAt: now };
  saveLocalChallenges([challenge, ...getLocalChallenges()]);
  return challenge;
}

export function updateLocalChallenge(
  id: string,
  data: Omit<LocalChallenge, 'id' | 'createdAt' | 'updatedAt'>,
): void {
  saveLocalChallenges(
    getLocalChallenges().map((c) =>
      c.id === id ? { ...c, ...data, updatedAt: new Date().toISOString() } : c,
    ),
  );
}

export function deleteLocalChallenge(id: string): void {
  saveLocalChallenges(getLocalChallenges().filter((c) => c.id !== id));
}

// See markSquadSynced/isSquadSynced above — same convention.
export function markChallengeSynced(id: string, syncedAt: string): void {
  saveLocalChallenges(getLocalChallenges().map((c) => (c.id === id ? { ...c, syncedAt } : c)));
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

export function buildChallengeUrl(challenge: ChallengeContent): string {
  // btoa only accepts Latin-1, so encode as UTF-8 bytes first; a name can be
  // in any language.
  const bytes = new TextEncoder().encode(JSON.stringify(challengeContent(challenge)));
  const encoded = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
  return `${window.location.origin}/challenge/view?d=${encodeURIComponent(encoded)}`;
}

/**
 * Share link for a saved solution: the challenge's own link plus the
 * solution's name and operators, in the same `name`/`ops` form as
 * buildShareUrl. ChallengeReceivedPage reads them back to open the solution
 * editor prefilled, as a new unsaved solution for whoever opens it.
 *
 * @param challengeUrl absolute link to the challenge itself, from
 *   buildChallengeUrl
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

/**
 * Reads the `d` value of a buildChallengeUrl link.
 *
 * @throws if it's damaged or isn't a challenge, so a broken link shows as not
 *   found instead of failing while rendering
 */
export function decodeChallengeUrl(d: string): ChallengeContent {
  const bytes = Uint8Array.from(atob(d), (c) => c.charCodeAt(0));
  const { name, stage, constraints } = JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(bytes),
  );
  if (typeof name !== 'string' || !Array.isArray(constraints?.slots))
    throw new Error('Not a challenge link');
  return { name, stage, constraints };
}

export function challengeUrlId(d: string): string {
  let h = 5381;
  for (let i = 0; i < d.length; i++) h = ((h << 5) + h) ^ d.charCodeAt(i);
  return 'url_' + (h >>> 0).toString(16);
}
