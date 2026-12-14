import type { ChallengeConstraints } from '../types';

interface ChallengeConstraintsPillsProps {
  constraints: ChallengeConstraints;
  factionNames: Record<string, string>;
}

// Reserves the exact height a real constraints row would take up, invisibly —
// so a card without constraints (a Squad card, or a constraint-free
// challenge/solution) still lines up with one that has them, instead of
// leaving list rows at inconsistent heights depending on what a given card
// happens to contain.
export function ConstraintsRowSpacer() {
  return (
    <div className="challenge-constraints-row" aria-hidden="true">
      <span className="challenge-constraint-pill" style={{ visibility: 'hidden' }}>
        —
      </span>
    </div>
  );
}

export default function ChallengeConstraintsPills({
  constraints,
  factionNames,
}: ChallengeConstraintsPillsProps) {
  const hasConstraints =
    !!constraints.teamSize ||
    constraints.starLimit !== undefined ||
    !!constraints.faction ||
    !!constraints.artist ||
    constraints.teamRarity !== undefined;
  if (!hasConstraints) return <ConstraintsRowSpacer />;

  return (
    <div className="challenge-constraints-row">
      {constraints.teamSize && (
        <span className="challenge-constraint-pill">
          Squad Limit: <span className="data-value">{constraints.teamSize}</span>
        </span>
      )}
      {constraints.starLimit !== undefined && (
        <span className="challenge-constraint-pill">
          Star Limit: <span className="data-value">{constraints.starLimit}</span>
        </span>
      )}
      {constraints.faction && (
        <span className="challenge-constraint-pill">
          Faction: {factionNames[constraints.faction] ?? constraints.faction}
        </span>
      )}
      {constraints.artist && (
        <span className="challenge-constraint-pill">Artist: {constraints.artist}</span>
      )}
      {constraints.teamRarity !== undefined && (
        <span className="challenge-constraint-pill">
          Team Rarity:{' '}
          <span className="data-value">
            {constraints.teamRarityMode === 'atMost'
              ? `≤${constraints.teamRarity}`
              : constraints.teamRarity}
            *
          </span>
        </span>
      )}
    </div>
  );
}
