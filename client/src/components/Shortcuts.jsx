import { Fragment, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from './ui';

const GO = { d: ['/', 'Dashboard'], t: ['/team', 'My team'], b: ['/team/board', 'Task board'], u: ['/updates', 'Work updates'], m: ['/milestones', 'Milestones'], c: ['/calendar', 'Calendar'], l: ['/leaderboard', 'Leaderboard'], h: ['/hall-of-fame', 'Hall of fame'], n: ['/notifications', 'Inbox'], p: ['/problems', 'Problem statements'], s: ['/settings', 'Settings'] };

/** Vim-style "g then x" navigation + "?" for help. */
export default function Shortcuts() {
  const nav = useNavigate();
  const [help, setHelp] = useState(false);
  const pending = useRef(0);
  useEffect(() => {
    const k = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable) return;
      if (e.key === '?') { e.preventDefault(); setHelp((h) => !h); return; }
      if (e.key === 'g') { pending.current = Date.now(); return; }
      if (Date.now() - pending.current < 1200 && GO[e.key]) { e.preventDefault(); pending.current = 0; nav(GO[e.key][0]); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [nav]);
  if (!help) return null;
  return (
    <Modal title="Keyboard shortcuts" onClose={() => setHelp(false)}>
      <div className="shortcut-grid">
        <span><kbd>Ctrl</kbd> <kbd>K</kbd> / <kbd>/</kbd></span><span>Command palette & search</span>
        <span><kbd>?</kbd></span><span>This help</span>
        <span><kbd>Esc</kbd></span><span>Close dialogs</span>
        {Object.entries(GO).map(([k, [, l]]) => <Fragment key={k}><span><kbd>g</kbd> <kbd>{k}</kbd></span><span>Go to {l}</span></Fragment>)}
      </div>
    </Modal>
  );
}
