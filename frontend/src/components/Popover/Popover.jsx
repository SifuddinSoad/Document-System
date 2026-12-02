import { useEffect, useRef, useState } from 'react';
import styles from './Popover.module.css';

// Generic anchored popover. `trigger` is a render fn receiving { open, toggle, ref props }.
const Popover = ({ trigger, children, align = 'left', className = '' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className={styles.wrap} ref={ref}>
      {trigger({ open, toggle: () => setOpen((o) => !o), close })}
      {open && (
        <div className={`${styles.panel} ${styles[align]} ${className}`}>
          {typeof children === 'function' ? children({ close }) : children}
        </div>
      )}
    </div>
  );
};

export default Popover;
