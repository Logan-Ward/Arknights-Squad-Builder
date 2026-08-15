import { useEffect, useMemo, useState } from 'react';
import { useParams, useLocation, useSearchParams, Link } from 'react-router-dom';
import { challenges as challengesApi, factions as factionsApi, operators as operatorsApi, stages as stagesApi } from '../api';
import { addLocalSolution, updateLocalSolution, getLocalSolutions, getLocalChallenges, gameIdToNum, decodeChallengeUrl, challengeUrlId } from '../lib/localSquads';
import type { Challenge, ChallengeSlot, Operator, OperatorFilters, Stage } from '../types';
import BuilderHeader from '../components/BuilderHeader';
import InfoTooltip from '../components/InfoTooltip';
import OperatorCard from '../components/OperatorCard';
import OperatorFilter from '../components/OperatorFilter';
import SquadSlot from '../components/SquadSlot';
import StageSelector from '../components/StageSelector';

const MAX_SQUAD_SIZE = 12;

const SUBCLASS_DISPLAY_NAMES: Record<string, string> = {
  'Blast Caster': 'Blast', 'Chain Caster': 'Chain', 'Core Caster': 'Core',
  'Mech-accord Caster': 'Mech-accord', 'Mystic Caster': 'Mystic', 'Phalanx Caster': 'Phalanx',
  'Primal Caster': 'Primal', 'Shaper Caster': 'Shaper', 'Splash Caster': 'Splash',
  'Medic': 'Single-target', 'Chain Medic': 'Chain', 'Incantation Medic': 'Incantation',
  'Multi-target Medic': 'Multi-target', 'Wandering Medic': 'Wandering',
  'Primal Guard': 'Primal',
};

// A slot's own rarity constraint always wins; the squad-wide Team Rarity only
// fills in when the slot itself doesn't specify one. `fallbackRarity`/`fallbackRarityMode`
// carry the squad-wide constraint into the label, the rarity text, and the
// operator filter below so they never see two conflicting rarity requirements
// stacked together.

// "Subclass Class" reads as a name (e.g. "Centurion Guard"), matching how the
// game refers to subclasses — never "Class Subclass".
function slotName(slot: ChallengeSlot): string {
  if (slot.subclass) {
    const subclassName = SUBCLASS_DISPLAY_NAMES[slot.subclass] ?? slot.subclass;
    return slot.operatorClass ? `${subclassName} ${slot.operatorClass}` : subclassName;
  }
  if (slot.operatorClass) return slot.operatorClass;
  return 'Free';
}

// Rarity is displayed separately from the name — in the card's usual rarity
// position, same as an operator's own rarity — rather than folded into it.
function slotRarityText(slot: ChallengeSlot, fallbackRarity?: number, fallbackRarityMode?: 'exact' | 'atMost'): string {
  const rarity = slot.rarity ?? fallbackRarity;
  const rarityMode = slot.rarity !== undefined ? slot.rarityMode : fallbackRarityMode;
  if (rarity === undefined) return '';
  return rarityMode === 'atMost' ? `≤${rarity}*` : `${rarity}*`;
}

function slotLabel(slot: ChallengeSlot, fallbackRarity?: number, fallbackRarityMode?: 'exact' | 'atMost'): string {
  const name = slotName(slot);
  const rarity = slotRarityText(slot, fallbackRarity, fallbackRarityMode);
  return rarity ? `${name === 'Free' ? 'Any Operator' : name} · ${rarity}` : name;
}

function matchesSlot(op: Operator, slot: ChallengeSlot, fallbackRarity?: number, fallbackRarityMode?: 'exact' | 'atMost'): boolean {
  if (slot.operatorClass && op.operatorClass !== slot.operatorClass) return false;
  if (slot.subclass && op.subclass !== slot.subclass) return false;
  const rarity = slot.rarity ?? fallbackRarity;
  const rarityMode = slot.rarity !== undefined ? slot.rarityMode : fallbackRarityMode;
  if (rarity !== undefined) {
    if (rarityMode === 'atMost') { if (op.rarity > rarity) return false; }
    else if (op.rarity !== rarity) return false;
  }
  return true;
}

export default function ChallengeReceivedPage() {
  const { shareId } = useParams<{ shareId: string }>();
  const [searchParams] = useSearchParams();
  const { state } = useLocation();

  const encodedData = searchParams.get('d');
  const challengeId = encodedData ? challengeUrlId(encodedData) : shareId;

  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [allOperators, setAllOperators] = useState<Operator[]>([]);
  const [fills, setFills] = useState<(string | null)[]>([]);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [filters, setFilters] = useState<OperatorFilters>({});
  const [squadName, setSquadName] = useState('My Solution');
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [factionNames, setFactionNames] = useState<Record<string, string>>({});
  const [allFactions, setAllFactions] = useState<{ id: string; name: string }[]>([]);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    operatorsApi.list().then(setAllOperators).catch(() => {});
    factionsApi.list().then((list) => {
      setFactionNames(Object.fromEntries(list.map((f) => [f.id, f.name])));
      setAllFactions(list);
    }).catch(() => {});

    if (encodedData) {
      try {
        const data = decodeChallengeUrl(encodedData);
        setChallenge({ _id: challengeId!, shareId: challengeId!, createdAt: '', ...data });
      } catch {
        setNotFound(true);
      }
    } else if (shareId) {
      challengesApi.get(shareId).then(setChallenge).catch(() => {
        // No server-side record — e.g. this challenge was created anonymously
        // (ChallengeBuilderPage only POSTs to the server when logged in), so
        // check the local-only store before giving up.
        const local = getLocalChallenges().find((c) => c.shareId === shareId);
        if (local) {
          setChallenge({ _id: local.shareId, ...local });
        } else {
          setNotFound(true);
        }
      });
    }
  }, [shareId, encodedData]);

  useEffect(() => {
    if (challenge?.stage) stagesApi.get(challenge.stage).then(setStage).catch(() => null);
  }, [challenge]);

  // Legacy challenges saved before the maxRarity/minRarity → rarity/rarityMode
  // rename can come back from the API with those slots cast to `null` — treat
  // them as unconstrained ("Free") slots rather than crashing, and keep them
  // in place so later slots don't shift position.
  const requiredSlots = (challenge?.constraints.slots ?? []).map((s) => s ?? {});
  const globalFaction = challenge?.constraints.faction;
  const globalArtist = challenge?.constraints.artist;
  const globalRarity = challenge?.constraints.teamRarity;
  const globalRarityMode = challenge?.constraints.teamRarityMode;

  const totalSlots = useMemo(() => {
    if (!challenge) return 0;
    return Math.max(challenge.constraints.teamSize ?? MAX_SQUAD_SIZE, requiredSlots.length);
  }, [challenge, requiredSlots]);

  // A slot is always selected: the leftmost open slot, or — once the squad is
  // full — the leftmost slot that isn't pinned, so clicking operators alone
  // (no slot click needed) is enough to build or swap a squad.
  const getDefaultActiveSlot = (fillsArr: (string | null)[]): number => {
    const firstEmpty = fillsArr.findIndex((f) => f === null);
    if (firstEmpty >= 0) return firstEmpty;
    const firstUnpinned = fillsArr.findIndex((_, i) => !requiredSlots[i]?.requiredGameId);
    return firstUnpinned >= 0 ? firstUnpinned : 0;
  };

  // Once the squad is full, every fill is a swap: step to the next
  // non-pinned slot instead of jumping back to the first, wrapping around
  // after the last slot.
  const advanceToNextSlot = (current: number): number => {
    for (let step = 1; step <= totalSlots; step++) {
      const idx = (current + step) % totalSlots;
      if (!requiredSlots[idx]?.requiredGameId) return idx;
    }
    return current;
  };

  useEffect(() => {
    if (!challenge || !allOperators.length || !totalSlots) return;
    const initial: (string | null)[] = requiredSlots.map(
      (s) => s.requiredGameId ?? null
    );
    while (initial.length < totalSlots) initial.push(null);

    if (state?.editing) {
      // A challenge can have multiple saved solutions, so a bare challengeId
      // match would always grab the first one — key off the specific solution
      // id the Edit link was clicked from, falling back to challengeId only
      // when no id was passed in (shouldn't normally happen).
      const solutions = getLocalSolutions();
      const existing = state.solutionId
        ? solutions.find((r) => r.id === state.solutionId)
        : solutions.find((r) => r.challengeId === challengeId);
      if (existing) {
        setSquadName(existing.name);
        setIsEditingExisting(true);
        const opsToPlace = [...existing.operators];
        for (let i = 0; i < initial.length; i++) {
          if (initial[i] === null && opsToPlace.length > 0) {
            initial[i] = opsToPlace.shift() ?? null;
          }
        }
      }
    }

    setFills(initial);
    setActiveSlot(getDefaultActiveSlot(initial));
  }, [challenge, allOperators, totalSlots]);

  const opById = useMemo(() => {
    const map: Record<string, Operator> = {};
    for (const op of allOperators) map[op.gameId] = op;
    return map;
  }, [allOperators]);

  const filledOps = useMemo(
    () => fills.map((id) => (id ? (opById[id] ?? null) : null)),
    [fills, opById]
  );

  const usedStars = filledOps.reduce((sum, op) => sum + (op?.rarity ?? 0), 0);
  const starLimit = challenge?.constraints.starLimit;
  const starBudget = starLimit !== undefined ? starLimit - usedStars : Infinity;
  const starLimitExceeded = starLimit !== undefined && usedStars > starLimit;

  // Shared by the squad-grid render and the save validation below, so the two
  // never disagree about which slots are pinned/constrained/"Free". Name and
  // rarity are kept separate (rather than one composed label) so the render
  // loop can place the rarity in the card's usual rarity position instead of
  // folding it into the name line.
  const slotMeta = useMemo(
    () => Array.from({ length: totalSlots }, (_, i) => {
      const reqSlot = requiredSlots[i] as ChallengeSlot | undefined;
      const slot = reqSlot ?? {};
      const isPinned = !!slot.requiredGameId;
      const displayName = slotName(slot);
      const rarityText = slotRarityText(slot, globalRarity, globalRarityMode);
      const isConstrained = !isPinned && (displayName !== 'Free' || !!rarityText);
      return { reqSlot, isPinned, displayName, rarityText, isConstrained };
    }),
    [totalSlots, requiredSlots, globalRarity, globalRarityMode]
  );

  // No slot is required to be filled — an empty slot isn't a broken rule,
  // just an unfinished squad. The only thing worth flagging here is an
  // operator that's actually sitting somewhere it doesn't belong (e.g. after
  // restoring a saved solution whose challenge changed since). Pinned slots
  // are always the required operator by construction, so they can't be wrong.
  // Index → reason, read by both the per-slot warning icon and the save gate.
  const slotWarnings = useMemo(() => {
    const warnings = new Map<number, string>();
    slotMeta.forEach((meta, i) => {
      if (meta.isPinned) return;
      const op = filledOps[i];
      if (op && !matchesSlot(op, meta.reqSlot ?? {}, globalRarity, globalRarityMode)) {
        const requirement = slotLabel(meta.reqSlot ?? {}, globalRarity, globalRarityMode);
        warnings.set(i, `${op.name} doesn't satisfy this slot's ${requirement} requirement.`);
      }
    });
    return warnings;
  }, [slotMeta, filledOps, globalRarity, globalRarityMode]);

  const artistOptions = useMemo(() =>
    [...new Set(allOperators.flatMap((op) => op.artists))].sort((a, b) => a.localeCompare(b)),
    [allOperators]
  );

  const filteredOperators = useMemo(() => {
    // An unconstrained slot (class/subclass-free, and beyond requiredSlots for
    // overflow "Free" slots) falls back to `{}` so the squad-wide rarity below
    // still applies to it — only a slot with its own rarity set overrides it.
    const activeReqSlot =
      activeSlot !== null && activeSlot < requiredSlots.length && !requiredSlots[activeSlot].requiredGameId
        ? requiredSlots[activeSlot]
        : {};

    return allOperators.filter((op) => {
      if (filters.operatorClass && op.operatorClass !== filters.operatorClass) return false;
      if (filters.rarity && op.rarity !== filters.rarity) return false;
      if (filters.faction && !op.factions.includes(filters.faction)) return false;
      if (filters.artist && !op.artists.includes(filters.artist)) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!op.name.toLowerCase().includes(q) && !op.operatorClass.toLowerCase().includes(q)) return false;
      }
      if (activeSlot !== null && !matchesSlot(op, activeReqSlot, globalRarity, globalRarityMode)) return false;
      if (fills.includes(op.gameId)) return false;
      if (starBudget < op.rarity) return false;
      if (globalFaction && !op.factions.includes(globalFaction)) return false;
      if (globalArtist && !op.artists.includes(globalArtist)) return false;
      return true;
    });
  }, [allOperators, filters, activeSlot, requiredSlots, fills, starBudget, globalFaction, globalArtist, globalRarity, globalRarityMode]);

  const handleSlotClick = (i: number) => {
    if (requiredSlots[i]?.requiredGameId) return;
    setActiveSlot(i);
  };

  const handleOperatorClick = (op: Operator) => {
    if (activeSlot === null) return;
    const newFills = [...fills];
    const existing = newFills.findIndex((f) => f === op.gameId);
    if (existing >= 0) newFills[existing] = null;
    newFills[activeSlot] = op.gameId;
    setFills(newFills);
    setActiveSlot(newFills.includes(null) ? getDefaultActiveSlot(newFills) : advanceToNextSlot(activeSlot));
    setSaved(false);
  };

  const handleSave = () => {
    const ops = fills.filter(Boolean) as string[];
    // While editing a specific solution, keep saving to that same record even
    // if the name was changed — matching by name here would either miss it
    // (renamed) or hit the wrong solution (another one sharing the new name).
    const existing = state?.editing && state.solutionId
      ? getLocalSolutions().find((r) => r.id === state.solutionId)
      : getLocalSolutions().find((r) => r.challengeId === challengeId && r.name === squadName);
    if (existing) {
      updateLocalSolution(existing.id, { challengeId: challengeId!, name: squadName, operators: ops, stage: challenge?.stage });
    } else {
      addLocalSolution({ challengeId: challengeId!, name: squadName, operators: ops, stage: challenge?.stage });
    }
    setSaved(true);
  };

  const handleCopyLink = () => {
    const ops = fills.filter(Boolean) as string[];
    const params = new URLSearchParams();
    params.set('name', squadName);
    params.set('ops', ops.map(gameIdToNum).join(','));
    if (challenge?.stage) params.set('stage', challenge.stage);
    navigator.clipboard.writeText(`${window.location.origin}/share?${params}`);
    setCopied(true);
  };

  if (notFound) {
    return (
      <div className="shared-page">
        <h2>Challenge not found</h2>
        <Link to="/">Go home</Link>
      </div>
    );
  }

  if (!challenge || !fills.length) {
    return <div className="shared-page"><p style={{ color: 'var(--ink-dim)' }}>Loading challenge…</p></div>;
  }

  const { constraints } = challenge;
  const filledCount = fills.filter(Boolean).length;

  return (
    <div className="builder-page challenge-received-page">
      <div className="builder-top">
        <div className="builder-panel">
          <BuilderHeader
            eyebrowText={isEditingExisting ? 'Editing Solution' : 'New Solution'}
            tooltipLabel={isEditingExisting
              ? 'Saving will overwrite this solution’s existing save.'
              : 'Saving will create a new solution for this challenge.'}
            countLabel="Solution Squad"
            nameValue={squadName}
            onNameChange={(v) => { setSquadName(v); setSaved(false); }}
            namePlaceholder="Squad name"
            saveLabel={saved ? 'Saved!' : 'Save'}
            saveGhostLabel="Saved!"
            onSave={handleSave}
            saveDisabled={filledCount === 0 || slotWarnings.size > 0 || starLimitExceeded}
            copyLabel={copied ? 'Copied!' : 'Copy Link'}
            copyGhostLabel="Copy Link"
            onCopyLink={handleCopyLink}
            copyDisabled={filledCount === 0}
          />

          <div className="squad-grid">
            {Array.from({ length: MAX_SQUAD_SIZE }).map((_, i) => {
              if (i >= totalSlots) {
                return <SquadSlot key={i} index={i} disabled />;
              }

              const { isPinned, isConstrained, displayName, rarityText } = slotMeta[i];
              const filledOp = filledOps[i];
              const isActive = i === activeSlot;

              return (
                <SquadSlot
                  key={i}
                  index={i}
                  operator={filledOp ?? undefined}
                  active={isActive}
                  pinned={isPinned}
                  constrained={isConstrained}
                  requirementLabel={displayName}
                  requirementRarity={rarityText}
                  warning={slotWarnings.get(i)}
                  onClick={() => handleSlotClick(i)}
                  onRemove={filledOp && !isPinned ? () => {
                    setFills((prev) => prev.map((f, idx) => (idx === i ? null : f)));
                    setSaved(false);
                  } : undefined}
                />
              );
            })}
          </div>
        </div>

        {/* Stage + constraint info — same field-row grouping as the challenge
            builder's constraints panel, but read out as plain label/value
            text rather than boxed controls: the solver can't edit the
            challenge, so a control that looks editable would be a lie.
            Warnings still surface the builder's way: an InfoTooltip on the
            label. */}
        <div className="stage-panel">
          <StageSelector stage={stage} readOnly />
          <div className="challenge-constraints-readout">
            <div className="challenge-constraint-row">
              <div className="slot-field">
                <label className={starLimitExceeded ? 'label-with-info' : undefined}>
                  Star Total
                  {starLimitExceeded && (
                    <InfoTooltip
                      icon="warning"
                      className="label-warning"
                      label={`Squad totals ${usedStars} stars, over the ${starLimit} limit — remove an operator before saving.`}
                    />
                  )}
                </label>
                <span className="slot-value-text">
                  {starLimit !== undefined ? <span className="data-value">{usedStars} / {starLimit}</span> : 'No limit'}
                </span>
              </div>
              <div className="slot-field">
                <label>Max team size</label>
                <span className="slot-value-text">
                  {constraints.teamSize ? <span className="data-value">{constraints.teamSize}</span> : 'No limit'}
                </span>
              </div>
            </div>
            <div className="slot-field">
              <label>Team rarity</label>
              <span className="slot-value-text">
                {globalRarity !== undefined
                  ? <span className="data-value">{globalRarityMode === 'atMost' ? '≤' : ''}{globalRarity}*</span>
                  : 'No restriction'}
              </span>
            </div>
            <div className="slot-field">
              <label>Team faction</label>
              <span className="slot-value-text">
                {constraints.faction ? (factionNames[constraints.faction] ?? constraints.faction) : 'No restriction'}
              </span>
            </div>
            <div className="slot-field">
              <label>Team artist</label>
              <span className="slot-value-text">{constraints.artist ?? 'No restriction'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Operator picker */}
      <div className="operator-panel">
        <OperatorFilter filters={filters} onChange={setFilters} factionOptions={allFactions} artistOptions={artistOptions} />
        <div className="operator-grid">
          {filteredOperators.map((op) => (
            <OperatorCard
              key={op.gameId}
              operator={op}
              onClick={activeSlot !== null ? () => handleOperatorClick(op) : undefined}
            />
          ))}
          {filteredOperators.length === 0 && <p className="no-results">No operators match.</p>}
        </div>
      </div>
    </div>
  );
}
