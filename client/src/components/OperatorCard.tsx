import { useState } from 'react';
import type { Operator } from '../types';

interface Props {
  operator: Operator;
  selected?: boolean;
  owned?: boolean;
  onClick?: () => void;
}

// Rarity is a value step, not a decoration: amber is reserved for the single
// 6★ spotlight tier; 1-5★ step down through the neutral greyscale tokens.
const RARITY_COLORS: Record<number, string> = {
  6: 'var(--amber)',
  5: 'var(--ink)',
  4: 'var(--ink-dim)',
  3: 'var(--ink-faint)',
  2: 'var(--edge)',
  1: 'var(--hairline)',
};

export default function OperatorCard({ operator, selected, owned, onClick }: Props) {
  const borderColor = RARITY_COLORS[operator.rarity] ?? 'var(--edge)';
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`operator-card${selected ? ' selected' : ''}${owned === false ? ' not-owned' : ''}`}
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
        <span className="operator-class">{operator.operatorClass}</span>
        <span className="operator-rarity">{operator.rarity}*</span>
      </div>
      {selected && <div className="selected-badge">✓</div>}
    </div>
  );
}
