import { useEffect, useState } from 'react';
import Modal from '../Modal';
import Input from '../Input';
import Button from '../Button';
import Dropzone from '../Dropzone';
import { imageService } from '../../services/collab.service';
import styles from './ImageModal.module.css';

const MAX_IMAGE_MB = 10;

const ImageModal = ({ open, editor, docId, onClose }) => {
  const [url, setUrl] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) { setUrl(''); setFile(null); setError(''); } }, [open]);

  const pick = (f) => {
    if (!f.type.startsWith('image/')) return setError('Choose an image file');
    if (f.size > MAX_IMAGE_MB * 1024 * 1024) return setError(`Image must be under ${MAX_IMAGE_MB} MB`);
    setError('');
    setFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    let src = url.trim();
    if (file) {
      setBusy(true);
      try {
        ({ url: src } = await imageService.upload(docId, file));
      } catch (err) {
        return setError(err.message || 'Upload failed');
      } finally {
        setBusy(false);
      }
    }
    if (!src) return setError('Upload an image or paste an image link');
    if (!file && !/^https?:\/\//i.test(src)) return setError('Image link must start with http:// or https://');
    editor.chain().focus().setImage({ src, alt: file?.name || '' }).run();
    onClose();
  };

  return (
    <Modal open={open} title="Insert image" onClose={onClose} width={480}>
      <form className={styles.form} onSubmit={submit}>
        <Dropzone accept="image/*" hint={`PNG, JPG, GIF or WebP · up to ${MAX_IMAGE_MB} MB · or paste a link below`} file={file} onFile={pick} onClear={() => setFile(null)} />
        <div className={styles.or}><span>or</span></div>
        <Input label="Image link" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…/picture.png" disabled={Boolean(file)} />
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
