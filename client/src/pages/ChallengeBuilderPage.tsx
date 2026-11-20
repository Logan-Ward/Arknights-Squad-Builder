import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { challenges as challengesApi, factions as factionsApi, operators as operatorsApi } from '../api';
import { addLocalChallenge, getLocalChallenges, buildChallengeUrl } from '../lib/localSquads';
import { useAuth } from '../context/AuthContext';
import type { ChallengeConstraints, ChallengeSlot, Operator, OperatorClass, OperatorFilters } from '../types';
import BuilderHeader from '../components/BuilderHeader';
import InfoTooltip from '../components/InfoTooltip';
import OperatorCard, { RarityStars, RARITY_COLORS } from '../components/OperatorCard';
import OperatorFilter from '../components/OperatorFilter';
import StageSelector from '../components/StageSelector';
import SquadStrip, { type StripCell } from '../components/SquadStrip';
import { CLASS_ICONS, SUBCLASS_DISPLAY_NAMES, subclassToSlug, slotIconSlug, rarityLabel } from '../components/SlotCard';

const MAX_CHALLENGE_SLOTS = 12;
const AVATAR_BASE = 'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/avatar';

const CLASSES: OperatorClass[] = [
  'Vanguard', 'Guard', 'Defender', 'Sniper', 'Caster', 'Medic', 'Supporter', 'Specialist',
];

function hasConstraint(slot: ChallengeSlot): boolean {
  return !!(slot.operatorClass || slot.subclass || slot.requiredGameId || slot.rarity !== undefined);
}

// ── ConstraintCard (class / subclass — branch icon font) ─────────────────────

interface ConstraintCardProps {
  iconSlug: string;
  name: string;
  selected: boolean;
  onClick: () => void;
}

function ConstraintCard({ iconSlug, name, selected, onClick }: ConstraintCardProps) {
  return (
    <div
      className={`operator-card${selected ? ' selected' : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
    >
      <div className="constraint-icon">
        <span className={`ak ak-regular ak-${iconSlug}`}></span>
      </div>
      <div className="operator-info">
        <span className="operator-name">{name}</span>
        {/* No subline text — class/subclass is already the card's identity,
            not a separate attribute — but the line stays reserved so card
            heights match the operator cards alongside them in the grid. */}
        <span className="operator-class" style={{ visibility: 'hidden' }}>x</span>
        <span className="operator-rarity">—</span>
      </div>
      {selected && <div className="selected-badge">✓</div>}
    </div>
  );
}

// ── ChallengeBuilderPage ─────────────────────────────────────────────────────

export default function ChallengeBuilderPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const editShareId = searchParams.get('edit');

  const [allOperators, setAllOperators] = useState<Operator[]>([]);
  const [allFactions, setAllFactions] = useState<{ id: string; name: string }[]>([]);
  const [challengeName, setChallengeName] = useState('');
  const [stage, setStage] = useState('');
  const [starLimit, setStarLimit] = useState<number | ''>('');
  const [teamSize, setTeamSize] = useState<number | ''>('');
  const [teamFaction, setTeamFaction] = useState('');
  const [teamArtist, setTeamArtist] = useState('');
  const [teamRarity, setTeamRarity] = useState<number | ''>('');
  const [teamRarityMode, setTeamRarityMode] = useState<'exact' | 'atMost'>('exact');
  const [slots, setSlots] = useState<ChallengeSlot[]>([]);
  const [filters, setFilters] = useState<OperatorFilters>({});
  const [showClasses, setShowClasses] = useState(true);
  // Which slot is targeted for replacement by the next picker click — separate
  // from editingSlotIndex, which only controls the rarity modal. Mirrors the
  // solution builder's activeSlot, but here a pick replaces the slot's
  // constraint instead of filling a squad position.
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [editingSlotIndex, setEditingSlotIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const modalContentRef = useRef<HTMLDivElement>(null);
  const modalCloseRef = useRef<HTMLButtonElement>(null);
  const modalPreviousFocusRef = useRef<HTMLElement | null>(null);

  // Without this the modal opens with focus still wherever it was on the page
  // (the ✎ button that opened it), forcing a keyboard user to tab through the
  // rest of the page to reach it — move focus onto its close button as soon
  // as it renders (the container itself is never a focus target: it isn't
  // interactive, and a tabIndex on it would give it its own outline). On
  // close — however it closes — hand focus back to whatever triggered it,
  // same as any other dialog.
  useEffect(() => {
    if (editingSlotIndex === null) return;
    modalPreviousFocusRef.current = document.activeElement as HTMLElement | null;
    modalCloseRef.current?.focus();
    return () => modalPreviousFocusRef.current?.focus();
  }, [editingSlotIndex]);

  // Tab/Shift+Tab must stay inside the modal while it's open, and Escape
  // closes it — both are standard dialog keyboard behavior with no native
  // equivalent here since this isn't a <dialog> element.
  const handleModalKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key === 'Escape') {
      setEditingSlotIndex(null);
      return;
    }
    if (e.key !== 'Tab') return;
    const focusable = modalContentRef.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
    );
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  useEffect(() => {
    operatorsApi.list().then(setAllOperators).catch(() => {});
    factionsApi.list().then(setAllFactions).catch(() => {});
  }, []);

  useEffect(() => {
    // Both the "create" and "edit" routes share this one mounted component
    // instance (only the `edit` query param differs), so leftover state from
    // whichever challenge was open before must be cleared on every navigation
    // here, not just populated over when there's a challenge to load.
    setSaved(false);
    setCopied(false);
    setError('');
    setSelectedSlotIndex(null);
    setEditingSlotIndex(null);

    if (!editShareId) {
      setChallengeName('');
      setStage('');
      setStarLimit('');
      setTeamSize('');
      setTeamFaction('');
      setTeamArtist('');
      setTeamRarity('');
      setTeamRarityMode('exact');
      setSlots([]);
      return;
    }
    const populate = (c: { name: string; stage?: string; constraints: ChallengeConstraints }) => {
      setChallengeName(c.name);
      setStage(c.stage ?? '');
      setStarLimit(c.constraints.starLimit ?? '');
      setTeamSize(c.constraints.teamSize ?? '');
      setTeamFaction(c.constraints.faction ?? '');
      setTeamArtist(c.constraints.artist ?? '');
      setTeamRarity(c.constraints.teamRarity ?? '');
      setTeamRarityMode(c.constraints.teamRarityMode ?? 'exact');
      // Legacy challenges saved before the maxRarity/minRarity → rarity/rarityMode
      // rename can come back from the API with those slots cast to `null` —
      // drop them rather than crashing the whole builder.
      setSlots(c.constraints.slots.filter((s): s is ChallengeSlot => s != null));
    };
    challengesApi.get(editShareId)
      .then(populate)
      .catch(() => {
        const local = getLocalChallenges().find((c) => c.shareId === editShareId);
        if (local) populate(local);
        else setError('Failed to load challenge for editing.');
      });
  }, [editShareId]);

  const subclassesByClass = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const op of allOperators) {
      if (!map[op.operatorClass]) map[op.operatorClass] = [];
      if (!map[op.operatorClass].includes(op.subclass)) map[op.operatorClass].push(op.subclass);
    }
    for (const k of Object.keys(map)) map[k].sort();
    return map;
  }, [allOperators]);

  const allSubclasses = useMemo(() =>
    CLASSES.flatMap((cls) =>
      (subclassesByClass[cls] ?? []).map((sub) => ({ operatorClass: cls, subclass: sub }))
    ),
    [subclassesByClass]
  );

  const opById = useMemo(() => {
    const map: Record<string, Operator> = {};
    for (const op of allOperators) map[op.gameId] = op;
    return map;
  }, [allOperators]);

  // ── star limit ───────────────────────────────────────────────────────────────
  // Only pinned operators have a known rarity while building the challenge —
  // class/subclass slots don't commit to one until someone solves it — so the
  // budget is tracked against pins only, same as the solution builder tracks
  // it against the operators actually placed.

  const usedStars = useMemo(
    () => slots.reduce((sum, s) => sum + (s.requiredGameId ? (opById[s.requiredGameId]?.rarity ?? 0) : 0), 0),
    [slots, opById]
  );
  const starBudget = starLimit !== '' ? Number(starLimit) - usedStars : Infinity;
  const starLimitExceeded = starLimit !== '' && usedStars > Number(starLimit);

  // ── squad-level constraint matching ─────────────────────────────────────────
  // Shared by the feasibility check and the class/subclass picker below. Pinned
  // operators are deliberately exempt from these — see infeasibleSlots.

  // `rarityOverride` is a slot's own rarity/rarityMode, when one is set — it
  // always wins over the squad-wide Team Rarity, same override order used
  // everywhere else a slot's rarity is resolved.
  const matchesTeamConstraints = (op: Operator, rarityOverride?: Pick<ChallengeSlot, 'rarity' | 'rarityMode'>) => {
    if (teamFaction && !op.factions.includes(teamFaction)) return false;
    if (teamArtist && !op.artists.includes(teamArtist)) return false;
    const rarity = rarityOverride?.rarity ?? (teamRarity !== '' ? teamRarity : undefined);
    const rarityMode = rarityOverride?.rarity !== undefined ? rarityOverride.rarityMode : teamRarityMode;
    if (rarity === undefined) return true;
    return rarityMode === 'atMost' ? op.rarity <= rarity : op.rarity === rarity;
  };

  // ── squad-wide feasibility check ────────────────────────────────────────────
  // Independent of any slot: if the team faction/artist/rarity constraints
  // don't overlap in a single real operator (most likely when faction and
  // artist are both set), NO slot can ever be filled while solving — even an
  // unconstrained one — so this must be caught even when there are zero slots.

  const teamConstraintsError = useMemo(() => {
    if (!allOperators.length) return '';
    if (!teamFaction && !teamArtist && teamRarity === '') return '';
    if (allOperators.some((op) => matchesTeamConstraints(op))) return '';
    const factionName = teamFaction ? (allFactions.find((f) => f.id === teamFaction)?.name ?? teamFaction) : '';
    const parts = [
      teamFaction ? `the ${factionName} faction` : '',
      teamArtist ? `the ${teamArtist} artist` : '',
      teamRarity !== '' ? `the ${teamRarityMode === 'atMost' ? `≤${teamRarity}` : `=${teamRarity}`}-Star rarity` : '',
    ].filter(Boolean);
    return `No operator satisfies ${parts.join(' and ')} constraint${parts.length > 1 ? 's' : ''} together — this challenge can never be solved.`;
  }, [allOperators, teamFaction, teamArtist, teamRarity, teamRarityMode, allFactions]);

  // ── feasibility check ───────────────────────────────────────────────────────
  // A slot with zero possible operators is a dead end for whoever solves the
  // challenge — check every slot against its own class/subclass/rarity plus
  // the global faction/artist/rarity constraints, and against operators already
  // claimed by other pinned slots (one operator can't fill two slots at once).
  // Pinned slots (an exact requiredGameId) are skipped entirely: a player may
  // deliberately pin an operator that breaks a squad-wide constraint (e.g. a
  // 6* support unit in an otherwise-3*-only squad), so pinning always succeeds.

  const describeSlotConstraint = (slot: ChallengeSlot): string => {
    const parts: string[] = [];
    // "Subclass Class" reads as a name (e.g. "Centurion Guard"), matching how
    // the game refers to subclasses — never "Class Subclass".
    if (slot.subclass) {
      const subclassName = SUBCLASS_DISPLAY_NAMES[slot.subclass] ?? slot.subclass;
      parts.push(slot.operatorClass ? `${subclassName} ${slot.operatorClass}` : subclassName);
    } else if (slot.operatorClass) {
      parts.push(slot.operatorClass);
    }
    const r = rarityLabel(slot);
    if (r) parts.push(r);
    return parts.join(' · ') || 'Any';
  };

  const infeasibleSlots = useMemo(() => {
    if (!allOperators.length) return new Map<number, string>();
    const reasons = new Map<number, string>();
    const factionName = teamFaction ? (allFactions.find((f) => f.id === teamFaction)?.name ?? teamFaction) : '';
    const pinnedElsewhere = new Set(slots.map((s) => s.requiredGameId).filter((id): id is string => !!id));

    slots.forEach((slot, i) => {
      if (slot.requiredGameId) {
        // Same operator pinned to more than one slot — that's unsolvable,
        // since only one of the pins could ever actually be filled.
        const duplicateIndex = slots.findIndex((s, j) => j !== i && s.requiredGameId === slot.requiredGameId);
        if (duplicateIndex !== -1) {
          const opName = opById[slot.requiredGameId]?.name ?? 'This operator';
          reasons.set(i, `${opName} is already pinned to slot ${duplicateIndex + 1} — an operator can only fill one slot.`);
        }
        return;
      }
      // A slot's own rarity constraint overrides the squad-wide Team Rarity —
      // it only falls back to the team-wide value when the slot itself has
      // no rarity set, matching how the solution builder resolves it.
      const usesTeamRarity = slot.rarity === undefined && teamRarity !== '';
      const effectiveRarity = slot.rarity ?? (teamRarity !== '' ? teamRarity : undefined);
      const effectiveRarityMode = slot.rarity !== undefined ? slot.rarityMode : teamRarityMode;

      const hasCandidate = allOperators.some((op) => {
        if (slot.operatorClass && op.operatorClass !== slot.operatorClass) return false;
        if (slot.subclass && op.subclass !== slot.subclass) return false;
        if (effectiveRarity !== undefined) {
          if (effectiveRarityMode === 'atMost') { if (op.rarity > effectiveRarity) return false; }
          else if (op.rarity !== effectiveRarity) return false;
        }
        if (teamFaction && !op.factions.includes(teamFaction)) return false;
        if (teamArtist && !op.artists.includes(teamArtist)) return false;
        if (pinnedElsewhere.has(op.gameId)) return false;
        return true;
      });
      if (!hasCandidate) {
        const constraintDesc = [
          teamFaction ? `the ${factionName} faction constraint` : '',
          teamArtist ? `the ${teamArtist} artist constraint` : '',
          usesTeamRarity ? `the ${teamRarityMode === 'atMost' ? `≤${teamRarity}` : `=${teamRarity}`}-Star squad constraint` : '',
        ].filter(Boolean).join(' and ');
        reasons.set(i, `No operators match ${describeSlotConstraint(slot)}${constraintDesc ? ` with ${constraintDesc}` : ''}.`);
      }
    });

    return reasons;
  }, [slots, allOperators, teamFaction, teamArtist, teamRarity, teamRarityMode, allFactions, opById]);

  // ── selection queries ───────────────────────────────────────────────────────

  const isOperatorSelected = (gameId: string) =>
    slots.some((s) => s.requiredGameId === gameId);

  // ── toggle handlers ─────────────────────────────────────────────────────────

  const resetLink = () => { setCopied(false); setSaved(false); };

  // A max team size caps how many slots can ever be filled — adding more
  // constraints than that just creates dead entries no solver could ever
  // reach, so it's the effective ceiling whenever it's set and tighter than
  // the absolute grid size.
  const slotCap = teamSize !== '' ? Math.min(Number(teamSize), MAX_CHALLENGE_SLOTS) : MAX_CHALLENGE_SLOTS;

  // Writes a slot at `index`, padding with empty ("Any Operator") slots up to
  // it rather than leaving a hole — a hole would serialize to `null` and
  // crash every reader that assumes slots are always objects.
  const setSlotAt = (index: number, newSlot: ChallengeSlot) => {
    setSlots((prev) => {
      const next = [...prev];
      while (next.length <= index) next.push({});
      next[index] = newSlot;
      return next;
    });
    resetLink();
  };

  // When nothing is selected, a pick fills the earliest slot that's still
  // completely open — including a gap left behind by a removed constraint —
  // rather than always tacking on at the end. Otherwise constraining slot 1
  // and slot 3, then deselecting and picking again, would land in slot 4
  // instead of the open slot 2.
  const findOpenSlotIndex = (): number | null => {
    for (let i = 0; i < slotCap; i++) {
      if (i >= slots.length || !hasConstraint(slots[i])) return i;
    }
    return null;
  };

  const toggleClass = (cls: string) => {
    if (selectedSlotIndex !== null) {
      const existing = slots[selectedSlotIndex];
      setSlotAt(selectedSlotIndex, { operatorClass: cls as OperatorClass, rarity: existing?.rarity, rarityMode: existing?.rarityMode });
      return;
    }
    const openIndex = findOpenSlotIndex();
    if (openIndex === null) return;
    setSlotAt(openIndex, { operatorClass: cls as OperatorClass });
  };

  const toggleSubclass = (cls: string, sub: string) => {
    if (selectedSlotIndex !== null) {
      const existing = slots[selectedSlotIndex];
      setSlotAt(selectedSlotIndex, { operatorClass: cls as OperatorClass, subclass: sub, rarity: existing?.rarity, rarityMode: existing?.rarityMode });
      return;
    }
    const openIndex = findOpenSlotIndex();
    if (openIndex === null) return;
    setSlotAt(openIndex, { operatorClass: cls as OperatorClass, subclass: sub });
  };

  const toggleOperator = (op: Operator) => {
    if (isOperatorSelected(op.gameId)) {
      setSlots((prev) => prev.filter((s) => s.requiredGameId !== op.gameId));
      resetLink();
      return;
    }
    if (selectedSlotIndex !== null) {
      setSlotAt(selectedSlotIndex, { requiredGameId: op.gameId });
      return;
    }
    const openIndex = findOpenSlotIndex();
    if (openIndex === null) return;
    setSlotAt(openIndex, { requiredGameId: op.gameId });
  };

  const removeSlot = (index: number) => {
    setSlots((prev) => {
      // Clearing a slot back to "Any Operator" in place, not splicing it out —
      // splicing would shift every constrained slot after it left by one,
      // silently reassigning constraints the user never touched.
      const next = prev.map((s, i) => (i === index ? {} : s));
      while (next.length > 0 && !hasConstraint(next[next.length - 1])) next.pop();
      return next;
    });
    setSelectedSlotIndex(null);
    resetLink();
  };

  const updateSlot = (index: number, patch: Partial<ChallengeSlot>) => {
    if (index >= slots.length) resetLink();
    setSlots((prev) => {
      if (index < prev.length) {
        return prev.map((s, i) => (i === index ? { ...s, ...patch } : s));
      }
      // Editing a not-yet-materialized "Any Operator" slot beyond the current
      // array — pad with empty (unconstrained) slots up to it rather than
      // leaving a hole, which would serialize to `null` and crash every
      // reader that assumes slots are always objects.
      const next = [...prev];
      while (next.length < index) next.push({});
      next.push({ ...patch });
      return next;
    });
  };

  // ── generate ────────────────────────────────────────────────────────────────

  const handleGenerate = async () => {
    setError('');
    setLoading(true);
    try {
      const name = challengeName.trim() || 'Untitled Challenge';
      const constraints: ChallengeConstraints = {
        slots,
        ...(starLimit !== '' ? { starLimit: Number(starLimit) } : {}),
        ...(teamSize !== '' ? { teamSize: Number(teamSize) } : {}),
        ...(teamFaction ? { faction: teamFaction } : {}),
        ...(teamArtist ? { artist: teamArtist } : {}),
        ...(teamRarity !== '' ? { teamRarity: Number(teamRarity), teamRarityMode } : {}),
      };
      if (editShareId) {
        // Editing an existing challenge: it may already have a server-side record (created
        // while logged in, or by anonymous seeding) even if this session is anonymous, so
        // always try to push the edit to the server first — PUT requires no auth, same as
        // POST/GET — and only fall back to a local-only save if no server record exists.
        let synced: { name: string; stage?: string; constraints: ChallengeConstraints } | null = null;
        try {
          synced = await challengesApi.update(editShareId, { name, stage: stage || undefined, constraints });
        } catch {
          // No server-side record for this challenge — keep the edit local-only.
        }
        addLocalChallenge({
          shareId: editShareId,
          name: synced?.name ?? name,
          stage: synced?.stage ?? (stage || undefined),
          slotCount: slots.length,
          constraints: synced?.constraints ?? constraints,
        });
      } else if (user) {
        const challenge = await challengesApi.create({ name, stage: stage || undefined, constraints });
        addLocalChallenge({ shareId: challenge.shareId, name: challenge.name, stage: challenge.stage, slotCount: slots.length, constraints: challenge.constraints });
      } else {
        const localId = Date.now().toString(36) + Math.random().toString(36).slice(2);
        addLocalChallenge({ shareId: localId, name, stage: stage || undefined, slotCount: slots.length, constraints });
      }
      setSaved(true);
    } catch {
      setError(`Failed to ${editShareId ? 'save' : 'create'} challenge. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    const name = challengeName.trim() || 'Untitled Challenge';
    const constraints: ChallengeConstraints = {
      slots,
      ...(starLimit !== '' ? { starLimit: Number(starLimit) } : {}),
      ...(teamSize !== '' ? { teamSize: Number(teamSize) } : {}),
      ...(teamFaction ? { faction: teamFaction } : {}),
      ...(teamArtist ? { artist: teamArtist } : {}),
      ...(teamRarity !== '' ? { teamRarity: Number(teamRarity), teamRarityMode } : {}),
    };
    navigator.clipboard.writeText(buildChallengeUrl({ name, stage: stage || undefined, constraints }));
    setCopied(true);
  };

  // ── filtered picker items ───────────────────────────────────────────────────

  const q = (filters.search ?? '').toLowerCase();

  // Only an explicitly selected slot's own rarity pre-filters the picker (an
  // auto-targeted-but-unselected open slot never has one set anyway, since
  // it's still completely unconstrained).
  const selectedSlot = selectedSlotIndex !== null ? slots[selectedSlotIndex] : undefined;

  // Nothing selected and no open slot left for a pick to auto-target — every
  // slot up to the cap already has a constraint, so clicking anything in the
  // picker would have nowhere to go. Same idle state as the solution
  // builder's "select a slot" tip, just for a different reason.
  const noSlotToFill = selectedSlotIndex === null && findOpenSlotIndex() === null;

  // Class/subclass cards represent a whole category of operators, so — unlike
  // the individual operator cards below — they're worth pre-filtering against
  // the squad-level constraints: a category with zero operators that could
  // ever satisfy them would just create an infeasible slot the user has to
  // notice and undo. A slot's own rarity constraint (if set) overrides the
  // squad-wide one here too, same as it would once actually applied.
  // A category card also has to hide once the operator search filters (rarity/
  // faction/artist) rule out every member — same reasoning as matchesTeamConstraints
  // above, just against the picker's own filter panel instead of the squad-wide one.
  const matchesSearchFilters = (op: Operator) => {
    if (filters.rarity && op.rarity !== filters.rarity) return false;
    if (filters.faction && !op.factions.includes(filters.faction)) return false;
    if (filters.artist && !op.artists.includes(filters.artist)) return false;
    return true;
  };

  const filteredClasses = CLASSES.filter((cls) => {
    if (filters.operatorClass && filters.operatorClass !== cls) return false;
    if (q && !cls.toLowerCase().includes(q)) return false;
    // Re-picking the exact class this slot already has (with no subclass)
    // would just reassign the same value — not a real change.
    if (selectedSlot && selectedSlot.operatorClass === cls && !selectedSlot.subclass) return false;
    if (!allOperators.some((op) => op.operatorClass === cls && matchesTeamConstraints(op, selectedSlot) && matchesSearchFilters(op))) return false;
    return true;
  });

  const filteredSubclasses = allSubclasses.filter(({ operatorClass, subclass }) => {
    if (filters.operatorClass && filters.operatorClass !== operatorClass) return false;
    if (q && !subclass.toLowerCase().includes(q) && !operatorClass.toLowerCase().includes(q)) return false;
    if (selectedSlot && selectedSlot.operatorClass === operatorClass && selectedSlot.subclass === subclass) return false;
    if (!allOperators.some((op) => op.operatorClass === operatorClass && op.subclass === subclass && matchesTeamConstraints(op, selectedSlot) && matchesSearchFilters(op))) return false;
    return true;
  });

  // Individual operator cards are how a user pins an exact operator to a slot —
  // pinned operators are deliberately exempt from squad-level constraints (see
  // infeasibleSlots above), so this list must NOT filter on faction/artist/rarity.
  // The star limit is the one exception: pinning is what spends the budget, so
  // an operator that would blow it stays off the list entirely.
  const filteredOperators = allOperators.filter((op) => {
    if (filters.operatorClass && op.operatorClass !== filters.operatorClass) return false;
    if (filters.rarity && op.rarity !== filters.rarity) return false;
    if (filters.faction && !op.factions.includes(filters.faction)) return false;
    if (filters.artist && !op.artists.includes(filters.artist)) return false;
    if (q) {
      const wordStarts = (text: string) =>
        text.toLowerCase().split(/\W+/).some((word) => word.startsWith(q));
      if (!op.name.toLowerCase().includes(q) && !wordStarts(op.operatorClass)) return false;
    }
    if (isOperatorSelected(op.gameId)) return false;
    if (starBudget < op.rarity) return false;
    return true;
  });

  const artistOptions = useMemo(() =>
    [...new Set(allOperators.flatMap((op) => op.artists))].sort((a, b) => a.localeCompare(b)),
    [allOperators]
  );

  // ── slot grid ───────────────────────────────────────────────────────────────

  const numTeamSize = teamSize !== '' ? Number(teamSize) : 0;
  const displaySlotCount = MAX_CHALLENGE_SLOTS;

  // SquadStrip mirrors the grid in miniature: a pinned operator's avatar, a
  // class/subclass icon, a rarity-only slot's label, or empty for an "Any
  // Operator" slot.
  const squadPanelRef = useRef<HTMLDivElement>(null);
  const usableSlotCount = numTeamSize > 0 ? Math.min(numTeamSize, MAX_CHALLENGE_SLOTS) : MAX_CHALLENGE_SLOTS;
  const stripCells: StripCell[] = Array.from({ length: displaySlotCount }, (_, i) => {
    if (i >= usableSlotCount) return { disabled: true };
    const slot = slots[i];
    if (!slot) return {};
    if (slot.requiredGameId) {
      return { content: <img src={`${AVATAR_BASE}/${slot.requiredGameId}.png`} alt="" /> };
    }
    const iconSlug = slotIconSlug(slot);
    if (iconSlug) return { content: <span className={`ak ak-regular ak-${iconSlug}`} /> };
    const rarity = rarityLabel(slot);
    return { content: rarity ? <span className="data-value">{rarity}</span> : undefined };
  });
  const constrainedCount = slots.slice(0, usableSlotCount).filter(hasConstraint).length;
  // A slot not yet in `slots[]` is still a real, editable "Any Operator" slot
  // — it just hasn't had a rarity set yet — so fall back to `{}` rather than
  // null, keeping the rarity modal open for it like any other slot.
  const editingSlot = editingSlotIndex !== null ? (slots[editingSlotIndex] ?? {}) : null;

  return (
    <div className="builder-page challenge-builder-page">
      {/* ── top: slot grid + stage/constraints ── */}
      <div className="builder-top">
        <div className="builder-panel" ref={squadPanelRef}>
          <BuilderHeader
            eyebrowText={editShareId ? 'Editing Challenge' : 'New Challenge'}
            tooltipLabel={editShareId
              ? 'Saving will overwrite this challenge’s existing save.'
              : 'Saving will create a new challenge.'}
            countLabel="Challenge Squad"
            nameValue={challengeName}
            onNameChange={setChallengeName}
            namePlaceholder="Challenge name…"
            saveLabel={loading ? 'Saving…' : saved ? 'Saved!' : 'Save'}
            saveGhostLabel="Saved!"
            onSave={handleGenerate}
            saveDisabled={loading || infeasibleSlots.size > 0 || !!teamConstraintsError || starLimitExceeded}
            copyLabel={copied ? 'Copied!' : 'Copy Link'}
            copyGhostLabel="Copy Link"
            onCopyLink={handleCopy}
            copyDisabled={infeasibleSlots.size > 0 || !!teamConstraintsError}
          />

          <div className="squad-grid">
              {Array.from({ length: displaySlotCount }).map((_, i) => {
                const slot = slots[i];

                if (slot?.requiredGameId) {
                  const op = opById[slot.requiredGameId];
                  const displayName = op?.name ?? slot.requiredGameId.replace(/^char_\d+_/, '');
                  const avatarUrl = `${AVATAR_BASE}/${slot.requiredGameId}.png`;
                  const infeasible = infeasibleSlots.get(i);
                  const selectThisSlot = () => setSelectedSlotIndex((prev) => (prev === i ? null : i));
                  return (
                    <div
                      key={i}
                      className="operator-card squad-slot squad-slot-clickable"
                      style={{
                        borderColor: infeasible ? 'var(--alert)' : op ? (RARITY_COLORS[op.rarity] ?? 'var(--edge)') : 'var(--amber)',
                        borderStyle: selectedSlotIndex === i ? 'solid' : 'dashed',
                      }}
                      onClick={selectThisSlot}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        // A keydown on the nested remove button bubbles up here too —
                        // only select the slot when it originated on the container
                        // itself, so the remove button's own action wins instead.
                        if (e.target !== e.currentTarget) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          selectThisSlot();
                        }
                      }}
                    >
                      {infeasible && <InfoTooltip className="slot-warning" icon="warning" label={infeasible} />}
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        className="operator-avatar"
                        loading="lazy"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                      <div className="operator-info">
                        <span className="operator-name">{displayName}</span>
                        <span className="operator-class" style={{ visibility: 'hidden' }}>x</span>
                        <span
                          className="operator-rarity"
                          style={op ? undefined : { visibility: 'hidden' }}
                          aria-label={op ? `${op.rarity}-star rarity` : undefined}
                        >
                          {op ? <RarityStars rarity={op.rarity} /> : '6*'}
                        </span>
                      </div>
                      {/* Pinned indicator (top-left) and remove action (top-right) are
                          independent badges — a pin here is still removable, unlike the
                          solution builder's locked pin, so both show at once. */}
                      <InfoTooltip
                        className="slot-remove slot-locked"
                        icon="lock"
                        label="Pinned operator — not subject to this challenge's team-wide constraints"
                      />
                      <button className="slot-remove" onClick={(e) => { e.stopPropagation(); removeSlot(i); }} aria-label="Remove">
                        <span className="material-symbols-sharp" aria-hidden="true">dangerous</span>
                      </button>
                    </div>
                  );
                }

                // Beyond the max team size, a slot can never be filled while solving —
                // show it as disabled rather than hiding it, so the 12-slot grid stays
                // a stable reference point regardless of the team size constraint.
                const isDisabled = numTeamSize > 0 && i >= numTeamSize;
                if (isDisabled) {
                  return (
                    <div key={i} className="operator-card squad-slot squad-slot-empty squad-slot-disabled" aria-disabled="true">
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

                // Class/subclass-constrained slot, or a not-yet-materialized "Any
                // Operator" slot — every non-disabled cell presents as a real,
                // editable slot by default and only enters `slots[]` once a rarity
                // is actually set on it (see updateSlot).
                const effectiveSlot = slot ?? {};
                const label = SUBCLASS_DISPLAY_NAMES[effectiveSlot.subclass ?? ''] ?? effectiveSlot.subclass ?? effectiveSlot.operatorClass ?? 'Any Operator';
                const infeasibleConstraint = infeasibleSlots.get(i);
                const rarity = rarityLabel(effectiveSlot);
                const iconSlug = slotIconSlug(effectiveSlot);
                // A slot can be materialized as an empty `{}` just by padding past it
                // to reach a later slot (see setSlotAt/updateSlot) — that's an
                // implementation detail, not something the user set, so it must stay
                // visually identical to an untouched "Any Operator" placeholder: no
                // remove button, since removing it would just shift every slot after
                // it left with nothing to show for it.
                const slotHasConstraint = hasConstraint(effectiveSlot);
                const selectThisSlot = () => setSelectedSlotIndex((prev) => (prev === i ? null : i));
                return (
                  <div
                    key={i}
                    className="operator-card squad-slot squad-slot-clickable"
                    style={{
                      borderColor: infeasibleConstraint ? 'var(--alert)' : 'var(--ink-dim)',
                      borderStyle: selectedSlotIndex === i ? 'solid' : 'dashed',
                    }}
                    onClick={selectThisSlot}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      // A keydown on a nested control (remove/edit-rarity buttons)
                      // bubbles up here too — only select the slot when it
                      // originated on the container itself, so the nested
                      // control's own action wins instead.
                      if (e.target !== e.currentTarget) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        selectThisSlot();
                      }
                    }}
                  >
                    {infeasibleConstraint && <InfoTooltip className="slot-warning" icon="warning" label={infeasibleConstraint} />}
                    <div className="constraint-icon">
                      {iconSlug ? (
                        <span className={`ak ak-regular ak-${iconSlug}`}></span>
                      ) : (
                        // Any Operator — same generic icon the solution builder uses
                        // for an unfilled/unconstrained slot.
                        <span className="material-symbols-sharp" aria-hidden="true">man_3</span>
                      )}
                    </div>
                    <div className="operator-info">
                      <span className="operator-name">{label}</span>
                      {/* No subline text — class/subclass is already the card's name, not a
                          separate attribute. An empty <span> would collapse to 0 height
                          (unlike visibility:hidden with text), shrinking the whole grid row,
                          so a hidden placeholder still reserves the line. */}
                      <span className="operator-class" style={{ visibility: 'hidden' }}>x</span>
                      <span className="operator-rarity" style={rarity ? undefined : { visibility: 'hidden' }}>{rarity || '6*'}</span>
                    </div>
                    {slotHasConstraint && (
                      <button className="slot-remove" onClick={(e) => { e.stopPropagation(); removeSlot(i); }} aria-label="Remove">
                        <span className="material-symbols-sharp" aria-hidden="true">dangerous</span>
                      </button>
                    )}
                    <button
                      className="slot-edit-rarity"
                      onClick={(e) => { e.stopPropagation(); setSelectedSlotIndex(i); setEditingSlotIndex(i); }}
                      aria-label="Edit rarity"
                    >✎</button>
                  </div>
                );
              })}
            </div>

          {error && <p className="error-msg">{error}</p>}
        </div>

        <div className="stage-panel">
          <StageSelector
            value={stage}
            onChange={(code) => { setStage(code); resetLink(); }}
          />
          <div className="challenge-constraints-inputs">
            <div className="challenge-constraint-row">
              <div className="slot-field">
                <label className={starLimitExceeded ? 'label-with-info' : undefined}>
                  Star Total
                  {starLimitExceeded && (
                    <InfoTooltip
                      icon="warning"
                      className="label-warning"
                      label={`Pinned operators total ${usedStars} stars, over the ${starLimit} limit — remove a pin or raise the limit before saving.`}
                    />
                  )}
                </label>
                <input
                  type="number"
                  value={starLimit}
                  onChange={(e) => { setStarLimit(e.target.value ? Number(e.target.value) : ''); resetLink(); }}
                  min={1}
                  max={72}
                  placeholder="No limit"
                  className="slot-number-input"
                />
              </div>
              <div className="slot-field">
                <label>Max team size</label>
                <input
                  type="number"
                  value={teamSize}
                  onChange={(e) => { setTeamSize(e.target.value ? Number(e.target.value) : ''); resetLink(); }}
                  min={1}
                  max={12}
                  placeholder="No limit"
                  className="slot-number-input"
                />
              </div>
            </div>
            <div className="challenge-constraint-row">
              <div className="slot-field">
                <label className={teamConstraintsError && teamRarity !== '' ? 'label-with-info' : undefined}>
                  Team rarity
                  {teamConstraintsError && teamRarity !== '' && (
                    <InfoTooltip icon="warning" className="label-warning" label={teamConstraintsError} />
                  )}
                </label>
                <select
                  value={teamRarity}
                  onChange={(e) => {
                    const val = e.target.value ? Number(e.target.value) : '';
                    setTeamRarity(val);
                    resetLink();
                  }}
                  className="slot-number-input"
                >
                  <option value="">No restriction</option>
                  {[1, 2, 3, 4, 5, 6].map((r) => <option key={r} value={r}>{r}*</option>)}
                </select>
              </div>
              <div className="slot-field">
                <label>Specificity</label>
                <select
                  value={teamRarityMode}
                  onChange={(e) => { setTeamRarityMode(e.target.value as 'exact' | 'atMost'); resetLink(); }}
                  className="slot-number-input"
                  disabled={teamRarity === ''}
                >
                  <option value="exact">=</option>
                  <option value="atMost">≤</option>
                </select>
              </div>
            </div>
            <div className="slot-field">
              <label className={teamConstraintsError && teamFaction ? 'label-with-info' : undefined}>
                Team faction
                {teamConstraintsError && teamFaction && (
                  <InfoTooltip icon="warning" className="label-warning" label={teamConstraintsError} />
                )}
              </label>
              <select
                value={teamFaction}
                onChange={(e) => { setTeamFaction(e.target.value); resetLink(); }}
                className="slot-number-input"
              >
                <option value="">No restriction</option>
                {allFactions.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
            <div className="slot-field">
              <label className={teamConstraintsError && teamArtist ? 'label-with-info' : undefined}>
                Team artist
                {teamConstraintsError && teamArtist && (
                  <InfoTooltip icon="warning" className="label-warning" label={teamConstraintsError} />
                )}
              </label>
              <select
                value={teamArtist}
                onChange={(e) => { setTeamArtist(e.target.value); resetLink(); }}
                className="slot-number-input"
              >
                <option value="">No restriction</option>
                {artistOptions.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ── bottom: constraint picker ── */}
      <div className="operator-panel">
        <SquadStrip
          cells={stripCells}
          count={`${constrainedCount}/${usableSlotCount}`}
          label={`Challenge squad: ${constrainedCount} of ${usableSlotCount} slots constrained`}
          activeIndex={selectedSlotIndex}
          onClick={() => squadPanelRef.current?.scrollIntoView({ block: 'start' })}
        />
        <OperatorFilter filters={filters} onChange={setFilters} factionOptions={allFactions} artistOptions={artistOptions} showClasses={showClasses} onShowClassesChange={setShowClasses} />
        <div className="operator-grid">
          {noSlotToFill ? (
            <p className="no-results select-slot-tip">Every slot has a constraint — select one to change it.</p>
          ) : (
            <>
              {showClasses && filteredClasses.map((cls) => (
                <ConstraintCard
                  key={`class-${cls}`}
                  iconSlug={CLASS_ICONS[cls]}
                  name={cls}
                  selected={false}
                  onClick={() => toggleClass(cls)}
                />
              ))}
              {showClasses && filteredSubclasses.map(({ operatorClass, subclass }) => (
                <ConstraintCard
                  key={`sub-${operatorClass}-${subclass}`}
                  iconSlug={subclassToSlug(subclass)}
                  name={SUBCLASS_DISPLAY_NAMES[subclass] ?? subclass}
                  selected={false}
                  onClick={() => toggleSubclass(operatorClass, subclass)}
                />
              ))}
              {filteredOperators.map((op) => (
                <OperatorCard
                  key={op.gameId}
                  operator={op}
                  onClick={() => toggleOperator(op)}
                  hideClass
                />
              ))}
              {(!showClasses || (filteredClasses.length === 0 && filteredSubclasses.length === 0)) && filteredOperators.length === 0 && (
                <p className="no-results">No results.</p>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── rarity edit modal ── */}
      {editingSlotIndex !== null && editingSlot && (
        <div className="modal-overlay" onClick={() => setEditingSlotIndex(null)}>
          <div
            className="modal-content"
            ref={modalContentRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rarity-modal-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleModalKeyDown}
          >
            <div className="modal-header">
              <h3 id="rarity-modal-title">Individual Rarity Limit</h3>
              <button ref={modalCloseRef} className="slot-editor-remove" onClick={() => setEditingSlotIndex(null)} aria-label="Close">
                <span className="material-symbols-sharp" aria-hidden="true">dangerous</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="slot-field">
                <label>Rarity</label>
                <select
                  value={editingSlot.rarity ?? ''}
                  onChange={(e) => {
                    const rarity = e.target.value ? Number(e.target.value) : undefined;
                    updateSlot(editingSlotIndex, {
                      rarity,
                      rarityMode: rarity === undefined ? undefined : (editingSlot.rarityMode ?? 'exact'),
                    });
                  }}
                  className="filter-select"
                >
                  <option value="">—</option>
                  {[1, 2, 3, 4, 5, 6].map((r) => <option key={r} value={r}>{r}*</option>)}
                </select>
              </div>
              <div className={`slot-field${editingSlot.rarity === undefined ? ' slot-pin-disabled' : ''}`}>
                <label>Specificity</label>
                <select
                  value={editingSlot.rarityMode ?? 'exact'}
                  onChange={(e) => updateSlot(editingSlotIndex, { rarityMode: e.target.value as 'exact' | 'atMost' })}
                  className="filter-select"
                  disabled={editingSlot.rarity === undefined}
                >
                  <option value="exact">=</option>
                  <option value="atMost">≤</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
