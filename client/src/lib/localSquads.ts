import type { ChallengeConstraints } from '../types';

const KEY = 'arknights-squads';

export interface LocalSquad {
  id: string;
  name: string;
  operators: string[];
  stage?: string;
  notes?: string;
  createdAt: string;
}

export interface LocalSolution {
  id: string;
  challengeId: string;
  name: string;
  operators: string[];
  stage?: string;
  createdAt: string;
}

function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function getLocalSquads(): LocalSquad[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function saveLocalSquads(squads: LocalSquad[]): void {
  localStorage.setItem(KEY, JSON.stringify(squads));
}

export function addLocalSquad(data: Omit<LocalSquad, 'id' | 'createdAt'>): LocalSquad {
  const squad: LocalSquad = { ...data, id: genId(), createdAt: new Date().toISOString() };
  saveLocalSquads([...getLocalSquads(), squad]);
  return squad;
}

export function updateLocalSquad(id: string, data: Omit<LocalSquad, 'id' | 'createdAt'>): void {
  saveLocalSquads(getLocalSquads().map((s) => s.id === id ? { ...s, ...data } : s));
}

export function deleteLocalSquad(id: string): void {
  saveLocalSquads(getLocalSquads().filter((s) => s.id !== id));
}

export function gameIdToNum(gameId: string): number {
  return parseInt(gameId.match(/^char_(\d+)_/)?.[1] ?? '0', 10);
}

// ── Challenge solutions ───────────────────────────────────────────────────────

const SOLUTIONS_KEY = 'arknights-solutions';

export function getLocalSolutions(): LocalSolution[] {
  try {
    return JSON.parse(localStorage.getItem(SOLUTIONS_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function addLocalSolution(data: Omit<LocalSolution, 'id' | 'createdAt'>): LocalSolution {
  const solution: LocalSolution = { ...data, id: genId(), createdAt: new Date().toISOString() };
  localStorage.setItem(SOLUTIONS_KEY, JSON.stringify([...getLocalSolutions(), solution]));
  return solution;
}

export function updateLocalSolution(id: string, data: Omit<LocalSolution, 'id' | 'createdAt'>): void {
  localStorage.setItem(SOLUTIONS_KEY, JSON.stringify(
    getLocalSolutions().map((r) => r.id === id ? { ...r, ...data } : r)
  ));
}

export function deleteLocalSolution(id: string): void {
  localStorage.setItem(SOLUTIONS_KEY, JSON.stringify(getLocalSolutions().filter((r) => r.id !== id)));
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
}

export function getLocalChallenges(): LocalChallenge[] {
  try {
    return JSON.parse(localStorage.getItem(CHALLENGES_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function addLocalChallenge(data: Omit<LocalChallenge, 'createdAt'>): LocalChallenge {
  const challenge: LocalChallenge = { ...data, createdAt: new Date().toISOString() };
  const deduped = getLocalChallenges().filter((c) => c.shareId !== data.shareId);
  localStorage.setItem(CHALLENGES_KEY, JSON.stringify([challenge, ...deduped]));
  return challenge;
}

export function updateLocalChallenge(shareId: string, data: Omit<LocalChallenge, 'shareId' | 'createdAt'>): void {
  localStorage.setItem(CHALLENGES_KEY, JSON.stringify(
    getLocalChallenges().map((c) => c.shareId === shareId ? { ...c, ...data } : c)
  ));
}

export function deleteLocalChallenge(shareId: string): void {
  localStorage.setItem(CHALLENGES_KEY, JSON.stringify(getLocalChallenges().filter((c) => c.shareId !== shareId)));
}

// ── Squad share URLs ─────────────────────────────────────────────────────────

export function buildShareUrl(squad: Pick<LocalSquad, 'name' | 'operators' | 'stage'>): string {
  const params = new URLSearchParams();
  params.set('name', squad.name);
  params.set('ops', squad.operators.map(gameIdToNum).join(','));
  if (squad.stage) params.set('stage', squad.stage);
  return `${window.location.origin}/share?${params}`;
}

// ── Challenge share URLs ──────────────────────────────────────────────────────

export function buildChallengeUrl(data: { name: string; stage?: string; constraints: ChallengeConstraints }): string {
  const encoded = btoa(JSON.stringify(data));
  return `${window.location.origin}/challenge/view?d=${encodeURIComponent(encoded)}`;
}

export function decodeChallengeUrl(d: string): { name: string; stage?: string; constraints: ChallengeConstraints } {
  return JSON.parse(atob(decodeURIComponent(d)));
}

export function challengeUrlId(d: string): string {
  let h = 5381;
  for (let i = 0; i < d.length; i++) h = ((h << 5) + h) ^ d.charCodeAt(i);
  return 'url_' + (h >>> 0).toString(16);
}
