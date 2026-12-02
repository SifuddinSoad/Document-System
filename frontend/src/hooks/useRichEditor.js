import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import FontFamily from '@tiptap/extension-font-family';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import Image from '../utils/tiptap/ResizableImage';
import Pagination from '../utils/tiptap/Pagination';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import FontSize from '../utils/tiptap/FontSize';
import LineHeight from '../utils/tiptap/LineHeight';
import Indent from '../utils/tiptap/Indent';
import SearchReplace from '../utils/tiptap/SearchReplace';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import { ySyncPluginKey } from 'y-prosemirror';
import Comment from '../utils/tiptap/Comment';
import Suggestion, { SuggestionInsert, SuggestionDelete, SuggestionFormat } from '../utils/tiptap/Suggestion';

// Realtime editor for one tab: content lives in ydoc's XmlFragment `field`, synced by `provider`.
// onChange(html, { local }) — local is false for changes that came from other people.
const useRichEditor = ({ onChange, ydoc, provider, field, me }) =>
  useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, codeBlock: false, code: false, ...(ydoc && { history: false }) }), // with Yjs, Collaboration owns undo
      Underline,
      TextStyle,
      FontSize,
      FontFamily,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      LineHeight,
      Indent,
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' } }),
      Image.configure({ inline: false, allowBase64: true }),
      Pagination,
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: 'Start typing…' }),
      SearchReplace,
      SuggestionInsert,
      SuggestionDelete,
      SuggestionFormat,
      Suggestion,
      Comment,
      ...(ydoc ? [Collaboration.configure({ document: ydoc, field })] : []),
      ...(provider && me ? [CollaborationCursor.configure({ provider, user: { name: me.name, color: me.color, id: me.id } })] : []),
    ],
    content: '',
    editable: false,
    editorProps: { attributes: { spellcheck: 'true' } },
    onUpdate: ({ editor, transaction }) =>
      onChange?.(editor.getHTML(), { local: !transaction.getMeta(ySyncPluginKey)?.isChangeOrigin }),
  }, [ydoc, provider, field, me?.id]);

export default useRichEditor;
