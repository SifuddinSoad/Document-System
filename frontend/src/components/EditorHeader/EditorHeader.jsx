import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import Button from '../Button';
import Icon from '../Icon';
import SaveStatus from '../SaveStatus';
import MenuBar from '../MenuBar';
import AttachmentsButton from '../AttachmentsButton';
import { ROUTES } from '../../constants/routes';
import styles from './EditorHeader.module.css';

// Google-Docs style header: logo | title + save status, menu bar underneath | attachments, people, Share.
const EditorHeader = ({
  title, canRename, isOwner, readOnly, saveStatus, onRetrySave, onTitleChange,
  menus, members = [], onShare, attachments, extra, readOnlyLabel,
}) => {
  const [draft, setDraft] = useState(title);
  useEffect(() => setDraft(title), [title]);

  const commit = () => {
    const value = draft.trim();
    if (!value) return setDraft(title);
    if (value !== title) onTitleChange(value);
  };

  return (
    <header className={styles.header}>
      <Link to={ROUTES.HOME} className={styles.home} aria-label="Back to documents" title="Docs home">
        <Icon name="doc" size={36} strokeWidth={1.5} />
      </Link>

      <div className={styles.titleBlock}>
        <div className={styles.titleRow}>
          <input
            className={styles.title}
            aria-label="Document title"
            value={draft}
            readOnly={!canRename}
            maxLength={200}
            size={Math.max(8, Math.min(48, draft.length + 1))}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') { setDraft(title); e.currentTarget.blur(); }
            }}
          />
          <span className={styles.ownership}>{isOwner ? 'Owned by you' : 'Shared with you'}</span>
          <SaveStatus status={saveStatus} readOnly={readOnly} readOnlyLabel={readOnlyLabel} onRetry={onRetrySave} />
        </div>
        <MenuBar menus={menus} />
      </div>

      <div className={styles.actions}>
        {extra}
        <AttachmentsButton {...attachments} />
        <div className={styles.avatars}>
          {!extra && members.slice(0, 4).map((m, i) => (
            <span key={m.id} className={styles.avatarItem}>
              <Avatar name={m.name} size={30} muted={i > 0} title={`${m.name} (${m.role})`} />
            </span>
          ))}
          {!extra && members.length > 4 && <span className={styles.more}>+{members.length - 4}</span>}
        </div>
        <Button className={styles.share} icon={<Icon name="lock" size={16} strokeWidth={2} />} onClick={onShare}>
          {isOwner ? 'Share' : 'People'}
        </Button>
      </div>
    </header>
  );
};

export default EditorHeader;
