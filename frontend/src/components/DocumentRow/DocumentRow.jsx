import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Badge from '../Badge';
import Icon from '../Icon';
import { documentPath } from '../../constants/routes';
import { ROLE_LABELS } from '../../constants/config';
import { formatDate } from '../../utils/format';
import styles from './DocumentRow.module.css';

const DocumentRow = ({ document: doc, onRename, onDelete, onLeave }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (e) => !menuRef.current?.contains(e.target) && setMenuOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const canRename = doc.role === 'owner' || doc.role === 'editor';
  const run = (fn) => () => { setMenuOpen(false); fn(doc); };

  return (
    <div className={styles.row}>
      <Link to={documentPath(doc.id)} className={styles.main}>
        <span className={styles.icon}><Icon name="file" /></span>
        <span className={styles.title}>{doc.title}</span>
        {!doc.isOwner && (
          <Badge icon={<Icon name="people" size={12} strokeWidth={2} />}>
            Shared with me · {ROLE_LABELS[doc.role]}
          </Badge>
        )}
      </Link>
      <span className={styles.owner}>{doc.isOwner ? 'me' : doc.owner?.name}</span>
      <span className={styles.date}>{formatDate(doc.updatedAt)}</span>
      <div className={styles.menuWrap} ref={menuRef}>
        <button type="button" className={styles.menuButton} onClick={() => setMenuOpen((o) => !o)} aria-label={`More actions for ${doc.title}`} aria-haspopup="menu" aria-expanded={menuOpen}>
          <Icon name="more" />
        </button>
        {menuOpen && (
          <div className={styles.menu} role="menu">
            <Link role="menuitem" to={documentPath(doc.id)} className={styles.menuItem}><Icon name="file" size={18} /> Open</Link>
            {canRename && <button type="button" role="menuitem" className={styles.menuItem} onClick={run(onRename)}><Icon name="edit" size={18} /> Rename</button>}
            {doc.isOwner ? (
              <button type="button" role="menuitem" className={`${styles.menuItem} ${styles.danger}`} onClick={run(onDelete)}><Icon name="trash" size={18} /> Delete</button>
            ) : (
              <button type="button" role="menuitem" className={`${styles.menuItem} ${styles.danger}`} onClick={run(onLeave)}><Icon name="logout" size={18} /> Remove from my list</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentRow;
