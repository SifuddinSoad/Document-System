import Popover from '../Popover';
import Icon from '../Icon';
import styles from './ToolbarSelect.module.css';

// Toolbar dropdown (Google-Docs style): shows the current value, lists options.
// options: [{ value, label, style? }]
const ToolbarSelect = ({ label, value, display, options, onChange, disabled, width = 120 }) => (
  <Popover
    trigger={({ open, toggle }) => (
      <button
        type="button"
        className={styles.trigger}
        style={{ width }}
        disabled={disabled}
        aria-label={label}
        title={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={toggle}
      >
        <span className={styles.value}>{display ?? options.find((o) => o.value === value)?.label ?? value}</span>
        <Icon name="chevronDown" size={14} strokeWidth={2.2} />
      </button>
    )}
  >
    {({ close }) => (
      <ul className={styles.list} role="listbox" aria-label={label}>
        {options.map((o) => (
          <li key={o.value}>
            <button
              type="button"
              role="option"
              aria-selected={o.value === value}
              className={`${styles.option} ${o.value === value ? styles.selected : ''}`}
              style={o.style}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onChange(o.value); close(); }}
            >
              <span className={styles.tick}>{o.value === value && <Icon name="check" size={16} strokeWidth={2} />}</span>
              {o.label}
            </button>
          </li>
        ))}
      </ul>
    )}
  </Popover>
);

export default ToolbarSelect;
