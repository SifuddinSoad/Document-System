import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../Avatar';
import Icon from '../Icon';
import { ROUTES } from '../../constants/routes';
import styles from './AppHeader.module.css';

const AppHeader = ({ search, onSearchChange }) => {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (e) => !menuRef.current?.contains(e.target) && setMenuOpen(false);
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  return (
    <header className={styles.header}>
      <Link to={ROUTES.HOME} className={styles.brand}>
        <span className={styles.logo}><Icon name="doc" size={28} /></span>
        <span className={styles.brandName}>Docs</span>
      </Link>

      <label className={styles.search}>
        <Icon name="search" size={18} strokeWidth={2} />
        <span className="visually-hidden">Search documents</span>
        <input type="search" placeholder="Search documents" value={search} onChange={(e) => onSearchChange(e.target.value)} />
      </label>

      <div className={styles.account} ref={menuRef}>
        <span className={styles.userName}>{user?.name}</span>
        <button type="button" className={styles.avatarButton} onClick={() => setMenuOpen((o) => !o)} aria-haspopup="menu" aria-expanded={menuOpen} aria-label="Account menu">
          <Avatar name={user?.name} size={36} />
        </button>
        {menuOpen && (
          <div className={styles.menu} role="menu">
            <div className={styles.menuUser}>
              <span className={styles.menuName}>{user?.name}</span>
              <span className={styles.menuEmail}>{user?.email}</span>
            </div>
            <button type="button" role="menuitem" className={styles.menuItem} onClick={logout}>
              <Icon name="logout" size={18} /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default AppHeader;
