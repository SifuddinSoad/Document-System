import { useEffect, useState } from 'react';
import Modal from '../Modal';
import Button from '../Button';
import Dropzone from '../Dropzone';
import { imageService } from '../../services/collab.service';
import styles from './ImageModal.module.css';

const MAX_IMAGE_MB = 10;

const ImageModal = ({ open, editor, docId, onClose }) => {
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) { setFile(null); setError(''); } }, [open]);

  const pick = (f) => {
    if (!f.type.startsWith('image/')) return setError('Choose an image file');
    if (f.size > MAX_IMAGE_MB * 1024 * 1024) return setError(`Image must be under ${MAX_IMAGE_MB} MB`);
    setError('');
    setFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!file) return setError('Choose an image to upload');
    let src;
    setBusy(true);
    try {
      ({ url: src } = await imageService.upload(docId, file));
    } catch (err) {
      return setError(err.message || 'Upload failed');
    } finally {
      setBusy(false);
    }
    editor.chain().focus().setImage({ src, alt: file.name }).run();
    onClose();
  };

  return (
    <Modal open={open} title="Insert image" onClose={onClose} width={480}>
      <form className={styles.form} onSubmit={submit}>
        <Dropzone accept="image/*" hint={`PNG, JPG, GIF or WebP · up to ${MAX_IMAGE_MB} MB`} file={file} onFile={pick} onClear={() => setFile(null)} />
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Uploading…' : 'Insert'}</Button>
        </div>
      </form>
    </Modal>
  );
};

export default ImageModal;
