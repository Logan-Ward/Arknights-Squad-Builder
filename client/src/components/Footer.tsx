import { useState } from 'react';
import CreditsModal from './CreditsModal';

/**
 * Site-wide links, at the end of every page. Links and buttons placed directly
 * in .site-footer-inner share one style and wrap on narrow screens.
 */
export default function Footer() {
  const [creditsOpen, setCreditsOpen] = useState(false);

  return (
    <>
      <footer className="site-footer">
        <div className="site-footer-inner">
          {/* A button, since it opens a dialog rather than navigating. */}
          <button type="button" aria-haspopup="dialog" onClick={() => setCreditsOpen(true)}>
            Credits
          </button>
        </div>
      </footer>
      {creditsOpen && <CreditsModal onClose={() => setCreditsOpen(false)} />}
    </>
  );
}
