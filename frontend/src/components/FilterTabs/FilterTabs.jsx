import styles from './FilterTabs.module.css';

const TABS = [
  { id: 'all', label: 'All documents' },
  { id: 'owned', label: 'Owned by me' },
  { id: 'shared', label: 'Shared with me' },
];

const FilterTabs = ({ value, onChange }) => (
  <div role="tablist" aria-label="Filter documents" className={styles.tabs}>
    {TABS.map((t) => (
      <button
        key={t.id}
        type="button"
        role="tab"
        aria-selected={value === t.id}
        className={`${styles.tab} ${value === t.id ? styles.active : ''}`}
        onClick={() => onChange(t.id)}
      >
        {t.label}
      </button>
    ))}
  </div>
);

export default FilterTabs;
