import { initials } from '../../utils/format';
import styles from './PresenceAvatars.module.css';

// People in this document right now (from Yjs awareness), colored like their cursors.
const PresenceAvatars = ({ me, peers = [], tabs = [], onJump }) => {
  // One avatar per person even if they have the doc open twice.
  const people = [...new Map(peers.map((p) => [p.id, p])).values()];
  const tabName = (id) => tabs.find((t) => t.id === id)?.title;
  return (
    <div className={styles.wrap} aria-label={`${people.length + 1} ${people.length ? 'people' : 'person'} here`}>
      {people.slice(0, 5).map((p) => {
        const where = tabName(p.tabId);
        const label = `${p.name}${where ? ` — in ${where}` : ''}`;
        return (
          <button key={p.id} type="button" className={styles.avatar} style={{ background: p.color, borderColor: p.color }} title={label} aria-label={label} onClick={() => onJump?.(p)}>
            {initials(p.name)}
          </button>
        );
      })}
      {people.length > 5 && <span className={styles.more}>+{people.length - 5}</span>}
      {me && people.length > 0 && <span className={styles.live}><span className={styles.pulse} />{people.length + 1} editing</span>}
    </div>
  );
};

export default PresenceAvatars;
