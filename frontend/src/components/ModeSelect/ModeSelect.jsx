import Popover from '../Popover';
import Icon from '../Icon';
import styles from './ModeSelect.module.css';

export const MODES = [
  { id: 'editing', label: 'Editing', desc: 'Edit document directly', icon: 'edit' },
  { id: 'suggesting', label: 'Suggesting', desc: 'Edits become suggestions', icon: 'suggest' },
  { id: 'viewing', label: 'Viewing', desc: 'Read or print final document', icon: 'eye' },
];

// allowed: mode ids this person may use (suggesters only get suggesting + viewing).
const ModeSelect = ({ mode, onChange, canEdit, allowed }) => {
  const ok = allowed || (canEdit ? MODES.map((m) => m.id) : ['viewing']);
  const current = MODES.find((m) => m.id === mode);
  return (
    <Popover
      align="right"
      trigger={({ open, toggle }) => (
        <button type="button" className={`${styles.trigger} ${styles[mode]}`} onClick={toggle} aria-haspopup="menu" aria-expanded={open}>
          <Icon name={current.icon} size={18} />
          <span className={styles.label}>{current.label}</span>
          <Icon name="chevronDown" size={16} />
        </button>
      )}
    >
      {({ close }) => (
        <ul className={styles.list} role="menu">
          {MODES.map((m) => {
            const disabled = !ok.includes(m.id);
            return (
              <li key={m.id}>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={mode === m.id}
                  className={`${styles.option} ${mode === m.id ? styles.active : ''}`}
                  disabled={disabled}
                  onClick={() => { onChange(m.id); close(); }}
                >
                  <Icon name={m.icon} size={20} />
                  <span className={styles.text}>
                    <span className={styles.optLabel}>{m.label}</span>
                    <span className={styles.optDesc}>{disabled ? (m.id === 'editing' && ok.includes('suggesting') ? 'You can only suggest changes' : 'You have view-only access') : m.desc}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Popover>
  );
};

export default ModeSelect;
