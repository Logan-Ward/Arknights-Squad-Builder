import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { auth as authApi, operators as operatorsApi, stages as stagesApi } from '../api';
import { addLocalChallenge, addLocalSquad, addLocalSolution } from '../lib/localSquads';
import type { ChallengeContent, Operator } from '../types';
import Icon from '../components/Icon';

// ── Color & style reference ───────────────────────────────────────────────
// A living swatch sheet for doing a color pass: every token in the design
// system (see CLAUDE.md's Visual Design System) rendered next to a short
// note on what it's actually for, plus real UI pieces (buttons, pills, slot
// borders) so tokens can be judged in the context they actually appear in.

interface ColorSwatch {
  token: string;
  hex: string;
  usage: string;
}

const SURFACE_COLORS: ColorSwatch[] = [
  {
    token: '--void',
    hex: '#0B0B0C',
    usage:
      'Page background, the floor everything else sits on. Also several inputs (e.g. the squad/challenge name field) sit directly on it.',
  },
  {
    token: '--panel',
    hex: '#141416',
    usage:
      'Primary content plate — page sections, squad/challenge cards, builder panels, filter search/select fields.',
  },
  {
    token: '--raised',
    hex: '#1C1C1F',
    usage:
      'One step up from --panel — avatar placeholders, dropdown items on hover, the rarity-edit modal body, input borders.',
  },
  {
    token: '--inset',
    hex: '#08080A',
    usage:
      'Documented for wells/inputs/code, but not currently used anywhere — inputs are split between --void and --panel today. Worth reconciling in the color pass.',
  },
];

const STRUCTURE_COLORS: ColorSwatch[] = [
  {
    token: '--hairline',
    hex: '#26262A',
    usage:
      'Default 1px divider — card borders, table row rules, the color-reference cards on this page.',
  },
  {
    token: '--edge',
    hex: '#3A3A40',
    usage:
      'A step brighter than --hairline — secondary-button borders, swatch-chip borders, unfilled/default slot borders, the 2★ rarity step.',
  },
];

const TEXT_COLORS: ColorSwatch[] = [
  {
    token: '--ink',
    hex: '#E6E6E8',
    usage: 'Primary text — headings, operator names, filled-in values, data-face numerals.',
  },
  {
    token: '--ink-dim',
    hex: '#8B8B92',
    usage: 'Secondary text — eyebrow labels, body copy, button icons and slot labels at rest.',
  },
  {
    token: '--ink-faint',
    hex: '#55555C',
    usage:
      'Metadata/disabled — placeholder icons, disabled-slot text, the least important numbers on a screen.',
  },
];

const ACCENT_COLORS: ColorSwatch[] = [
  {
    token: '--amber',
    hex: '#FFB300',
    usage:
      'The one accent color — primary button fill, pinned-slot borders, 6★ rarity, focus outline. Under 5% of any screen.',
  },
  {
    token: '--amber-dim',
    hex: '#A87400',
    usage: 'Hover fill for solid-amber buttons (Save/Generate) — a discrete darken, not a glow.',
  },
  {
    token: '--on-amber',
    hex: '#0B0B0C',
    usage: 'Text/icon color on top of an amber fill — always near-black for contrast.',
  },
];

const SEMANTIC_COLORS: ColorSwatch[] = [
  {
    token: '--alert',
    hex: '#E23B2E',
    usage:
      'Errors and destructive state — Delete button, infeasible-slot borders, the over-star-limit constraint pill.',
  },
  { token: '--alert-dim', hex: '#93261E', usage: 'Hover fill for the Delete/danger button.' },
  {
    token: '--signal',
    hex: '#38C3DE',
    usage:
      'Reserved for a rare system/info callout, at most once per screen. Not used anywhere in the current UI yet.',
  },
];

const RARITY_SCALE: { rarity: number; token: string }[] = [
  { rarity: 6, token: '--amber' },
  { rarity: 5, token: '--ink' },
  { rarity: 4, token: '--ink-dim' },
  { rarity: 3, token: '--ink-faint' },
  { rarity: 2, token: '--edge' },
  { rarity: 1, token: '--hairline' },
];

function ColorRefRow({
  swatch,
  label,
  sub,
  usage,
  wide,
}: {
  swatch: ReactNode;
  label: string;
  sub?: string;
  usage: string;
  wide?: boolean;
}) {
  return (
    <div className={wide ? 'color-ref-card color-ref-card-wide' : 'color-ref-card'}>
      <div className="color-ref-swatch-slot">{swatch}</div>
      <div className="color-ref-meta">
        <span className="color-ref-token">{label}</span>
        {sub && <span className="color-ref-hex">{sub}</span>}
        <span className="color-ref-usage">{usage}</span>
      </div>
    </div>
  );
}

function ColorRefSection({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="color-ref-section-title">
        <p className="eyebrow">{eyebrow}</p>
        <h3>{title}</h3>
      </div>
      <div className="color-ref-row">{children}</div>
    </section>
  );
}

function pickByClass(ops: Operator[], cls: string, count: number): string[] {
  return ops
    .filter((o) => o.operatorClass === cls)
    .sort((a, b) => b.rarity - a.rarity)
    .slice(0, count)
    .map((o) => o.gameId);
}

function pickBySubclass(ops: Operator[], subclass: string, count: number): string[] {
  return ops
    .filter((o) => o.subclass === subclass)
    .sort((a, b) => b.rarity - a.rarity)
    .slice(0, count)
    .map((o) => o.gameId);
}

function pickByFaction(ops: Operator[], factionId: string, count: number): string[] {
  return ops
    .filter((o) => o.factions.includes(factionId))
    .sort((a, b) => b.rarity - a.rarity)
    .slice(0, count)
    .map((o) => o.gameId);
}

function pickByArtist(ops: Operator[], artist: string, count: number): string[] {
  return ops
    .filter((o) => o.artists.includes(artist))
    .sort((a, b) => b.rarity - a.rarity)
    .slice(0, count)
    .map((o) => o.gameId);
}

// Picks a value that's actually common enough in the seeded roster for a
// constraint built around it to be solvable, rather than hardcoding a name
// that might not exist (or might be too rare) in this database.
function mostCommon(
  ops: Operator[],
  getValues: (op: Operator) => string[],
  minCount: number,
): string | undefined {
  const counts: Record<string, number> = {};
  for (const op of ops) for (const v of getValues(op)) counts[v] = (counts[v] ?? 0) + 1;
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .find(([, c]) => c >= minCount)?.[0];
}

function mostCommonSubclassFor(ops: Operator[], cls: string, minCount: number): string | undefined {
  const counts: Record<string, number> = {};
  for (const op of ops)
    if (op.operatorClass === cls) counts[op.subclass] = (counts[op.subclass] ?? 0) + 1;
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .find(([, c]) => c >= minCount)?.[0];
}

export default function DevSeedPage() {
  const [log, setLog] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const [userLog, setUserLog] = useState<string[]>([]);
  const [userLoading, setUserLoading] = useState(false);

  const addLog = (msg: string) => setLog((prev) => [...prev, msg]);
  const addUserLog = (msg: string) => setUserLog((prev) => [...prev, msg]);

  const handleSeed = async () => {
    setLoading(true);
    setDone(false);
    setLog([]);

    try {
      addLog('Fetching operators and stages…');
      const [ops, stages] = await Promise.all([operatorsApi.list(), stagesApi.list()]);
      addLog(`  ${ops.length} operators, ${stages.length} stages loaded`);

      const stageCode = (n: number) => stages[n]?.code;

      // Derived dynamically so faction/artist/subclass constraints are
      // actually solvable against whatever this database currently has,
      // instead of hardcoding names that may not exist or may be too rare.
      const commonFaction = mostCommon(ops, (o) => o.factions, 6);
      const commonArtist = mostCommon(ops, (o) => o.artists, 3);
      const vanguardSubclass = mostCommonSubclassFor(ops, 'Vanguard', 2);
      const casterSubclass = mostCommonSubclassFor(ops, 'Caster', 2);
      const vipOperator = pickByClass(ops, 'Specialist', 1)[0];

      // ── squads ─────────────────────────────────────────────────────────────
      addLog('Adding squads…');

      addLocalSquad({
        name: 'Anti-Air Specialists',
        stage: stageCode(6),
        operators: [
          ...pickByClass(ops, 'Sniper', 4),
          ...pickByClass(ops, 'Defender', 2),
          ...pickByClass(ops, 'Medic', 1),
        ],
        notes: 'Heavy sniper lineup for aerial enemies',
      });
      addLog('  ✓ Anti-Air Specialists');

      addLocalSquad({
        name: 'Arts Rush',
        stage: stageCode(20),
        operators: [
          ...pickByClass(ops, 'Caster', 3),
          ...pickByClass(ops, 'Guard', 2),
          ...pickByClass(ops, 'Vanguard', 2),
          ...pickByClass(ops, 'Medic', 1),
        ],
        notes: 'High arts damage with stable DP generation',
      });
      addLog('  ✓ Arts Rush');

      addLocalSquad({
        name: 'Fortress Defense',
        stage: stageCode(35),
        operators: [
          ...pickByClass(ops, 'Defender', 3),
          ...pickByClass(ops, 'Medic', 2),
          ...pickByClass(ops, 'Guard', 2),
          ...pickByClass(ops, 'Sniper', 1),
        ],
      });
      addLog('  ✓ Fortress Defense');

      addLocalSquad({
        name: 'Solo Tank Test',
        operators: pickByClass(ops, 'Defender', 1),
      });
      addLog('  ✓ Solo Tank Test (single-operator, no stage — edge case)');

      addLocalSquad({
        name: 'Full Twelve',
        stage: stageCode(50),
        operators: [
          ...pickByClass(ops, 'Vanguard', 2),
          ...pickByClass(ops, 'Guard', 2),
          ...pickByClass(ops, 'Defender', 2),
          ...pickByClass(ops, 'Sniper', 2),
          ...pickByClass(ops, 'Caster', 2),
          ...pickByClass(ops, 'Medic', 2),
        ],
        notes: 'Maximum roster size, for layout/overflow testing',
      });
      addLog('  ✓ Full Twelve (max squad size)');

      // ── challenges ─────────────────────────────────────────────────────────
      addLog('Creating challenges…');

      const seedChallenges: ChallengeContent[] = [
        {
          name: 'Stage Clear Challenge',
          stage: stageCode(6),
          constraints: {
            slots: [
              { operatorClass: 'Defender' },
              { operatorClass: 'Medic' },
              { operatorClass: 'Sniper' },
            ],
            teamSize: 8,
          },
        },
        {
          name: 'Budget Run',
          stage: stageCode(10),
          constraints: {
            slots: [
              { rarity: 4, rarityMode: 'atMost' },
              { rarity: 4, rarityMode: 'atMost' },
            ],
            starLimit: 20,
          },
        },
        {
          name: 'Vanguard Rush',
          stage: stageCode(20),
          constraints: {
            slots: [
              { operatorClass: 'Vanguard' },
              vanguardSubclass
                ? { operatorClass: 'Vanguard', subclass: vanguardSubclass }
                : { operatorClass: 'Vanguard' },
              { operatorClass: 'Guard' },
            ],
            teamSize: 6,
          },
        },
        // Global faction constraint + a subclass-specific slot.
        {
          name: 'Faction Lockdown',
          stage: stageCode(15),
          constraints: {
            slots: [
              { operatorClass: 'Defender' },
              { operatorClass: 'Medic' },
              casterSubclass
                ? { operatorClass: 'Caster', subclass: casterSubclass }
                : { operatorClass: 'Caster' },
            ],
            teamSize: 6,
            ...(commonFaction ? { faction: commonFaction } : {}),
          },
        },
        // Global artist constraint.
        {
          name: 'Master Artisan',
          stage: stageCode(25),
          constraints: {
            slots: [{ operatorClass: 'Guard' }, { operatorClass: 'Sniper' }],
            teamSize: 5,
            ...(commonArtist ? { artist: commonArtist } : {}),
          },
        },
        // Pinned operator + exact rarity match.
        {
          name: 'VIP Escort',
          stage: stageCode(30),
          constraints: {
            slots: [
              ...(vipOperator ? [{ requiredGameId: vipOperator }] : []),
              { rarity: 6, rarityMode: 'exact' },
              { operatorClass: 'Medic' },
            ],
            teamSize: 6,
          },
        },
      ];
      const [ch1, ch2, ch3, ch4, ch5, ch6] = seedChallenges.map((c) =>
        addLocalChallenge({ ...c, slotCount: c.constraints.slots.length }),
      );

      for (const ch of [ch1, ch2, ch3, ch4, ch5, ch6]) addLog(`  ✓ ${ch.name} (${ch.id})`);

      // ── solutions ──────────────────────────────────────────────────────────
      addLog('Adding challenge solutions…');

      addLocalSolution({
        challengeId: ch1.id,
        name: 'Stage Clear Solution',
        stage: ch1.stage,
        operators: [
          ...pickByClass(ops, 'Defender', 2),
          ...pickByClass(ops, 'Medic', 1),
          ...pickByClass(ops, 'Sniper', 2),
          ...pickByClass(ops, 'Vanguard', 1),
          ...pickByClass(ops, 'Guard', 1),
          ...pickByClass(ops, 'Caster', 1),
        ],
      });
      addLog('  ✓ Stage Clear Solution (fully solved)');

      addLocalSolution({
        challengeId: ch2.id,
        name: 'Budget Solution',
        stage: ch2.stage,
        operators: ops
          .filter((o) => o.rarity <= 4)
          .sort((a, b) => b.rarity - a.rarity)
          .slice(0, 7)
          .map((o) => o.gameId),
      });
      addLog('  ✓ Budget Solution (partial — 7 of 12 slots)');

      const subclassVanguard = vanguardSubclass ? pickBySubclass(ops, vanguardSubclass, 1) : [];
      const otherVanguards = pickByClass(
        ops.filter((o) => !subclassVanguard.includes(o.gameId)),
        'Vanguard',
        subclassVanguard.length ? 1 : 2,
      );
      addLocalSolution({
        challengeId: ch3.id,
        name: 'Vanguard Rush Solution',
        stage: ch3.stage,
        operators: [
          ...subclassVanguard,
          ...otherVanguards,
          ...pickByClass(ops, 'Guard', 2),
          ...pickByClass(ops, 'Medic', 1),
          ...pickByClass(ops, 'Sniper', 1),
        ],
      });
      addLog('  ✓ Vanguard Rush Solution (fully solved)');

      addLocalSolution({
        challengeId: ch4.id,
        name: 'Faction Lockdown Solution',
        stage: ch4.stage,
        operators: (() => {
          if (!commonFaction) return pickByClass(ops, 'Defender', 3);
          const factionOps = ops.filter((o) => o.factions.includes(commonFaction));
          const defender = pickByClass(factionOps, 'Defender', 1);
          const medic = pickByClass(
            factionOps.filter((o) => !defender.includes(o.gameId)),
            'Medic',
            1,
          );
          const used = new Set([...defender, ...medic]);
          const rest = pickByFaction(
            factionOps.filter((o) => !used.has(o.gameId)),
            commonFaction,
            4,
          );
          return [...defender, ...medic, ...rest];
        })(),
      });
      addLog('  ✓ Faction Lockdown Solution');

      addLocalSolution({
        challengeId: ch5.id,
        name: 'Master Artisan Solution',
        stage: ch5.stage,
        operators: commonArtist ? pickByArtist(ops, commonArtist, 5) : pickByClass(ops, 'Guard', 3),
      });
      addLog('  ✓ Master Artisan Solution');

      addLocalSolution({
        challengeId: ch6.id,
        name: 'VIP Escort Solution',
        stage: ch6.stage,
        operators: [...(vipOperator ? [vipOperator] : []), ...pickByClass(ops, 'Medic', 1)],
      });
      addLog('  ✓ VIP Escort Solution (partial — pinned operator + 1 slot)');

      addLog('Done!');
      setDone(true);
    } catch (err) {
      addLog(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    localStorage.removeItem('arknights-squads');
    localStorage.removeItem('arknights-solutions');
    localStorage.removeItem('arknights-challenges-created');
    setLog(['Local squad and challenge data cleared.']);
    setDone(false);
  };

  const handleSeedUsers = async () => {
    setUserLoading(true);
    setUserLog([]);
    try {
      const { upserted, users } = await authApi.devSeed();
      addUserLog(`Upserted ${upserted} user(s):`);
      for (const u of users) addUserLog(`  ✓ ${u.username} <${u.email}>`);
      addUserLog('Password for all of them: see DEV_USERS.md at the repo root.');
    } catch (err) {
      addUserLog(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setUserLoading(false);
    }
  };

  const handleClearUsers = async () => {
    if (!window.confirm('Delete every user in the database? This cannot be undone.')) return;
    setUserLoading(true);
    setUserLog([]);
    try {
      const { deleted } = await authApi.devClear();
      addUserLog(`Deleted ${deleted} user(s) from the database.`);
    } catch (err) {
      addUserLog(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setUserLoading(false);
    }
  };

  return (
    <div>
      <div
        style={{
          maxWidth: 520,
          margin: '40px auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <p className="eyebrow">Dev Tool</p>
        <h2>Dev Data Seed</h2>
        <p style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-13)' }}>
          Populates localStorage with test squads, created challenges, and solutions. Operators and
          stages must be seeded in the database first.
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" onClick={handleSeed} disabled={loading}>
            {loading ? 'Seeding…' : 'Seed Dev Data'}
          </button>
          <button className="btn btn-danger" onClick={handleClear} disabled={loading}>
            Clear Local Data
          </button>
        </div>
        {log.length > 0 && (
          <pre
            style={{
              background: 'var(--panel)',
              borderRadius: 0,
              padding: '12px 16px',
              fontSize: 'var(--text-13)',
              color: 'var(--ink-dim)',
              whiteSpace: 'pre-wrap',
              margin: 0,
            }}
          >
            {log.join('\n')}
          </pre>
        )}
        {done && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link to="/my-squads" className="btn btn-secondary">
              My Squads
            </Link>
            <Link to="/challenges/my" className="btn btn-secondary">
              My Challenges
            </Link>
            <Link to="/challenges/solutions" className="btn btn-secondary">
              My Solutions
            </Link>
          </div>
        )}
      </div>

      <div
        style={{
          maxWidth: 520,
          margin: '0 auto 40px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <p className="eyebrow">Dev Tool</p>
        <h2>Database Users</h2>
        <p style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-13)' }}>
          Upserts a fixed roster of test accounts (see DEV_USERS.md at the repo root for
          credentials), or wipes every user from the database — real accounts included.
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" onClick={handleSeedUsers} disabled={userLoading}>
            {userLoading ? 'Working…' : 'Seed Dev Users'}
          </button>
          <button className="btn btn-danger" onClick={handleClearUsers} disabled={userLoading}>
            Clear User Database
          </button>
        </div>
        {userLog.length > 0 && (
          <pre
            style={{
              background: 'var(--panel)',
              borderRadius: 0,
              padding: '12px 16px',
              fontSize: 'var(--text-13)',
              color: 'var(--ink-dim)',
              whiteSpace: 'pre-wrap',
              margin: 0,
            }}
          >
            {userLog.join('\n')}
          </pre>
        )}
      </div>

      <div className="color-ref-page">
        <div>
          <p className="eyebrow">Style Reference</p>
          <h2>Color Pass Prep</h2>
          <p style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-13)', maxWidth: 640 }}>
            Every token from the Visual Design System, plus the real buttons/pills/borders that use
            them, for auditing against the spec before a color pass.
          </p>
        </div>

        <ColorRefSection eyebrow="Surfaces // 01" title="Surfaces">
          {SURFACE_COLORS.map((c) => (
            <ColorRefRow
              key={c.token}
              swatch={
                <div className="color-ref-swatch" style={{ background: `var(${c.token})` }} />
              }
              label={c.token}
              sub={c.hex}
              usage={c.usage}
            />
          ))}
        </ColorRefSection>

        <ColorRefSection eyebrow="Structure // 02" title="Hairlines &amp; edges">
          {STRUCTURE_COLORS.map((c) => (
            <ColorRefRow
              key={c.token}
              swatch={
                <div className="color-ref-swatch" style={{ background: `var(${c.token})` }} />
              }
              label={c.token}
              sub={c.hex}
              usage={c.usage}
            />
          ))}
        </ColorRefSection>

        <ColorRefSection eyebrow="Typography // 03" title="Text">
          {TEXT_COLORS.map((c) => (
            <ColorRefRow
              key={c.token}
              swatch={
                <div className="color-ref-swatch" style={{ background: `var(${c.token})` }} />
              }
              label={c.token}
              sub={c.hex}
              usage={c.usage}
            />
          ))}
          <div className="color-ref-type-sample">
            <p className="eyebrow">Section // 04 — ink-faint, tracked uppercase</p>
            <h3 style={{ margin: '4px 0' }}>Deployment Records</h3>
            <p style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-13)', margin: '4px 0 0' }}>
              Body copy stays sentence case and normal weight — ink-dim, not ink.
            </p>
            <p style={{ margin: '8px 0 0' }}>
              <span className="data-value" style={{ color: 'var(--ink)' }}>
                1,204
              </span>
              <span
                style={{ color: 'var(--ink-faint)', fontSize: 'var(--text-11)', marginLeft: 8 }}
              >
                // data face, ink for the value itself
              </span>
            </p>
          </div>
        </ColorRefSection>

        <ColorRefSection eyebrow="Accent // 05" title="Amber">
          {ACCENT_COLORS.map((c) => (
            <ColorRefRow
              key={c.token}
              swatch={
                <div className="color-ref-swatch" style={{ background: `var(${c.token})` }} />
              }
              label={c.token}
              sub={c.hex}
              usage={c.usage}
            />
          ))}
        </ColorRefSection>

        <ColorRefSection eyebrow="Semantic // 06" title="Alert &amp; signal">
          {SEMANTIC_COLORS.map((c) => (
            <ColorRefRow
              key={c.token}
              swatch={
                <div className="color-ref-swatch" style={{ background: `var(${c.token})` }} />
              }
              label={c.token}
              sub={c.hex}
              usage={c.usage}
            />
          ))}
        </ColorRefSection>

        <ColorRefSection eyebrow="Data // 07" title="Rarity scale">
          <ColorRefRow
            swatch={
              <div className="color-ref-rarity-strip">
                {RARITY_SCALE.map(({ rarity, token }) => (
                  <div key={rarity} className="color-ref-rarity-chip">
                    <div className="color-ref-swatch" style={{ background: `var(${token})` }} />
                    <span className="color-ref-rarity-label">{rarity}★</span>
                  </div>
                ))}
              </div>
            }
            label="RARITY_COLORS"
            sub="SquadSlot.tsx / OperatorCard.tsx"
            usage="1★–6★ border color ladder for operator cards and filled squad slots. 6★ is the only rarity that spends the amber accent — everything below steps down through the neutral greyscale."
            wide
          />
        </ColorRefSection>

        <ColorRefSection eyebrow="Components // 08" title="Buttons">
          <ColorRefRow
            swatch={<button className="btn btn-primary">Save</button>}
            label=".btn-primary"
            usage="One per view — the primary action (Save/Generate). Amber fill, steps to amber-dim on hover."
          />
          <ColorRefRow
            swatch={<button className="btn btn-secondary">Copy Link</button>}
            label=".btn-secondary"
            usage="Secondary actions (Copy Link, Edit, Solve). Transparent with an --edge border, amber on hover."
          />
          <ColorRefRow
            swatch={<button className="btn btn-danger">Delete</button>}
            label=".btn-danger"
            usage="Destructive actions only (Delete). Solid --alert fill, steps to alert-dim on hover."
          />
        </ColorRefSection>

        <ColorRefSection eyebrow="Components // 09" title="Tags &amp; pills">
          <ColorRefRow
            swatch={
              <span className="challenge-constraint-pill">
                Max team: <span className="data-value">6</span>
              </span>
            }
            label=".challenge-constraint-pill"
            usage="Read-only constraint summary — raised background, ink text. Always neutral, never a warning by itself."
          />
          <ColorRefRow
            swatch={
              <span className="challenge-constraint-pill over-limit">
                Stars: <span className="data-value">24 / 20</span>
              </span>
            }
            label=".challenge-constraint-pill.over-limit"
            usage="Same pill, over budget — solid alert fill flags it as broken at a glance."
          />
        </ColorRefSection>

        <ColorRefSection eyebrow="Components // 10" title="Icons">
          <ColorRefRow
            swatch={
              <span
                className="ak ak-regular ak-pioneer"
                style={{ fontSize: 28, color: 'var(--ink-dim)' }}
              />
            }
            label="ak- branch icon font"
            usage="Class/subclass/faction emblems — always ink-dim, never colored by rarity or state."
          />
          <ColorRefRow
            swatch={<Icon name="man_3" style={{ fontSize: 28, color: 'var(--ink-faint)' }} />}
            label="man_3 (ink-faint)"
            usage="Generic placeholder — unfilled squad slot, 'Any Operator' slot before it's given a constraint."
          />
          <ColorRefRow
            swatch={<Icon name="dangerous" style={{ fontSize: 28, color: 'var(--alert)' }} />}
            label="dangerous (alert)"
            usage="Remove-slot / remove-operator buttons — the only place a plain icon takes the alert color."
          />
          <ColorRefRow
            swatch={<Icon name="block" style={{ fontSize: 28, color: 'var(--ink-faint)' }} />}
            label="block (ink-faint, 25% opacity slot)"
            usage="Disabled slots beyond the max team size — dimmed further by squad-slot-disabled's opacity."
          />
        </ColorRefSection>

        <ColorRefSection eyebrow="Components // 11" title="Slot borders">
          <ColorRefRow
            swatch={
              <div
                className="color-ref-border-demo"
                style={{ borderStyle: 'dashed', borderWidth: 1, borderColor: 'var(--ink-dim)' }}
              />
            }
            label="Default (dashed, ink-dim)"
            usage="A class/subclass/Any-Operator slot at rest — not the one currently targeted for a picker replacement."
          />
          <ColorRefRow
            swatch={
              <div
                className="color-ref-border-demo"
                style={{ borderStyle: 'solid', borderWidth: 1, borderColor: 'var(--ink-dim)' }}
              />
            }
            label="Selected (solid, ink-dim)"
            usage="The currently selected/active slot — same color as at rest, dashed → solid is the only signal."
          />
          <ColorRefRow
            swatch={
              <div
                className="color-ref-border-demo"
                style={{ borderStyle: 'solid', borderWidth: 1, borderColor: 'var(--amber)' }}
              />
            }
            label="Pinned (solid, amber)"
            usage="A slot with an exact required operator — always solid, never dashed, since it can't be 'unselected'."
          />
          <ColorRefRow
            swatch={
              <div
                className="color-ref-border-demo"
                style={{ borderStyle: 'solid', borderWidth: 1, borderColor: 'var(--alert)' }}
              />
            }
            label="Infeasible (solid, alert)"
            usage="No operator can satisfy this slot's constraints together with the squad-wide ones."
          />
        </ColorRefSection>
      </div>
    </div>
  );
}
