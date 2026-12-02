import { useState } from 'react';
import Icon from '../Icon';
import styles from './Menu.module.css';

// items: [{ label, icon, shortcut, onSelect, disabled, checked, children, divider, hidden }]
const Menu = ({ items, onClose }) => {
  const [openSub, setOpenSub] = useState(null);
  return (
    <ul className={styles.menu} role="menu">
      {items.filter((it) => !it.hidden).map((item, i) => {
        if (item.divider) return <li key={`d${i}`} className={styles.divider} role="separator" />;
        const hasChildren = Boolean(item.children);
        return (
          <li
            key={item.label}
            className={styles.itemWrap}
            onMouseEnter={() => setOpenSub(hasChildren ? item.label : null)}
          >
            <button
              type="button"
              role="menuitem"
              className={styles.item}
              disabled={item.disabled}
              aria-haspopup={hasChildren ? 'menu' : undefined}
              aria-expanded={hasChildren ? openSub === item.label : undefined}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (hasChildren) return setOpenSub(openSub === item.label ? null : item.label);
                item.onSelect?.();
                onClose?.();
              }}
            >
              <span className={styles.check}>{item.checked ? <Icon name="check" size={16} strokeWidth={2} /> : item.icon ? <Icon name={item.icon} size={18} /> : null}</span>
              <span className={styles.label}>{item.label}</span>
              {item.shortcut && <span className={styles.shortcut}>{item.shortcut}</span>}
              {hasChildren && <Icon name="chevronRight" size={16} />}
            </button>
            {hasChildren && openSub === item.label && (
              <div className={styles.submenu}>
                <Menu items={item.children} onClose={onClose} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default Menu;
