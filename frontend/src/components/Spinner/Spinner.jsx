import styles from './Spinner.module.css';

const Spinner = ({ size = 24, label }) => (
  <span className={styles.spinner} style={{ width: size, height: size }} role={label ? 'status' : undefined} aria-label={label} />
);

export default Spinner;
