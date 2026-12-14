import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import Icon from './Icon';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

const FOCUSABLE =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * Dialog over a dark overlay. Closes from its X, Escape, or a click outside,
 * and keeps keyboard focus inside while open. Render it only while it should
 * be open; mounting is what opens it.
 *
 * @example
 *   {open && <Modal title="Credits" onClose={() => setOpen(false)}>…</Modal>}
 */
export default function Modal({ title, onClose, children }: Props) {
  const titleId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Focus would otherwise stay on the page behind, leaving a keyboard user to
  // tab through all of it. It goes to the close button, as the container isn't
  // interactive, and returns to whatever opened the modal afterwards.
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previousFocus?.focus();
  }, []);

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'Tab') keepFocusInside(e, contentRef.current);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        ref={contentRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="modal-header">
          <h3 id={titleId}>{title}</h3>
          <button
            type="button"
            ref={closeRef}
            className="slot-editor-remove"
            onClick={onClose}
            aria-label="Close"
          >
            <Icon name="dangerous" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// Wraps Tab and Shift+Tab around at the ends; a dialog gets this natively only
// when it's a <dialog> element.
function keepFocusInside(e: KeyboardEvent, container: HTMLElement | null) {
  const focusable = container?.querySelectorAll<HTMLElement>(FOCUSABLE);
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
}
