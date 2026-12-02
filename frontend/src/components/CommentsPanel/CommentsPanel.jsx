import { useState } from 'react';
import Avatar from '../Avatar';
import Button from '../Button';
import Icon from '../Icon';
import styles from './CommentsPanel.module.css';

const when = (iso) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

const Composer = ({ placeholder, submitLabel, onSubmit, onCancel, autoFocus }) => {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    try { await onSubmit(text.trim()); setText(''); } finally { setBusy(false); }
  };
  return (
    <form className={styles.composer} onSubmit={submit}>
      <label className="visually-hidden" htmlFor={`c-${submitLabel}`}>{placeholder}</label>
      <textarea
        id={`c-${submitLabel}`}
        className={styles.textarea}
        rows={2}
        placeholder={placeholder}
        value={text}
        autoFocus={autoFocus}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e); if (e.key === 'Escape') onCancel?.(); }}
      />
      <div className={styles.composerActions}>
        {onCancel && <Button type="button" variant="secondary" size="sm" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" size="sm" loading={busy} disabled={!text.trim()}>{submitLabel}</Button>
      </div>
    </form>
  );
};

// Right side panel: comment threads of the current tab. A thread = root comment + replies.
const CommentsPanel = ({ comments, tabId, activeId, me, canComment, canModerate, isOwner, draft, onCreate, onCancelDraft, onReply, onResolve, onDelete, onSelect, onClose }) => {
  const [showResolved, setShowResolved] = useState(false);
  const roots = comments.filter((c) => !c.parentId && (!c.tabId || c.tabId === tabId));
  const visible = roots.filter((c) => showResolved || !c.resolved);
  const replies = (id) => comments.filter((c) => c.parentId === id);

  return (
    <aside className={`${styles.panel} no-print`} aria-label="Comments">
      <div className={styles.head}>
        <h2 className={styles.title}>Comments</h2>
        <label className={styles.toggle}>
          <input type="checkbox" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} /> Resolved
        </label>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close comments"><Icon name="close" size={18} /></button>
      </div>

      {draft && (
        <section className={`${styles.thread} ${styles.activeThread}`}>
          <p className={styles.quote}>“{draft.quote}”</p>
          <Composer placeholder="Add a comment" submitLabel="Comment" onSubmit={onCreate} onCancel={onCancelDraft} autoFocus />
        </section>
      )}

      {!draft && visible.length === 0 && (
        <p className={styles.empty}>
          {canComment ? 'Select text and choose Insert › Comment (Ctrl+Alt+M) to start a discussion.' : 'No comments yet.'}
        </p>
      )}

      {visible.map((c) => {
        const thread = [c, ...replies(c.id)];
        const mine = c.author?.id === me?.id;
        return (
          <section
            key={c.id}
            className={`${styles.thread} ${c.id === activeId ? styles.activeThread : ''} ${c.resolved ? styles.resolved : ''}`}
            onClick={() => onSelect(c.id)}
          >
            {c.quote && <p className={styles.quote}>“{c.quote}”</p>}
            {thread.map((x) => (
              <div key={x.id} className={styles.item}>
                <Avatar name={x.author?.name || '?'} size={28} muted={x.author?.id !== me?.id} />
                <div className={styles.itemBody}>
                  <div className={styles.meta}><b>{x.author?.name || 'Deleted user'}</b> · {when(x.createdAt)}</div>
                  <p className={styles.text}>{x.body}</p>
                </div>
                {(x.author?.id === me?.id || isOwner) && (
                  <button type="button" className={styles.icon} onClick={(e) => { e.stopPropagation(); onDelete(x); }} aria-label="Delete comment" title="Delete"><Icon name="trash" size={14} /></button>
                )}
              </div>
            ))}
            {c.resolved ? (
              <div className={styles.resolvedRow}>
                <span>Resolved</span>
                {(mine || canModerate) && <Button size="sm" variant="secondary" onClick={(e) => { e.stopPropagation(); onResolve(c, false); }}>Re-open</Button>}
              </div>
            ) : (
              <>
                {canComment && c.id === activeId && <Composer placeholder="Reply" submitLabel="Reply" onSubmit={(body) => onReply(c, body)} />}
                {(mine || canModerate) && (
                  <div className={styles.threadActions}>
                    <Button size="sm" variant="secondary" icon={<Icon name="check" size={14} />} onClick={(e) => { e.stopPropagation(); onResolve(c, true); }}>Resolve</Button>
                  </div>
                )}
              </>
            )}
          </section>
        );
      })}
    </aside>
  );
};

export default CommentsPanel;
