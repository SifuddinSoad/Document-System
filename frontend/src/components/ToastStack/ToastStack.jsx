import Icon from '../Icon';
import styles from './ToastStack.module.css';

const ToastStack = ({ toasts, onDismiss }) => (
  <div className={styles.stack} role="status" aria-live="polite">
    {toasts.map((t) => (
      <div key={t.id} className={`${styles.toast} ${styles[t.type]}`}>
        <span className={styles.message}>{t.message}</span>
        <button type="button" className={styles.close} onClick={() => onDismiss(t.id)} aria-label="Dismiss">
          <Icon name="close" size={16} />
        </button>
      </div>
    ))}
  </div>
);

export default ToastStack;
