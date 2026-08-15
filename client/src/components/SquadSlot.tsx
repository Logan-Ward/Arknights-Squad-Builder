import type { Operator } from '../types';
import InfoTooltip from './InfoTooltip';

interface Props {
  index: number;
  operator?: Operator;
  onRemove?: () => void;
  onClick?: () => void;
  active?: boolean;
  pinned?: boolean;
  constrained?: boolean;
  requirementLabel?: string;
  requirementRarity?: string;
  disabled?: boolean;
  warning?: string;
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

export default function SquadSlot({ index, operator, onRemove, onClick, active, pinned, constrained, requirementLabel, requirementRarity, disabled, warning }: Props) {
  // Beyond the max team size, a slot can never be filled while solving — show
  // it as disabled rather than hiding it, so the grid stays a stable
  // reference point regardless of the team size constraint (matches the
  // challenge builder's own disabled-slot treatment).
  if (disabled) {
    return (
      <div className="operator-card squad-slot squad-slot-empty squad-slot-disabled" aria-disabled="true">
        <div className="operator-avatar-placeholder">
          <span className="material-symbols-sharp" aria-hidden="true">block</span>
        </div>
        <div className="operator-info">
          <span className="operator-name">Disabled</span>
          <span className="operator-class" style={{ visibility: 'hidden' }}>x</span>
          <span className="operator-rarity" style={{ visibility: 'hidden' }}>6*</span>
        </div>
      </div>
    );
  }

  const interactive = !!onClick;
  const clickable = interactive && !pinned;

  let borderColor: string;
  let borderStyle: 'solid' | 'dashed';
  if (interactive) {
    // Solution builder: every slot defaults to a dashed border colored by
    // rarity (neutral if not yet filled); only the selected slot goes solid.
    // A warning (unmet challenge requirement) overrides the rarity color,
    // matching the challenge builder's infeasible-slot treatment.
    borderColor = warning ? 'var(--alert)' : operator ? (RARITY_COLORS[operator.rarity] ?? 'var(--edge)') : 'var(--edge)';
    borderStyle = active ? 'solid' : 'dashed';
  } else {
    // Plain display (e.g. Squad Builder grid): solid rarity border, no
    // selection concept.
    borderColor = operator ? (RARITY_COLORS[operator.rarity] ?? 'var(--edge)') : 'transparent';
    borderStyle = 'solid';
  }

  const className = [
    'operator-card',
    'squad-slot',
    operator ? '' : 'squad-slot-empty',
    constrained ? 'squad-slot-constrained' : '',
    active ? 'squad-slot-active' : '',
    clickable ? 'squad-slot-clickable' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={className}
      style={{ borderColor, borderStyle }}
      onClick={clickable ? onClick : undefined}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={clickable ? (e) => e.key === 'Enter' && onClick!() : undefined}
    >
      {warning && <InfoTooltip className="slot-warning" icon="warning" label={warning} />}
      {operator?.imageUrl ? (
        <img src={operator.imageUrl} alt={operator.name} className="operator-avatar" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
      ) : (
        <div className="operator-avatar-placeholder">
          {operator ? operator.name[0] : <span className="material-symbols-sharp" aria-hidden="true">man_3</span>}
        </div>
      )}
      <div className="operator-info">
        <span className="operator-name">{operator ? operator.name : (requirementLabel ?? `Slot ${index + 1}`)}</span>
        <span className="operator-class" style={operator ? undefined : { visibility: 'hidden' }}>
          {operator?.operatorClass ?? 'x'}
        </span>
        <span className="operator-rarity" style={operator || requirementRarity ? undefined : { visibility: 'hidden' }}>
          {operator ? `${operator.rarity}*` : (requirementRarity || '6*')}
        </span>
      </div>
      {onRemove ? (
        <button
          className="slot-remove"
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          aria-label="Remove operator"
        >
          <span className="material-symbols-sharp" aria-hidden="true">dangerous</span>
        </button>
      ) : pinned ? (
        <span
          className="slot-remove slot-locked"
          role="img"
          aria-label="Pinned — cannot be removed"
          title="Pinned — cannot be removed"
        >
          <span className="material-symbols-sharp" aria-hidden="true">lock</span>
        </span>
      ) : null}
    </div>
  );
}
