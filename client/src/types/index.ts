export type OperatorClass =
  'Vanguard' | 'Guard' | 'Defender' | 'Sniper' | 'Caster' | 'Medic' | 'Supporter' | 'Specialist';

export interface Operator {
  _id: string;
  gameId: string;
  name: string;
  operatorClass: OperatorClass;
  subclass: string;
  rarity: 1 | 2 | 3 | 4 | 5 | 6;
  imageUrl: string;
  tags: string[];
  factions: string[];
  artists: string[];
}

export interface Squad {
  _id: string;
  clientId: string;
  name: string;
  operators: string[];
  userId: string;
  /** A Stage's stageId, not its code, which several stages can share. */
  stage?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export type SessionDuration = '30d' | '90d' | 'forever';

export interface Stage {
  code: string;
  name: string;
  apCost: number;
  dangerLevel: string;
  stageId: string;
  zoneId: string;
}

export interface OperatorFilters {
  operatorClass?: OperatorClass | '';
  rarity?: number | '';
  faction?: string;
  artist?: string;
  search?: string;
}

export interface ChallengeSlot {
  operatorClass?: string;
  subclass?: string;
  rarity?: number;
  rarityMode?: 'exact' | 'atMost';
  requiredGameId?: string;
}

export interface ChallengeConstraints {
  starLimit?: number;
  teamSize?: number;
  faction?: string;
  artist?: string;
  // Named teamRarity (not rarity) to stay unambiguous next to ChallengeSlot's
  // own per-slot rarity/rarityMode fields.
  teamRarity?: number;
  teamRarityMode?: 'exact' | 'atMost';
  slots: ChallengeSlot[];
}

/** Everything needed to show, solve or share a challenge; what a challenge link carries. */
export interface ChallengeContent {
  name: string;
  /** A Stage's stageId, not its code, which several stages can share. */
  stage?: string;
  constraints: ChallengeConstraints;
}

/** An account's synced copy of a challenge. */
export interface Challenge extends ChallengeContent {
  _id: string;
  clientId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Solution {
  _id: string;
  clientId: string;
  name: string;
  challengeId: string;
  challenge?: ChallengeContent;
  operators: string[];
  /** A Stage's stageId, not its code, which several stages can share. */
  stage?: string;
  createdAt: string;
  updatedAt: string;
}
