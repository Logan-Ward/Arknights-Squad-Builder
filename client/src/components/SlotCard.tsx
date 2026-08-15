import type { ChallengeSlot } from '../types';

const AVATAR_BASE = 'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/avatar';

export const CLASS_ICONS: Record<string, string> = {
  Vanguard: 'vanguard',
  Guard: 'guard',
  Defender: 'defender',
  Sniper: 'sniper',
  Caster: 'caster',
  Medic: 'medic',
  Supporter: 'supporter',
  Specialist: 'specialist',
};

export const SLUG_OVERRIDES: Record<string, string> = {
  'blast-caster': 'blast', 'chain-caster': 'chain', 'core-caster': 'core',
  'mech-accord-caster': 'mech-accord', 'mystic-caster': 'mystic', 'phalanx-caster': 'phalanx',
  'primal-caster': 'primal', 'shaper-caster': 'shaper', 'splash-caster': 'splash',
  'chain-medic': 'chain-healer', 'incantation-medic': 'incantation',
  'multi-target-medic': 'multi-target', 'wandering-medic': 'wandering',
  'medic': 'physician',
  'primal-guard': 'primal-fighter',
};

export const SUBCLASS_DISPLAY_NAMES: Record<string, string> = {
  'Blast Caster': 'Blast', 'Chain Caster': 'Chain', 'Core Caster': 'Core',
  'Mech-accord Caster': 'Mech-accord', 'Mystic Caster': 'Mystic', 'Phalanx Caster': 'Phalanx',
  'Primal Caster': 'Primal', 'Shaper Caster': 'Shaper', 'Splash Caster': 'Splash',
  'Medic': 'Single-target', 'Chain Medic': 'Chain', 'Incantation Medic': 'Incantation',
  'Multi-target Medic': 'Multi-target', 'Wandering Medic': 'Wandering',
  'Primal Guard': 'Primal',
};

export function subclassToSlug(subclass: string): string {
  const raw = subclass.toLowerCase().replace(/\s+/g, '-');
  return SLUG_OVERRIDES[raw] ?? raw;
}

export function slotIconSlug(slot: ChallengeSlot): string {
  if (slot.subclass) return subclassToSlug(slot.subclass);
  if (slot.operatorClass) return CLASS_ICONS[slot.operatorClass] ?? 'pioneer';
  return 'pioneer';
}

export function rarityLabel(slot: ChallengeSlot): string {
  if (slot.rarity === undefined) return '';
  return slot.rarityMode === 'atMost' ? `≤${slot.rarity}*` : `${slot.rarity}*`;
}

interface SlotCardProps {
  slot: ChallengeSlot;
}

export default function SlotCard({ slot }: SlotCardProps) {
  const rarity = rarityLabel(slot);

  if (slot.requiredGameId) {
    return (
      <div className="slot-avatar-wrap">
        <div className="slot-avatar-icon">
          <img
            src={`${AVATAR_BASE}/${slot.requiredGameId}.png`}
            alt={slot.requiredGameId.replace(/^char_\d+_/, '')}
            loading="lazy"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
        </div>
        <span className="slot-rarity-label data-value" style={{ visibility: rarity ? 'visible' : 'hidden' }}>
          {rarity || '6*'}
        </span>
      </div>
    );
  }

  return (
    <div className="slot-avatar-wrap">
      <div className="slot-avatar-icon">
        {slot.operatorClass || slot.subclass ? (
          <span className={`ak ak-regular ak-${slotIconSlug(slot)}`}></span>
        ) : (
          // Any Operator — same generic icon the solution builder uses for an
          // unfilled/unconstrained slot.
          <span className="material-symbols-sharp" aria-hidden="true">man_3</span>
        )}
      </div>
      <span className="slot-rarity-label data-value" style={{ visibility: rarity ? 'visible' : 'hidden' }}>
        {rarity || '6*'}
      </span>
    </div>
  );
}
