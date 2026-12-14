import type { Operator } from '../types';
import InfoTooltip from './InfoTooltip';
import { RarityStars, RARITY_COLORS } from './OperatorCard';
import Icon from './Icon';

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
  // Branch icon font slug (see slotIconSlug in SlotCard.tsx) for a
  // class/subclass-constrained slot's placeholder icon — ignored once the
  // slot is filled, or when it's unconstrained (falls back to the generic
  // "any operator" icon), matching the challenge builder's own slot icons.
  requirementIconSlug?: string;
  disabled?: boolean;
  warning?: string;
  // Hides the operator-class line's text while keeping the line's height
  // reserved, matching OperatorCard's own hideClass prop.
  hideClass?: boolean;
}

export default function SquadSlot({
  index,
  operator,
  onRemove,
  onClick,
  active,
  pinned,
  constrained,
  requirementLabel,
  requirementRarity,
  requirementIconSlug,
  disabled,
  warning,
  hideClass,
}: Props) {
  // Beyond the max team size, a slot can never be filled while solving — show
  // it as disabled rather than hiding it, so the grid stays a stable
  // reference point regardless of the team size constraint (matches the
  // challenge builder's own disabled-slot treatment).
  if (disabled) {
    return (
      <div
        className="operator-card squad-slot squad-slot-empty squad-slot-disabled"
        aria-disabled="true"
      >
        <div className="operator-avatar-placeholder">
          <Icon name="block" />
        </div>
        <div className="operator-info">
          <span className="operator-name">Disabled</span>
          <span className="operator-class" style={{ visibility: 'hidden' }}>
            x
          </span>
          <span className="operator-rarity" style={{ visibility: 'hidden' }}>
            6*
          </span>
        </div>
      </div>
    );
  }

  const interactive = !!onClick;
  const clickable = interactive && !pinned;

  let borderColor: string;
  let borderStyle: 'solid' | 'dashed';
  let borderWidth: number | undefined;
  if (pinned) {
    // A pinned slot can't be selected or edited, so it shouldn't speak in the
    // same border language (dashed rarity color / solid-when-active) used to
    // signal that — that channel is reserved for editable slots. It gets the
    // plain hairline instead; the lock badge is what actually communicates
    // "fixed".
    borderColor = 'var(--hairline)';
    borderStyle = 'solid';
    borderWidth = 1;
  } else if (interactive) {
    // Solution builder: every slot defaults to a dashed border colored by
    // rarity once filled; only the selected slot goes solid. An unfilled slot
    // stays ink-dim (matching the challenge builder's own constrained/"Any
    // Operator" slots) until an operator gives it a real rarity color. A
    // warning (unmet challenge requirement) overrides both, matching the
    // challenge builder's infeasible-slot treatment.
    borderColor = warning
      ? 'var(--alert)'
      : operator
        ? (RARITY_COLORS[operator.rarity] ?? 'var(--edge)')
        : 'var(--ink-dim)';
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
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={className}
      style={{ borderColor, borderStyle, borderWidth }}
      onClick={clickable ? onClick : undefined}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              // Enter/Space on a nested control (remove button, etc.) bubbles up
              // here too — only treat it as "select this slot" when it originated
              // on the container itself, so the nested control's own action wins.
              if (e.target !== e.currentTarget) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick!();
              }
            }
          : undefined
      }
    >
      {warning && <InfoTooltip className="slot-warning" icon="warning" label={warning} />}
      {operator ? (
        operator.imageUrl ? (
          <img
            src={operator.imageUrl}
            alt={operator.name}
            className="operator-avatar"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="operator-avatar-placeholder">{operator.name[0]}</div>
        )
      ) : (
        <div className="constraint-icon">
          {constrained && requirementIconSlug ? (
            <span className={`ak ak-regular ak-${requirementIconSlug}`}></span>
          ) : (
            // Any Operator — same generic icon the challenge builder uses for
            // an unconstrained slot.
            <Icon name="man_3" />
          )}
        </div>
      )}
      <div className="operator-info">
        <span className="operator-name">
          {operator ? operator.name : (requirementLabel ?? `Slot ${index + 1}`)}
        </span>
        <span
          className={`operator-class${operator && !hideClass ? '' : ' operator-class-hidden'}`}
          style={operator && !hideClass ? undefined : { visibility: 'hidden' }}
        >
          {operator && !hideClass ? operator.operatorClass : 'x'}
        </span>
        <span
          className="operator-rarity"
          style={operator || requirementRarity ? undefined : { visibility: 'hidden' }}
          aria-label={operator ? `${operator.rarity}-star rarity` : undefined}
        >
          {operator ? <RarityStars rarity={operator.rarity} /> : requirementRarity || '6*'}
        </span>
      </div>
      {/* Pinned indicator (top-left) and remove action (top-right) are
          independent badges — see .slot-remove.slot-locked for the position
          override — rather than one replacing the other. */}
      {pinned && (
        <InfoTooltip
          className="slot-remove slot-locked"
          icon="lock"
          label="Pinned — cannot be removed, and not subject to this challenge's team-wide constraints"
        />
      )}
      {onRemove && (
        <button
          className="slot-remove"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          aria-label="Remove operator"
        >
          <Icon name="dangerous" />
        </button>
      )}
    </div>
  );
}
