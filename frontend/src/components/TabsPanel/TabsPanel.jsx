import { useState } from 'react';
import Icon from '../Icon';
import styles from './TabsPanel.module.css';

// Left sidebar: the document's tabs (Google Docs "Document tabs") + the active tab's outline.
const TabsPanel = ({ tabs, activeId, peers = [], canManage, outline = [], onSelect, onAdd, onRename, onRemove, onMove, onJump }) => {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState('');
  const [collapsed, setCollapsed] = useState(false);

  const startRename = (t) => { setEditingId(t.id); setDraft(t.title); };
  const commit = (t) => {
    const v = draft.trim();
    setEditingId(null);
    if (v && v !== t.title) onRename(t, v);
  };

  if (collapsed) {
    return (
      <aside className={`${styles.panel} ${styles.collapsed} no-print`} aria-label="Document tabs">
        <button type="button" className={styles.iconBtn} onClick={() => setCollapsed(false)} aria-label="Show tabs" title="Show tabs">
          <Icon name="tabs" size={20} />
        </button>
      </aside>
    );
  }

  return (
    <aside className={`${styles.panel} no-print`} aria-label="Document tabs">
      <div className={styles.head}>
        <button type="button" className={styles.iconBtn} onClick={() => setCollapsed(true)} aria-label="Hide tabs" title="Hide tabs">
          <Icon name="arrowLeft" size={18} />
        </button>
        <span className={styles.heading}>Document tabs</span>
        {canManage && (
          <button type="button" className={styles.iconBtn} onClick={onAdd} aria-label="Add tab" title="Add tab">
            <Icon name="plus" size={18} />
          </button>
        )}
      </div>

      <ul className={styles.list}>
        {tabs.map((t, i) => {
          const active = t.id === activeId;
          const here = peers.filter((p) => p.tabId === t.id);
          return (
            <li key={t.id}>
              <div className={`${styles.tab} ${active ? styles.active : ''}`}>
                {editingId === t.id ? (
                  <input
                    className={styles.rename}
                    aria-label="Tab name"
                    value={draft}
                    maxLength={100}
                    autoFocus
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={() => commit(t)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                  />
                ) : (
                  <button type="button" className={styles.tabBtn} onClick={() => onSelect(t.id)} onDoubleClick={() => canManage && startRename(t)} aria-current={active ? 'page' : undefined}>
                    <Icon name="file" size={16} />
                    <span className={styles.tabTitle}>{t.title}</span>
                    <span className={styles.dots} aria-label={here.length ? `${here.map((p) => p.name).join(', ')} here` : undefined}>
                      {here.slice(0, 3).map((p) => <span key={p.clientId} className={styles.dot} style={{ background: p.color }} title={p.name} />)}
                    </span>
                  </button>
                )}
                {canManage && editingId !== t.id && (
                  <span className={styles.tabActions}>
                    <button type="button" className={styles.mini} onClick={() => startRename(t)} aria-label={`Rename ${t.title}`} title="Rename"><Icon name="edit" size={14} /></button>
                    <button type="button" className={styles.mini} disabled={i === 0} onClick={() => onMove(t, -1)} aria-label={`Move ${t.title} up`} title="Move up"><Icon name="chevronUp" size={14} /></button>
                    <button type="button" className={styles.mini} disabled={i === tabs.length - 1} onClick={() => onMove(t, 1)} aria-label={`Move ${t.title} down`} title="Move down"><Icon name="chevronDown" size={14} /></button>
                    <button type="button" className={styles.mini} disabled={tabs.length <= 1} onClick={() => onRemove(t)} aria-label={`Delete ${t.title}`} title="Delete"><Icon name="trash" size={14} /></button>
                  </span>
                )}
              </div>
              {active && outline.length > 0 && (
                <ul className={styles.outline} aria-label="Outline">
                  {outline.map((h) => (
                    <li key={h.pos}>
                      <button type="button" className={styles.outlineItem} style={{ paddingLeft: 8 + (h.level - 1) * 12 }} onClick={() => onJump(h.pos)}>{h.text}</button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
};

export default TabsPanel;
