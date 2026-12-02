import { EditorContent } from '@tiptap/react';
import styles from './RichTextEditor.module.css';

const RichTextEditor = ({ editor, zoom = 100 }) => (
  <article className={styles.page} style={{ zoom: zoom / 100 }} onClick={() => editor?.isEditable && !editor.isFocused && editor.commands.focus()}>
    <EditorContent editor={editor} className={styles.content} />
  </article>
);

export default RichTextEditor;
