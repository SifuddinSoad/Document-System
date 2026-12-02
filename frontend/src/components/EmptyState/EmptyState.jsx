import Icon from '../Icon';
import styles from './EmptyState.module.css';

const EmptyState = ({ icon = 'doc', title, description, action }) => (
  <div className={styles.empty}>
    <span className={styles.icon}><Icon name={icon} size={32} /></span>
    <h3 className={styles.title}>{title}</h3>
    {description && <p className={styles.description}>{description}</p>}
    {action}
  </div>
);

export default EmptyState;
