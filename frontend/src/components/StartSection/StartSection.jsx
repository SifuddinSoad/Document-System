import Icon from '../Icon';
import Spinner from '../Spinner';
import styles from './StartSection.module.css';

const StartSection = ({ onCreate, onUpload, creating }) => (
  <section className={styles.section}>
    <div className={styles.inner}>
      <h2 className={styles.heading}>Start a new document</h2>
      <div className={styles.cards}>
        <button type="button" className={styles.card} onClick={onCreate} disabled={creating}>
          <span className={styles.thumb}>{creating ? <Spinner size={28} /> : <Icon name="plus" size={40} strokeWidth={1.6} />}</span>
          <span className={styles.label}>Blank document</span>
        </button>
        <button type="button" className={styles.card} onClick={onUpload}>
          <span className={`${styles.thumb} ${styles.dashed}`}>
            <Icon name="upload" size={36} strokeWidth={1.6} />
            <span className={styles.uploadHint}>Import or attach</span>
            <span className={styles.types}>
              {['Word', 'Text', 'Markdown', 'HTML'].map((t) => <span key={t} className={styles.chip}>{t}</span>)}
            </span>
          </span>
          <span className={styles.label}>Upload a file</span>
        </button>
      </div>
    </div>
  </section>
);

export default StartSection;
