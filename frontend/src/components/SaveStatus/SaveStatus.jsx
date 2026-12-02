import Icon from '../Icon';
import Spinner from '../Spinner';
import styles from './SaveStatus.module.css';

const SaveStatus = ({ status, readOnly, readOnlyLabel = 'View only', onRetry }) => {
  if (status === 'offline') {
    return (
      <span className={`${styles.status} ${styles.error}`} role="status">
        <Icon name="cloudOff" size={14} strokeWidth={2} /> Offline — changes will sync when you reconnect
      </span>
    );
  }
  if (readOnly) {
    return <span className={styles.status}><Icon name="eye" size={14} strokeWidth={2} /> {readOnlyLabel}</span>;
  }
  if (status === 'error') {
    return (
      <span className={`${styles.status} ${styles.error}`} role="alert">
        <Icon name="cloudOff" size={14} strokeWidth={2} /> Not saved
        <button type="button" className={styles.retry} onClick={onRetry}>Retry</button>
      </span>
    );
  }
  if (status === 'saving' || status === 'pending') {
    return <span className={styles.status} aria-live="polite"><Spinner size={12} /> Saving…</span>;
  }
  return <span className={styles.status} aria-live="polite"><Icon name="cloud" size={14} strokeWidth={2} /> Saved</span>;
};

export default SaveStatus;
