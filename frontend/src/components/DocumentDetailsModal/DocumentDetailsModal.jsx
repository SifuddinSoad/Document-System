import Modal from '../Modal';
import Button from '../Button';
import { ROLE_LABELS } from '../../constants/config';
import { formatDate } from '../../utils/format';
import styles from './DocumentDetailsModal.module.css';

const DocumentDetailsModal = ({ open, onClose, document: doc, members, stats }) => {
  if (!doc) return null;
  const rows = [
    ['Owner', doc.isOwner ? 'You' : doc.owner?.name],
    ['Your access', ROLE_LABELS[doc.role]],
    ['Shared with', `${Math.max(members.length - 1, 0)} ${members.length - 1 === 1 ? 'person' : 'people'}`],
    ['Created', formatDate(doc.createdAt)],
    ['Last saved', formatDate(doc.updatedAt)],
    ['Words', stats.words],
    ['Characters', stats.characters],
    ['Characters (no spaces)', stats.charactersNoSpaces],
  ];
  return (
    <Modal open={open} title="Document details" onClose={onClose} width={420}>
      <dl className={styles.list}>
        {rows.map(([k, v]) => (
          <div key={k} className={styles.row}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <div className={styles.actions}><Button onClick={onClose}>OK</Button></div>
    </Modal>
  );
};

export default DocumentDetailsModal;
