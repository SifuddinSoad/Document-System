import { useEffect, useReducer, useRef, useState } from 'react';
import Icon from '../Icon';
import styles from './FindReplace.module.css';

const FindReplace = ({ editor, canEdit, onClose }) => {
  const [term, setTerm] = useState('');
  const [replacement, setReplacement] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [, rerender] = useReducer((x) => x + 1, 0);
  const inputRef = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    editor.commands.setSearchTerm(term, matchCase);
    rerender();
  }, [editor, term, matchCase]);
  useEffect(() => {
    editor.on('transaction', rerender);
    return () => { editor.off('transaction', rerender); editor.commands.clearSearch(); };
  }, [editor]);

  const { results, index } = editor.storage.searchReplace;
  const count = results.length ? `${index + 1} of ${results.length}` : term ? 'No results' : '';

  return (
    <div className={styles.panel} role="dialog" aria-label="Find and replace">
      <div className={styles.row}>
        <label className={styles.field}>
          <span className="visually-hidden">Find</span>
          <input
            ref={inputRef}
            placeholder="Find in document"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); e.shiftKey ? editor.commands.findPrevious() : editor.commands.findNext(); }
              if (e.key === 'Escape') onClose();
            }}
          />
          <span className={styles.count}>{count}</span>
        </label>
        <button type="button" className={styles.icon} aria-label="Previous match" onClick={() => editor.commands.findPrevious()}><Icon name="chevronUp" size={18} /></button>
        <button type="button" className={styles.icon} aria-label="Next match" onClick={() => editor.commands.findNext()}><Icon name="chevronDown" size={18} /></button>
        <button type="button" className={styles.icon} aria-label="Close find" onClick={onClose}><Icon name="close" size={18} /></button>
      </div>
      {canEdit && (
        <div className={styles.row}>
          <label className={styles.field}>
            <span className="visually-hidden">Replace with</span>
            <input placeholder="Replace with" value={replacement} onChange={(e) => setReplacement(e.target.value)} />
          </label>
          <button type="button" className={styles.text} disabled={!results.length} onClick={() => editor.commands.replaceCurrent(replacement)}>Replace</button>
          <button type="button" className={styles.text} disabled={!results.length} onClick={() => editor.commands.replaceAll(replacement)}>All</button>
        </div>
      )}
      <label className={styles.option}>
        <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} /> Match case
      </label>
    </div>
  );
};

export default FindReplace;
