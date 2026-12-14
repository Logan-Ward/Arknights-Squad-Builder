import { useState } from 'react';
import type { Operator } from '../types';
import Icon from './Icon';

interface Props {
  operator: Operator;
  selected?: boolean;
  onClick?: () => void;
  // Hides the operator-class line's text while keeping the line's height
  // reserved, for contexts (the challenge builder's constraint picker) where
  // class/subclass is picked via a separate card rather than shown as a label.
  hideClass?: boolean;
}

// Rarity is a value step, not a decoration: amber is reserved for the single
// 6★ spotlight tier; 1-5★ step down through the neutral greyscale tokens.
// Shared with SquadSlot and ChallengeBuilderPage so a rarity maps to the same
// border color everywhere it's shown, whether on a picker card or a slot.
export const RARITY_COLORS: Record<number, string> = {
  6: 'var(--amber)',
  5: 'var(--ink)',
  4: 'var(--ink-dim)',
  3: 'var(--ink-faint)',
  2: 'var(--edge)',
  1: 'var(--hairline)',
};

// Shared with SquadSlot and ChallengeBuilderPage's own squad-grid rendering,
// so a filled slot's rarity reads the same way everywhere an actual
// operator (not a slot requirement) is shown.
export function RarityStars({ rarity }: { rarity: number }) {
  return (
    <>
      {Array.from({ length: rarity }, (_, i) => (
        <Icon key={i} name="star" filled />
      ))}
    </>
  );
}

export default function OperatorCard({ operator, selected, onClick, hideClass }: Props) {
  const borderColor = RARITY_COLORS[operator.rarity] ?? 'var(--edge)';
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`operator-card${selected ? ' selected' : ''}`}
      style={{ borderColor }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
    >
      {operator.imageUrl && !imgFailed ? (
        <img
          src={operator.imageUrl}
          alt={operator.name}
          className="operator-avatar"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="operator-avatar-placeholder">{operator.name[0]}</div>
      )}
      <div className="operator-info">
        <span className="operator-name">{operator.name}</span>
        <span
          className={`operator-class${hideClass ? ' operator-class-hidden' : ''}`}
          style={hideClass ? { visibility: 'hidden' } : undefined}
        >
          {hideClass ? 'x' : operator.operatorClass}
        </span>
        <span className="operator-rarity" aria-label={`${operator.rarity}-star rarity`}>
          <RarityStars rarity={operator.rarity} />
        </span>
      </div>
      {selected && <div className="selected-badge">✓</div>}
    </div>
  );
}
