import { useEffect, useMemo, useState } from 'react';
import Modal from '../Modal';
import Button from '../Button';
import Dropzone from '../Dropzone';
import { useToast } from '../../context/ToastContext';
import { documentService } from '../../services/document.service';
import { attachmentService } from '../../services/attachment.service';
import { ATTACH_ACCEPT, ATTACH_TYPES, IMPORT_ACCEPT, IMPORT_TYPES, MAX_UPLOAD_MB } from '../../constants/config';
import styles from './UploadModal.module.css';

// context "home":   new document from file | attach to one of my editable documents
// context "editor": import into this document (at cursor) | attach to this document
const MODES = {
  home: [
    { id: 'new', title: 'Create a new document', desc: 'Text, headings and lists are converted into an editable document.', accept: IMPORT_ACCEPT, types: IMPORT_TYPES, cta: 'Create document' },
    { id: 'attach', title: 'Attach to an existing document', desc: 'Keep the original file as a downloadable attachment.', accept: ATTACH_ACCEPT, types: ATTACH_TYPES, cta: 'Attach file' },
  ],
  editor: [
    { id: 'import', title: 'Import into this document', desc: 'Insert the file’s content where your cursor is.', accept: IMPORT_ACCEPT, types: IMPORT_TYPES, cta: 'Import content' },
    { id: 'attach', title: 'Attach to this document', desc: 'Keep the original file as a downloadable attachment.', accept: ATTACH_ACCEPT, types: ATTACH_TYPES, cta: 'Attach file' },
  ],
};

const extensionOk = (file, accept) => accept.split(',').includes(`.${file.name.split('.').pop().toLowerCase()}`);

const UploadModal = ({ open, context = 'home', initialMode, documentId, onClose, onImported, onAttached, onInsertHtml }) => {
  const toast = useToast();
  const modes = MODES[context];
  const [modeId, setModeId] = useState(modes[0].id);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [targets, setTargets] = useState([]);
  const [targetId, setTargetId] = useState('');

  const mode = useMemo(() => modes.find((m) => m.id === modeId), [modes, modeId]);
  const needsTarget = context === 'home' && modeId === 'attach';

  useEffect(() => {
    if (!open) return;
    setModeId(initialMode && modes.some((m) => m.id === initialMode) ? initialMode : modes[0].id);
    setFile(null);
    setError('');
    setBusy(false);
  }, [open, modes, initialMode]);

  useEffect(() => {
    if (!open || !needsTarget) return;
    documentService
      .list({ filter: 'all' })
      .then((docs) => {
        const editable = docs.filter((d) => d.role !== 'viewer');
        setTargets(editable);
        setTargetId((cur) => cur || editable[0]?.id || '');
      })
      .catch((err) => setError(err.message));
  }, [open, needsTarget]);

  const pick = (f) => {
    setError('');
    if (!extensionOk(f, mode.accept)) return setError('This file type is not supported here — see the list of supported files below.');
    if (f.size > MAX_UPLOAD_MB * 1024 * 1024) return setError(`File is larger than ${MAX_UPLOAD_MB} MB`);
    setFile(f);
  };

  const changeMode = (id) => {
    setModeId(id);
    const next = modes.find((m) => m.id === id);
    if (file && !extensionOk(file, next.accept)) {
      setFile(null);
      setError('The selected file cannot be used for this option. Choose another file.');
    }
  };

  const submit = async () => {
    if (!file) return setError('Choose a file first');
    if (needsTarget && !targetId) return setError('Choose a document to attach the file to');
    setBusy(true);
    setError('');
    try {
      if (modeId === 'new') {
        const doc = await documentService.importAsNew(file);
        toast.success('Document created from file');
        onImported?.(doc);
      } else if (modeId === 'import') {
        const { html } = await documentService.importInto(documentId, file, 'preview');
        onInsertHtml?.(html);
      } else {
        const attachment = await attachmentService.add(needsTarget ? targetId : documentId, file);
        toast.success('File attached');
        onAttached?.(attachment);
      }
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Upload a file"
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={submit} loading={busy} disabled={!file}>{mode.cta}</Button>
        </>
      }
    >
      <Dropzone
        accept={mode.accept}
        hint={`Up to ${MAX_UPLOAD_MB} MB · supported files are listed below`}
        file={file}
        onFile={pick}
        onClear={() => setFile(null)}
        disabled={busy}
      />
      <dl className={styles.types} aria-label="Supported files">
        {mode.types.map((g) => (
          <div key={g.label} className={styles.typeRow}>
            <dt>{g.label}</dt>
            <dd>{g.exts.join(' ')}</dd>
          </div>
        ))}
      </dl>
      {error &&<p className={styles.error} role="alert">{error}</p>}

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>What should happen with this file?</legend>
        {modes.map((m) => (
          <label key={m.id} className={`${styles.option} ${modeId === m.id ? styles.selected : ''}`}>
            <input type="radio" name="upload-mode" checked={modeId === m.id} onChange={() => changeMode(m.id)} disabled={busy} className={styles.radio} />
            <span className={styles.optionText}>
              <span className={styles.optionTitle}>{m.title}</span>
              <span className={styles.optionDesc}>{m.desc}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {needsTarget && (
        <label className={styles.targetField}>
          <span className={styles.legend}>Document</span>
          <select className={styles.select} value={targetId} onChange={(e) => setTargetId(e.target.value)} disabled={busy || !targets.length}>
            {targets.length === 0 && <option value="">No documents you can edit</option>}
            {targets.map((d) => <option key={d.id} value={d.id}>{d.title}{d.isOwner ? '' : ` (shared by ${d.owner?.name})`}</option>)}
          </select>
        </label>
      )}
    </Modal>
  );
};

export default UploadModal;
