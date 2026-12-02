import styles from './Badge.module.css';

const Badge = ({ children, icon, variant = 'outline' }) => (
  <span className={`${styles.badge} ${styles[variant]}`}>
    {icon}
    {children}
  </span>
);

export default Badge;
