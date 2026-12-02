import { useEffect, useState } from 'react';
import Modal from '../Modal';
import Input from '../Input';
import Button from '../Button';
import styles from './LinkModal.module.css';

const normalizeUrl = (url) => (/^(https?:|mailto:)/i.test(url) ? url : `https://${url}`);

const LinkModal = ({ open, editor, onClose }) => {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const hasSelection = editor && !editor.state.selection.empty;

  useEffect(() => {
    if (!open || !editor) return;
    const { from, to } = editor.state.selection;
    setText(editor.state.doc.textBetween(from, to, ' '));
    setUrl(editor.getAttributes('link').href || '');
    setError('');
  }, [open, editor]);

  const submit = (e) => {
    e.preventDefault();
    if (!url.trim()) return setError('Enter a link');
    const href = normalizeUrl(url.trim());
    const chain = editor.chain().focus();
    if (hasSelection) chain.extendMarkRange('link').setLink({ href }).run();
    else chain.insertContent({ type: 'text', text: text.trim() || href, marks: [{ type: 'link', attrs: { href } }] }).run();
    onClose();
  };

  const remove = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    onClose();
  };

  return (
    <Modal open={open} title="Insert link" onClose={onClose} width={440}>
      <form className={styles.form} onSubmit={submit}>
        {!hasSelection && <Input label="Text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Text to display" />}
        <Input label="Link" value={url} onChange={(e) => { setUrl(e.target.value); setError(''); }} placeholder="https://example.com" error={error} autoFocus />
        <div className={styles.actions}>
          {editor?.isActive('link') && <Button type="button" variant="ghost" onClick={remove}>Remove link</Button>}
          <span className={styles.spacer} />
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit">Apply</Button>
        </div>
      </form>
    </Modal>
  );
};

export default LinkModal;
