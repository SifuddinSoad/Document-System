import { useEffect, useState } from 'react';
import { getMarkRange } from '@tiptap/core';
import styles from './LinkBubble.module.css';

// Card under a link when the cursor is on it (like Google Docs): open, edit, remove.
function LinkBubble({ editor, onOpen, onEdit }) {
  const [hit, setHit] = useState(null);

  useEffect(() => {
    if (!editor) return undefined;
    const update = () => {
      const { state } = editor;
      const type = state.schema.marks.link;
      const { $from, empty } = state.selection;
      const mark = [...($from.nodeAfter?.marks || []), ...($from.nodeBefore?.marks || [])].find((m) => m.type === type)
        || (!empty && state.doc.rangeHasMark(state.selection.from, state.selection.to, type) && $from.marks().find((m) => m.type === type));
      if (!mark || !editor.isFocused) { setHit(null); return; }
      const c = editor.view.coordsAtPos(state.selection.from);
      setHit({ href: mark.attrs.href, top: c.bottom + 8, left: c.left });
    };
    editor.on('selectionUpdate', update);
    editor.on('transaction', update);
    editor.on('blur', update);
    return () => { editor.off('selectionUpdate', update); editor.off('transaction', update); editor.off('blur', update); };
  }, [editor]);

  if (!hit) return null;
  const keep = (fn) => (e) => { e.preventDefault(); fn(); };
  const selectLink = () => {
    const { state } = editor;
    const range = getMarkRange(state.selection.$from, state.schema.marks.link)
      || getMarkRange(state.doc.resolve(state.selection.from - 1), state.schema.marks.link);
    if (range) editor.commands.setTextSelection(range);
  };
  return (
    <div className={`${styles.card} no-print`} style={{ top: hit.top, left: hit.left }} role="dialog" aria-label="Link">
      <a className={styles.url} href={hit.href} title={hit.href} onMouseDown={keep(() => onOpen(hit.href))}>{hit.href}</a>
      <button type="button" className={styles.btn} onMouseDown={keep(() => onOpen(hit.href))}>Open</button>
      {editor.isEditable && (
        <>
          <button type="button" className={styles.btn} onMouseDown={keep(() => { selectLink(); onEdit(); })}>Edit</button>
          <button type="button" className={styles.btn} onMouseDown={keep(() => { selectLink(); editor.chain().focus().unsetLink().run(); })}>Remove</button>
        </>
      )}
    </div>
  );
}

export default LinkBubble;
