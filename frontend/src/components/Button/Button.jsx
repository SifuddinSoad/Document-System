import Spinner from '../Spinner';
import styles from './Button.module.css';

const Button = ({ children, variant = 'primary', size = 'md', loading = false, icon, className = '', disabled, ...props }) => (
  <button
    className={`${styles.button} ${styles[variant]} ${styles[size]} ${className}`}
    disabled={disabled || loading}
    {...props}
  >
    {loading ? <Spinner size={16} /> : icon}
    {children && <span>{children}</span>}
  </button>
);

export default Button;
