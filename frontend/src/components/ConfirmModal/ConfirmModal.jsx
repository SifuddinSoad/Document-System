import { useState } from 'react';
import Modal from '../Modal';
import Button from '../Button';
import styles from './ConfirmModal.module.css';

const ConfirmModal = ({ open, title, message, confirmLabel = 'Confirm', danger = false, onClose, onConfirm }) => {
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title={title} onClose={onClose} width={440}>
      <p className={styles.message}>{message}</p>
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} loading={busy} onClick={confirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
};

export default ConfirmModal;
