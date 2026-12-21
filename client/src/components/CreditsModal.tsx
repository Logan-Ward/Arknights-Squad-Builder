import type { ReactNode } from 'react';
import Modal from './Modal';

/** Credits for the third-party art, data and fonts the site uses. */
export default function CreditsModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Credits" onClose={onClose}>
      <dl className="credits-list">
        <Credit label="Class and branch icons">
          <Source href="https://github.com/tohmatosauce/ak-branch-icons">ak-branch-icons</Source> by
          tohmatosauce
        </Credit>
        <Credit label="Operator and stage images">
          <Source href="https://github.com/yuanyan3060/ArknightsGameResource">
            ArknightsGameResource
          </Source>{' '}
          by yuanyan3060
        </Credit>
        <Credit label="Operator, stage and faction data">
          <Source href="https://github.com/HellaOrg/HellaAPI">HellaAPI</Source> by HellaOrg
        </Credit>
        <Credit label="Fonts">
          Chakra Petch, Inter and Azeret Mono (SIL Open Font License), from{' '}
          <Source href="https://fonts.google.com">Google Fonts</Source>
        </Credit>
        <Credit label="Interface icons">
          <Source href="https://github.com/google/material-design-icons">Material Symbols</Source>{' '}
          Sharp by Google (Apache 2.0)
        </Credit>
        <Credit label="Visitor statistics">
          <Source href="https://www.goatcounter.com">GoatCounter</Source>, which counts page views
          without cookies or personal data
        </Credit>
        <Credit label="Arknights">
          This is an unofficial fan project, not affiliated with or endorsed by Hypergryph or
          Yostar. Arknights and its artwork belong to their respective owners.
        </Credit>
      </dl>
    </Modal>
  );
}

function Credit({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}
