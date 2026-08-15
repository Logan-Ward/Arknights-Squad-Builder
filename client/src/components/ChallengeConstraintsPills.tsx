import type { ChallengeConstraints } from '../types';

interface ChallengeConstraintsPillsProps {
  constraints: ChallengeConstraints;
  factionNames: Record<string, string>;
}

export default function ChallengeConstraintsPills({ constraints, factionNames }: ChallengeConstraintsPillsProps) {
  const hasConstraints = !!constraints.teamSize || constraints.starLimit !== undefined ||
    !!constraints.faction || !!constraints.artist || constraints.teamRarity !== undefined;
  if (!hasConstraints) return null;

  return (
    <div className="challenge-constraints-row">
      {constraints.teamSize && (
        <span className="challenge-constraint-pill">Max team: <span className="data-value">{constraints.teamSize}</span></span>
      )}
      {constraints.starLimit !== undefined && (
        <span className="challenge-constraint-pill">Star limit: <span className="data-value">{constraints.starLimit}</span></span>
      )}
      {constraints.faction && (
        <span className="challenge-constraint-pill">
          Faction: {factionNames[constraints.faction] ?? constraints.faction}
        </span>
      )}
      {constraints.artist && (
        <span className="challenge-constraint-pill">
          Artist: {constraints.artist}
        </span>
      )}
      {constraints.teamRarity !== undefined && (
        <span className="challenge-constraint-pill">
          Rarity: {constraints.teamRarityMode === 'atMost' ? `≤${constraints.teamRarity}` : `=${constraints.teamRarity}`}*
        </span>
      )}
    </div>
  );
}
