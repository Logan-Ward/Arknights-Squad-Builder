import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { operators as operatorsApi, stages as stagesApi } from '../api';
import { getLocalSquads } from '../lib/localSquads';
import type { Operator, Stage } from '../types';
import OperatorCard from '../components/OperatorCard';

const MAP_IMG_BASE = 'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/map';

export default function LocalSquadViewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const squad = getLocalSquads().find((s) => s.id === id);

  const [operators, setOperators] = useState<Operator[]>([]);
  const [stage, setStage] = useState<Stage | null>(null);
  const [mapImgFailed, setMapImgFailed] = useState(false);

  useEffect(() => {
    if (!squad?.operators.length) return;
    operatorsApi.byGameIds(squad.operators).then((ops) => {
      const indexed = Object.fromEntries(ops.map((op) => [op.gameId, op]));
      setOperators(squad.operators.map((id) => indexed[id]).filter(Boolean) as Operator[]);
    });
  }, [id]);

  useEffect(() => {
    if (squad?.stage) stagesApi.get(squad.stage).then(setStage).catch(() => null);
  }, [id]);

  if (!squad) {
    return (
      <div className="shared-page">
        <h2>Squad not found</h2>
        <Link to="/my-squads">Back to My Squads</Link>
      </div>
    );
  }

  return (
    <div className="shared-page">
      {stage ? (
        <div className="shared-challenge">
          <div className="shared-challenge-header">
            <div className="shared-challenge-text">
              <p className="eyebrow">Squad</p>
              <h2>{squad.name}</h2>
              <div className="shared-stage-block">
                <span className="shared-stage-code data-value">{stage.code}</span>
                <span className="shared-stage-name">{stage.name}</span>
                <span className="shared-stage-meta"><span className="data-value">{stage.apCost}</span> Sanity</span>
              </div>
            </div>
            {!mapImgFailed && (
              <img
                src={`${MAP_IMG_BASE}/${stage.stageId}.png`}
                alt={`Map for ${stage.code}`}
                className="shared-stage-map"
                onError={() => setMapImgFailed(true)}
              />
            )}
          </div>
        </div>
      ) : (
        <>
          <p className="eyebrow">Squad</p>
          <h2>{squad.name}</h2>
        </>
      )}

      <div className="shared-operator-grid">
        {operators.map((op) => (
          <OperatorCard key={op.gameId} operator={op} />
        ))}
      </div>

      <div className="shared-actions local-squad-actions">
        <button className="btn btn-primary" onClick={() => navigate(`/builder?squad=${squad.id}`)}>
          Edit in Builder
        </button>
        <Link to="/my-squads" className="btn btn-secondary">Back to My Squads</Link>
      </div>
    </div>
  );
}
