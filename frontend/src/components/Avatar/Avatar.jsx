import { initials } from '../../utils/format';
import styles from './Avatar.module.css';

const Avatar = ({ name, size = 32, muted = false, title }) => (
  <span
    className={`${styles.avatar} ${muted ? styles.muted : ''}`}
    style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    title={title || name}
    aria-hidden="true"
  >
    {initials(name)}
  </span>
);

export default Avatar;
