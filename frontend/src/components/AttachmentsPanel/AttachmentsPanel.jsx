import Icon from '../Icon';
import Spinner from '../Spinner';
import { fileExtension, formatDate, formatSize } from '../../utils/format';
import styles from './AttachmentsPanel.module.css';

const AttachmentsPanel = ({ attachments, loading, canAdd, canDelete, onAdd, onDownload, onInsert, onDelete, flat = false }) => (
  <section className={`${styles.panel} ${flat ? styles.flat : ''}`} aria-labelledby="attachments-heading">
    <div className={styles.head}>
      <h3 id="attachments-heading" className={styles.heading}>Attachments</h3>
      {canAdd && <button type="button" className={styles.add} onClick={onAdd}>+ Attach file</button>}
    </div>
    {loading ? (
      <div className={styles.center}><Spinner size={20} /></div>
    ) : attachments.length === 0 ? (
      <p className={styles.empty}>No files attached yet.</p>
    ) : (
      <ul className={styles.list}>
        {attachments.map((a) => (
          <li key={a.id} className={styles.item}>
            <span className={styles.ext}>{fileExtension(a.name)}</span>
            <span className={styles.info}>
              <span className={styles.name} title={a.name}>{a.name}</span>
              <span className={styles.meta}>{formatSize(a.size)} · {formatDate(a.createdAt)}</span>
            </span>
            {onInsert && (
              <button type="button" className={styles.insert} onClick={() => onInsert(a)} title="Place in document at the cursor">
                Insert
              </button>
            )}
            <button type="button" className={styles.iconButton} onClick={() => onDownload(a)} aria-label={`Download ${a.name}`}>
              <Icon name="download" size={16} strokeWidth={2} />
            </button>
            {canDelete(a) && (
              <button type="button" className={styles.iconButton} onClick={() => onDelete(a)} aria-label={`Delete ${a.name}`}>
                <Icon name="trash" size={16} strokeWidth={2} />
              </button>
            )}
          </li>
        ))}
      </ul>
    )}
  </section>
);

export default AttachmentsPanel;
