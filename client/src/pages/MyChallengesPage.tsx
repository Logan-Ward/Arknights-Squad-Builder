import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { challenges as challengesApi, factions as factionsApi } from '../api';
import {
  getLocalChallenges,
  deleteLocalChallenge,
  markChallengeSynced,
  isChallengeSynced,
  buildChallengeUrl,
  type LocalChallenge,
} from '../lib/localSquads';
import { mergeChallengesFromAccount } from '../lib/challengeSync';
import { useAuth } from '../context/AuthContext';
import SlotCard from '../components/SlotCard';
import SyncUploadButton from '../components/SyncUploadButton';
import ChallengeConstraintsPills from '../components/ChallengeConstraintsPills';
import { copyText } from '../lib/clipboard';
import { useStageCodes } from '../lib/stageCodes';

export default function MyChallengesPage() {
  const { user } = useAuth();
  const [challenges, setChallenges] = useState<LocalChallenge[]>([]);
  const [uploading, setUploading] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState<string | null>(null);
  const [factionNames, setFactionNames] = useState<Record<string, string>>({});
  const stageCodes = useStageCodes();

  useEffect(() => {
    setChallenges(getLocalChallenges());
    if (user) {
      // Silent background pull — see MySquadsPage's identical effect.
      mergeChallengesFromAccount()
        .then(setChallenges)
        .catch(() => {});
    }
    factionsApi
      .list()
      .then((list) => setFactionNames(Object.fromEntries(list.map((f) => [f.id, f.name]))))
      .catch(() => {});
  }, [user]);

  const handleDelete = (challenge: LocalChallenge) => {
    deleteLocalChallenge(challenge.id);
    setChallenges(getLocalChallenges());
    // Best-effort, and only if it was ever synced. Links already shared keep
    // working, since they carry the whole challenge.
    if (user && challenge.syncedAt) {
      challengesApi.remove(challenge.id).catch(() => {});
    }
  };

  const handleCopy = (c: LocalChallenge) => {
    copyText(buildChallengeUrl(c), () => setCopied(c.id));
  };

  const handleUpload = async (challenge: LocalChallenge) => {
    setUploading((prev) => new Set(prev).add(challenge.id));
    try {
      await challengesApi.upsert(challenge.id, {
        name: challenge.name,
        stage: challenge.stage,
        constraints: challenge.constraints,
      });
      markChallengeSynced(challenge.id, challenge.updatedAt);
      setChallenges(getLocalChallenges());
    } catch {
      // Leave the challenge marked unsynced so the upload button stays available to retry.
    } finally {
      setUploading((prev) => {
        const next = new Set(prev);
        next.delete(challenge.id);
        return next;
      });
    }
  };

  return (
    <div className="my-squads-page">
      <div className="my-squads-header">
        <div>
          <h2>My Challenges</h2>
        </div>
      </div>

      {challenges.length === 0 ? (
        <p>No challenges saved.</p>
      ) : (
        <div className="squads-list">
          {challenges.map((c) => {
            // A slot beyond the last constrained one is never actually stored
            // (ChallengeBuilderPage trims trailing unconstrained slots off the
            // saved array) — pad the display back out to the declared squad
            // limit so a free slot still shows its own "Any Operator" icon
            // instead of just not being there.
            const savedSlots = c.constraints?.slots ?? [];
            const totalSlots = Math.max(savedSlots.length, c.constraints?.teamSize ?? 0);
            return (
              <div key={c.id} className="squad-card">
                <div className="squad-card-top">
                  <div className="squad-card-meta">
                    <strong className="squad-card-name" title={c.name}>
                      {c.name}
                    </strong>
                    {c.stage && stageCodes[c.stage] && (
                      <span className="squad-stage">{stageCodes[c.stage]}</span>
                    )}
                  </div>
                  <div className="squad-row-actions">
                    {user && (
                      <SyncUploadButton
                        synced={isChallengeSynced(c)}
                        uploading={uploading.has(c.id)}
                        itemLabel="challenge"
                        onUpload={() => handleUpload(c)}
                      />
                    )}
                    <Link to={`/challenge/${c.id}`} className="btn btn-secondary">
                      Solve
                    </Link>
                    <Link to={`/challenge/create?edit=${c.id}`} className="btn btn-secondary">
                      Edit
                    </Link>
                    <button
                      className="btn btn-secondary btn-stable"
                      onClick={() => handleCopy(c)}
                      onBlur={() => setCopied(null)}
                    >
                      <span className="btn-stable-ghost" aria-hidden="true">
                        Copy Link
                      </span>
                      <span>{copied === c.id ? 'Copied!' : 'Copy Link'}</span>
                    </button>
                    <button className="btn btn-danger" onClick={() => handleDelete(c)}>
                      Delete
                    </button>
                  </div>
                </div>
                <ChallengeConstraintsPills
                  constraints={c.constraints}
                  factionNames={factionNames}
                />

                <div className="squad-card-avatars">
                  {totalSlots > 0 ? (
                    Array.from({ length: totalSlots }, (_, i) => (
                      <SlotCard key={i} slot={savedSlots[i] ?? {}} />
                    ))
                  ) : (
                    <div className="slot-avatar-wrap" style={{ visibility: 'hidden' }}>
                      <div className="slot-avatar-icon" />
                      <span className="slot-rarity-label">6*</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
