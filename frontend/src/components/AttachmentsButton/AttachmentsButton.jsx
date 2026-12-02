import Popover from '../Popover';
import Icon from '../Icon';
import AttachmentsPanel from '../AttachmentsPanel';
import styles from './AttachmentsButton.module.css';

// Header button: paperclip + count; opens the attachments list in a dropdown.
const AttachmentsButton = ({ count, ...panelProps }) => (
  <Popover
    align="right"
    className={styles.panel}
    trigger={({ open, toggle }) => (
      <button type="button" className={`${styles.trigger} ${open ? styles.open : ''}`} onClick={toggle} aria-haspopup="dialog" aria-expanded={open} aria-label={`Attachments (${count})`} title="Attachments">
        <Icon name="paperclip" size={20} />
        {count > 0 && <span className={styles.count}>{count}</span>}
      </button>
    )}
  >
    {({ close }) => (
      <AttachmentsPanel
        {...panelProps}
        flat
        onAdd={() => { close(); panelProps.onAdd(); }}
        onInsert={panelProps.onInsert && ((a) => { close(); panelProps.onInsert(a); })}
      />
    )}
  </Popover>
);

export default AttachmentsButton;
