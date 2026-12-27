import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { squads as squadsApi } from '../api';
import {
  getLocalSquads,
  deleteLocalSquad,
  markSquadSynced,
  isSquadSynced,
  buildShareUrl,
  type LocalSquad,
} from '../lib/localSquads';
import { mergeSquadsFromAccount } from '../lib/squadSync';
import { useAuth } from '../context/AuthContext';
import SyncUploadButton from '../components/SyncUploadButton';
import { copyText } from '../lib/clipboard';
import { useStageCodes } from '../lib/stageCodes';

const AVATAR_BASE =
  'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/avatar';

export default function MySquadsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [squads, setSquads] = useState<LocalSquad[]>([]);
  const [uploading, setUploading] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState<string | null>(null);
  const stageCodes = useStageCodes();

  useEffect(() => {
    setSquads(getLocalSquads());
    if (user) {
      // Silent background pull: only folds in squads the account has that are
      // newer than (or absent from) this device — never overwrites a fresher
      // local edit, so there's nothing here that needs a status message or a
      // manual trigger.
      mergeSquadsFromAccount()
        .then(setSquads)
        .catch(() => {});
    }
  }, [user]);

  const handleDelete = (squad: LocalSquad) => {
    deleteLocalSquad(squad.id);
    setSquads(getLocalSquads());
    // Best-effort: only a squad that has actually reached the account needs to be
    // removed there too. One that was never synced has nothing to delete server-side.
    if (user && squad.syncedAt) {
      squadsApi.remove(squad.id).catch(() => {});
    }
  };

  const handleCopy = (squad: LocalSquad) => {
    copyText(buildShareUrl(squad), () => setCopied(squad.id));
  };

  const handleUpload = async (squad: LocalSquad) => {
    setUploading((prev) => new Set(prev).add(squad.id));
    try {
      await squadsApi.upsert(squad.id, {
        name: squad.name,
        operators: squad.operators,
        stage: squad.stage,
        notes: squad.notes,
      });
      markSquadSynced(squad.id, squad.updatedAt);
      setSquads(getLocalSquads());
    } catch {
      // Leave the squad marked unsynced so the upload button stays available to retry.
    } finally {
      setUploading((prev) => {
        const next = new Set(prev);
        next.delete(squad.id);
        return next;
      });
    }
  };

  return (
    <div className="my-squads-page">
      <div className="my-squads-header">
        <div>
          <h2>My Squads</h2>
        </div>
      </div>

      {squads.length === 0 ? (
        <p>No squads saved.</p>
      ) : (
        <div className="squads-list">
          {squads.map((squad) => (
            <div key={squad.id} className="squad-card">
              <div className="squad-card-top">
                <div className="squad-card-meta">
                  <strong className="squad-card-name" title={squad.name}>
                    {squad.name}
                  </strong>
                  {squad.stage && stageCodes[squad.stage] && (
                    <span className="squad-stage">{stageCodes[squad.stage]}</span>
                  )}
                </div>
                <div className="squad-row-actions">
                  {user && (
                    <SyncUploadButton
                      synced={isSquadSynced(squad)}
                      uploading={uploading.has(squad.id)}
                      itemLabel="squad"
                      onUpload={() => handleUpload(squad)}
                    />
                  )}
                  <button
                    className="btn btn-secondary"
                    onClick={() => navigate(`/builder?squad=${squad.id}`)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-secondary btn-stable"
                    onClick={() => handleCopy(squad)}
                    onBlur={() => setCopied(null)}
                  >
                    <span className="btn-stable-ghost" aria-hidden="true">
                      Copy Link
                    </span>
                    <span>{copied === squad.id ? 'Copied!' : 'Copy Link'}</span>
                  </button>
                  <button className="btn btn-danger" onClick={() => handleDelete(squad)}>
                    Delete
                  </button>
                </div>
              </div>
              <div className="squad-card-avatars-region">
                <div className="squad-card-avatars">
                  {squad.operators.length > 0 ? (
                    squad.operators.map((gameId) => (
                      <div key={gameId} className="slot-avatar-wrap">
                        <img
                          src={`${AVATAR_BASE}/${gameId}.png`}
                          alt={gameId}
                          className="squad-avatar-thumb"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                        <span className="slot-rarity-label" style={{ visibility: 'hidden' }}>
                          6*
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="slot-avatar-wrap" style={{ visibility: 'hidden' }}>
                      <div className="squad-avatar-thumb" />
                      <span className="slot-rarity-label">6*</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
