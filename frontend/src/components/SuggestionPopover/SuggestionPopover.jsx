import { useEffect, useState } from 'react';
import { getSuggestionAt } from '../../utils/tiptap/Suggestion';
import styles from './SuggestionPopover.module.css';

const LABELS = {
  suggestionInsert: 'Suggested insertion',
  suggestionDelete: 'Suggested deletion',
  suggestionFormat: 'Suggested formatting',
  block: 'Suggested paragraph style',
  split: 'Suggested line break',
};

// Small card next to the cursor when it sits on a suggestion: accept or reject just that one.
function SuggestionPopover({ editor, enabled }) {
  const [hit, setHit] = useState(null);

  useEffect(() => {
    if (!editor || !enabled) { setHit(null); return undefined; }
    const update = () => {
      const s = getSuggestionAt(editor.state);
      if (!s || !editor.isFocused) { setHit(null); return; }
      const c = editor.view.coordsAtPos(editor.state.selection.from);
      setHit({ kind: s.kind, top: c.bottom + 8, left: c.left });
    };
    editor.on('selectionUpdate', update);
    editor.on('transaction', update);
    editor.on('blur', update);
    return () => { editor.off('selectionUpdate', update); editor.off('transaction', update); editor.off('blur', update); };
  }, [editor, enabled]);

  if (!hit) return null;
  const act = (keep) => (e) => {
    e.preventDefault();
    if (keep) editor.commands.acceptSuggestion(); else editor.commands.rejectSuggestion();
    editor.view.focus();
  };
  return (
    <div className={`${styles.card} no-print`} style={{ top: hit.top, left: hit.left }} role="dialog" aria-label={LABELS[hit.kind]}>
      <span className={styles.label}>{LABELS[hit.kind]}</span>
      <button type="button" className={styles.accept} onMouseDown={act(true)} title="Accept suggestion">✓ Accept</button>
      <button type="button" className={styles.reject} onMouseDown={act(false)} title="Reject suggestion">✕ Reject</button>
    </div>
  );
}

export default SuggestionPopover;
