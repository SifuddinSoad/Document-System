import styles from './ColorPicker.module.css';

const COLORS = [
  '#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#ffffff',
  '#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff',
  '#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#cfe2f3',
  '#a61c00', '#cc0000', '#e69138', '#f1c232', '#6aa84f', '#45818e', '#3c78d8', '#3d85c6',
  '#5b0f00', '#660000', '#783f04', '#7f6000', '#274e13', '#0c343d', '#1c4587', '#073763',
];

const ColorPicker = ({ value, onSelect, onReset, resetLabel = 'Reset' }) => (
  <div className={styles.picker}>
    <button type="button" className={styles.reset} onMouseDown={(e) => e.preventDefault()} onClick={onReset}>{resetLabel}</button>
    <div className={styles.grid}>
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          className={`${styles.swatch} ${value?.toLowerCase() === c ? styles.selected : ''}`}
          style={{ background: c }}
          aria-label={c}
          title={c}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onSelect(c)}
        />
      ))}
    </div>
  </div>
);

export default ColorPicker;
