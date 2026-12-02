import { useEffect, useRef, useState } from 'react';
import Menu from '../Menu';
import styles from './MenuBar.module.css';

// Google-Docs style menu bar: File, Edit, View, Insert, Format, Tools.
// menus: [{ label, items: MenuItem[] }]
const MenuBar = ({ menus }) => {
  const [open, setOpen] = useState(null);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(null);
    const onKey = (e) => e.key === 'Escape' && setOpen(null);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <nav className={styles.bar} aria-label="Document menu" ref={ref}>
      {menus.map((m) => (
        <div key={m.label} className={styles.menuWrap}>
          <button
            type="button"
            className={`${styles.trigger} ${open === m.label ? styles.open : ''}`}
            aria-haspopup="menu"
            aria-expanded={open === m.label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpen(open === m.label ? null : m.label)}
            onMouseEnter={() => open && setOpen(m.label)}
          >
            {m.label}
          </button>
          {open === m.label && (
            <div className={styles.dropdown}>
              <Menu items={m.items} onClose={() => setOpen(null)} />
            </div>
          )}
        </div>
      ))}
    </nav>
  );
};

export default MenuBar;
