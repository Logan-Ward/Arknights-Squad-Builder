import type { ChangeEvent, FocusEvent } from 'react';
import InfoTooltip from './InfoTooltip';

interface Props {
  eyebrowText: string;
  tooltipLabel: string;
  countLabel: string;
  count?: number;
  maxCount?: number;
  nameValue: string;
  onNameChange: (value: string) => void;
  namePlaceholder: string;
  onNameFocus?: (e: FocusEvent<HTMLInputElement>) => void;
  saveLabel: string;
  saveGhostLabel: string;
  onSave: () => void;
  saveDisabled: boolean;
  copyLabel: string;
  copyGhostLabel: string;
  onCopyLink: () => void;
  copyDisabled: boolean;
}

// Shared by SquadBuilderPage and ChallengeBuilderPage so their headers stay
// visually identical without hand-syncing edits across both files.
export default function BuilderHeader({
  eyebrowText,
  tooltipLabel,
  countLabel,
  count,
  maxCount,
  nameValue,
  onNameChange,
  namePlaceholder,
  onNameFocus,
  saveLabel,
  saveGhostLabel,
  onSave,
  saveDisabled,
  copyLabel,
  copyGhostLabel,
  onCopyLink,
  copyDisabled,
}: Props) {
  return (
    <>
      <div className="squad-header">
        <div>
          <p className="eyebrow eyebrow-with-info">
            {eyebrowText}
            <InfoTooltip label={tooltipLabel} />
          </p>
          <h2>
            {countLabel}
            {count !== undefined && maxCount !== undefined && (
              <>
                {' '}
                (
                <span className="data-value">
                  {count}/{maxCount}
                </span>
                )
              </>
            )}
          </h2>
        </div>
        <div className="squad-action-btns">
          <button className="btn btn-primary btn-stable" onClick={onSave} disabled={saveDisabled}>
            <span className="btn-stable-ghost" aria-hidden="true">
              {saveGhostLabel}
            </span>
            <span>{saveLabel}</span>
          </button>
          <button
            className="btn btn-secondary btn-stable"
            onClick={onCopyLink}
            disabled={copyDisabled}
          >
            <span className="btn-stable-ghost" aria-hidden="true">
              {copyGhostLabel}
            </span>
            <span>{copyLabel}</span>
          </button>
        </div>
      </div>

      <div className="squad-meta">
        <input
          type="text"
          value={nameValue}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onNameChange(e.target.value)}
          onFocus={onNameFocus}
          placeholder={namePlaceholder}
          className="squad-name-input squad-title-input"
        />
      </div>
    </>
  );
}
