import { useRef, useState } from 'react';
import Icon from '../Icon';
import { formatSize } from '../../utils/format';
import styles from './Dropzone.module.css';

const Dropzone = ({ accept, hint, file, onFile, onClear, disabled }) => {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (!disabled && e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]);
  };

  if (file) {
    return (
      <div className={styles.selected}>
        <span className={styles.fileIcon}><Icon name="file" size={22} /></span>
        <span className={styles.fileInfo}>
          <span className={styles.fileName}>{file.name}</span>
          <span className={styles.fileSize}>{formatSize(file.size)}</span>
        </span>
        <button type="button" className={styles.clear} onClick={onClear} disabled={disabled} aria-label="Remove selected file">
          <Icon name="close" size={18} />
        </button>
      </div>
    );
  }

  return (
    <label
      className={`${styles.zone} ${dragging ? styles.dragging : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <Icon name="upload" size={36} strokeWidth={1.6} />
      <span className={styles.title}>Drag a file here or <span className={styles.browse}>browse</span></span>
      <span className={styles.hint}>{hint}</span>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="visually-hidden"
        disabled={disabled}
        onChange={(e) => {
          if (e.target.files[0]) onFile(e.target.files[0]);
          e.target.value = '';
        }}
      />
    </label>
  );
};

export default Dropzone;
