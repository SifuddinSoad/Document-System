import { useEffect, useState } from 'react';
import Modal from '../Modal';
import Input from '../Input';
import Button from '../Button';
import styles from './RenameModal.module.css';

const RenameModal = ({ open, initialTitle = '', onClose, onSubmit, heading = 'Rename document', label = 'Title', submitLabel = 'Rename' }) => {
  const [title, setTitle] = useState(initialTitle);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) { setTitle(initialTitle); setError(''); setSaving(false); }
  }, [open, initialTitle]);

  const submit = async (e) => {
    e.preventDefault();
    const value = title.trim();
    if (!value) return setError('Title cannot be empty');
    setSaving(true);
    try {
      await onSubmit(value);
      onClose();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title={heading} onClose={onClose} width={440}>
      <form onSubmit={submit} className={styles.form}>
        <Input label={label} value={title} onChange={(e) => setTitle(e.target.value)} error={error} maxLength={200} autoFocus />
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>{submitLabel}</Button>
        </div>
      </form>
    </Modal>
  );
};

export default RenameModal;
