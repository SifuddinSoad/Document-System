import { useState } from 'react';
import Button from '../Button';
import Icon from '../Icon';
import Spinner from '../Spinner';
import styles from './VersionHistoryPanel.module.css';

const dayOf = (iso) => {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date(); y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
};
const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// Right side panel: saved versions grouped by day. Selecting one previews it in place of the editor.
const VersionHistoryPanel = ({ versions, loading, selectedId, onSelect, onNameCurrent, onRename, onRestore, onClose }) => {
  const [renaming, setRenaming] = useState(null);
  const [draft, setDraft] = useState('');
  const groups = [];
  versions.forEach((v) => {
    const day = dayOf(v.createdAt);
    const g = groups.find((x) => x.day === day);
    if (g) g.items.push(v); else groups.push({ day, items: [v] });
  });

  const commit = (v) => {
    setRenaming(null);
    if (draft.trim() !== (v.name || '')) onRename(v, draft.trim());
  };

  return (
    <aside className={`${styles.panel} no-print`} aria-label="Version history">
      <div className={styles.head}>
        <h2 className={styles.title}>Version history</h2>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close version history"><Icon name="close" size={18} /></button>
      </div>
      <button type="button" className={`${styles.item} ${!selectedId ? styles.selected : ''}`} onClick={() => onSelect(null)}>
        <span className={styles.label}>Current version</span>
        <span className={styles.sub}>Live document</span>
      </button>
      {loading && <Spinner size={20} label="Loading versions" />}
      {!loading && versions.length === 0 && <p className={styles.empty}>No saved versions yet. A version is saved automatically every 10 minutes while people edit.</p>}
      {groups.map((g) => (
        <div key={g.day} className={styles.group}>
          <span className={styles.day}>{g.day}</span>
          {g.items.map((v) => (
            <div key={v.id} className={`${styles.item} ${selectedId === v.id ? styles.selected : ''}`}>
              {renaming === v.id ? (
                <input
                  className={styles.rename}
                  aria-label="Version name"
                  value={draft}
                  maxLength={100}
                  autoFocus
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => commit(v)}
                  onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setRenaming(null); }}
                />
              ) : (
                <button type="button" className={styles.pick} onClick={() => onSelect(v.id)}>
                  <span className={styles.label}>{v.name ? `“${v.name}” · ${time(v.createdAt)}` : time(v.createdAt)}</span>
                  <span className={styles.sub}>{v.author?.name || 'Automatic'}</span>
                </button>
              )}
              {selectedId === v.id && renaming !== v.id && (
                <span className={styles.actions}>
                  <Button size="sm" variant="secondary" onClick={() => { setRenaming(v.id); setDraft(v.name || ''); }}>Name</Button>
                  <Button size="sm" onClick={() => onRestore(v)}>Restore</Button>
                </span>
              )}
            </div>
          ))}
        </div>
      ))}
      <Button variant="secondary" className={styles.nameBtn} onClick={onNameCurrent}>Name current version</Button>
    </aside>
  );
};

export default VersionHistoryPanel;
