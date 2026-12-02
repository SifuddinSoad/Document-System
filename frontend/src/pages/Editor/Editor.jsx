import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import EditorHeader from '../../components/EditorHeader';
import EditorToolbar from '../../components/EditorToolbar';
import SuggestionPopover from '../../components/SuggestionPopover';
import LinkBubble from '../../components/LinkBubble';
import RichTextEditor from '../../components/RichTextEditor';
import TabsPanel from '../../components/TabsPanel';
import PresenceAvatars from '../../components/PresenceAvatars';
import CommentsPanel from '../../components/CommentsPanel';
import VersionHistoryPanel from '../../components/VersionHistoryPanel';
import UploadModal from '../../components/UploadModal';
import ShareModal from '../../components/ShareModal';
import ConfirmModal from '../../components/ConfirmModal';
import RenameModal from '../../components/RenameModal';
import LinkModal from '../../components/LinkModal';
import ImageModal from '../../components/ImageModal';
import FindReplace from '../../components/FindReplace';
import DocumentDetailsModal from '../../components/DocumentDetailsModal';
import Icon from '../../components/Icon';
import Spinner from '../../components/Spinner';
import NotFound from '../NotFound';
import useDocument from '../../hooks/useDocument';
import useAutosave from '../../hooks/useAutosave';
import useRichEditor from '../../hooks/useRichEditor';
import useCollab from '../../hooks/useCollab';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { documentService } from '../../services/document.service';
import { shareService } from '../../services/share.service';
import { attachmentService } from '../../services/attachment.service';
import { tabService, commentService, versionService, imageService, setDocKey } from '../../services/collab.service';
import { documentPath, ROUTES } from '../../constants/routes';
import { IMPORT_ACCEPT, atLeast } from '../../constants/config';
import { downloadBlob, exportDocument, exportPdf } from '../../utils/export';
import { countWords } from '../../utils/format';
import { commentAt, findComment } from '../../utils/tiptap/Comment';
import styles from './Editor.module.css';

const textStats = (editor) => {
  const text = editor?.getText() || '';
  return { words: countWords(text), characters: text.length, charactersNoSpaces: text.replace(/\s/g, '').length };
};

const escapeHtml = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

const Editor = () => {
  const { id } = useParams();
  const [params] = useSearchParams();
  const linkKey = params.get('key');
  setDocKey(linkKey); // before the first fetch: "anyone with the link" access
  useEffect(() => { setDocKey(linkKey); return () => setDocKey(null); }, [linkKey]); // re-set after StrictMode remount

  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const { document: doc, setDocument, loading, error } = useDocument(id);

  const role = doc?.role;
  const canEdit = atLeast(role, 'editor'); // edit directly, manage tabs, accept suggestions, history
  const canWrite = atLeast(role, 'suggester'); // can type (suggesters only as suggestions)
  const canComment = atLeast(role, 'commenter');
  const allowedModes = canEdit ? ['editing', 'suggesting', 'viewing'] : canWrite ? ['suggesting', 'viewing'] : ['viewing'];
  const restricted = Boolean(doc?.restrictCopy) && !canWrite; // no download / print / copy

  const [mode, setMode] = useState('editing');
  const [zoom, setZoom] = useState(100);
  const [spellcheck, setSpellcheck] = useState(true);
  const [members, setMembers] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(true);
  const [upload, setUpload] = useState(null); // null | 'import' | 'attach'
  const [modal, setModal] = useState(null); // 'share' | 'link' | 'image' | 'details' | 'rename' | 'delete' | 'nameVersion'
  const [findOpen, setFindOpen] = useState(false);
  const [deletingAttachment, setDeletingAttachment] = useState(null);
  const [deletingTab, setDeletingTab] = useState(null);
  const newDocInput = useRef(null);

  const [tabs, setTabs] = useState([]);
  const [activeTabId, setActiveTabId] = useState(null);
  const [outline, setOutline] = useState([]);
  const [side, setSide] = useState(null); // null | 'comments' | 'history'
  const [comments, setComments] = useState([]);
  const [activeComment, setActiveComment] = useState(null);
  const [draft, setDraft] = useState(null); // new comment: { from, to, quote }
  const [versions, setVersions] = useState([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [preview, setPreview] = useState(null); // selected version { id, tabs }

  /* ---------- data loading ---------- */
  const loadTabs = useCallback(async () => {
    try {
      const list = await tabService.list(id);
      setTabs(list);
      setActiveTabId((cur) => (cur && list.some((t) => t.id === cur) ? cur : list[0]?.id || null));
    } catch (err) {
      toast.error(err.message);
    }
  }, [id, toast]);

  const loadComments = useCallback(() => commentService.list(id).then(setComments).catch(() => {}), [id]);
  const loadMembers = useCallback(() => shareService.list(id).then(setMembers).catch(() => {}), [id]);
  const loadVersions = useCallback(async () => {
    setVersionsLoading(true);
    try { setVersions(await versionService.list(id)); } catch (err) { toast.error(err.message); } finally { setVersionsLoading(false); }
  }, [id, toast]);

  // Access changed (role, link, owner): refetch quietly; lost access → back home.
  const refreshAccess = useCallback(async () => {
    try {
      setDocument(await documentService.get(id));
      loadMembers();
    } catch (err) {
      if (err.status === 404) {
        toast.error('You no longer have access to this document');
        navigate(ROUTES.HOME);
      }
    }
  }, [id, setDocument, loadMembers, navigate, toast]);

  const sideRef = useRef(side);
  sideRef.current = side;
  const onCollabMessage = useCallback((msg) => {
    if (msg.type === 'tabs') loadTabs();
    else if (msg.type === 'comments') loadComments();
    else if (msg.type === 'versions' && sideRef.current === 'history') loadVersions();
    else if (msg.type === 'access') refreshAccess();
  }, [loadTabs, loadComments, loadVersions, refreshAccess]);

  const collab = useCollab(doc?.id, { user, linkKey, role, enabled: Boolean(doc), onMessage: onCollabMessage });
  const { ydoc, provider, synced, peers, me } = collab;

  useEffect(() => {
    if (!doc?.id) return;
    loadTabs();
    loadComments();
    loadMembers();
    setAttachmentsLoading(true);
    attachmentService
      .list(id)
      .then(setAttachments)
      .catch((err) => toast.error(err.message))
      .finally(() => setAttachmentsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc?.id]);

  /* ---------- saving: title → document, rendered HTML → active tab ---------- */
  const save = useCallback(
    async (patch) => {
      const jobs = [];
      if (patch.title !== undefined) {
        jobs.push(documentService.update(id, { title: patch.title }).then((u) => setDocument((d) => ({ ...d, title: u.title, updatedAt: u.updatedAt }))));
      }
      if (patch.content !== undefined && patch.tabId) jobs.push(tabService.update(id, patch.tabId, { content: patch.content }));
      await Promise.all(jobs);
    },
    [id, setDocument]
  );
  const { status, queue, flush } = useAutosave(save, { enabled: canWrite });

  const activeTab = tabs.find((t) => t.id === activeTabId);
  const field = activeTabId ? `tab-${activeTabId}` : null;
  const editor = useRichEditor({
    ydoc: field ? ydoc : null,
    provider: field ? provider : null,
    field,
    me,
    // Only the person who made a change saves the HTML snapshot (Yjs itself is stored by the server).
    onChange: (html, { local }) => { if (local && field) queue({ tabId: activeTabId, content: html }); },
  });

  // Tell others which tab I'm on.
  useEffect(() => {
    if (provider && activeTabId) provider.setAwarenessField('tabId', activeTabId);
  }, [provider, activeTabId]);

  // A tab that has never been opened in realtime yet: load its saved HTML into the shared doc once.
  useEffect(() => {
    if (!editor || editor.isDestroyed || !synced || !ydoc || !activeTab || !canWrite) return;
    // useEditor recreates the editor asynchronously: only seed once it is bound to this tab's Yjs field.
    const collabExt = editor.extensionManager.extensions.find((e) => e.name === 'collaboration');
    if (collabExt?.options.document !== ydoc || collabExt?.options.field !== `tab-${activeTab.id}`) return;
    const fragment = ydoc.getXmlFragment(`tab-${activeTab.id}`);
    const seeded = ydoc.getMap('seeded');
    if (fragment.length > 0 || seeded.get(activeTab.id)) return;
    seeded.set(activeTab.id, true);
    if (!activeTab.html) return;
    const wasSuggesting = editor.storage.suggestion.enabled;
    editor.storage.suggestion.enabled = false;
    editor.commands.setContent(activeTab.html, false);
    editor.storage.suggestion.enabled = wasSuggesting;
  }, [editor, synced, ydoc, activeTab, canWrite]);

  // Read-only users cannot seed: while a tab has never been opened in realtime, show its saved HTML.
  const [unseeded, setUnseeded] = useState(false);
  useEffect(() => {
    if (!synced || !ydoc || !activeTab || canWrite) { setUnseeded(false); return undefined; }
    const fragment = ydoc.getXmlFragment(`tab-${activeTab.id}`);
    const check = () => setUnseeded(fragment.length === 0 && Boolean(activeTab.html));
    check();
    fragment.observe(check);
    return () => fragment.unobserve(check);
  }, [synced, ydoc, activeTab, canWrite]);

  // Default mode for the role.
  useEffect(() => {
    if (!doc) return;
    setMode(canEdit ? 'editing' : canWrite ? 'suggesting' : 'viewing');
  }, [doc?.id, canEdit, canWrite]); // eslint-disable-line react-hooks/exhaustive-deps

  // Apply mode: viewing = read-only, suggesting = track changes as suggestions.
  useEffect(() => {
    if (!editor) return;
    const m = allowedModes.includes(mode) ? mode : allowedModes[0];
    editor.setEditable(canWrite && m !== 'viewing' && !preview, false);
    editor.commands.setSuggesting(m === 'suggesting');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, mode, canWrite, canEdit, preview]);

  useEffect(() => {
    if (!editor) return;
    editor.view.dom.setAttribute('spellcheck', String(spellcheck));
  }, [editor, spellcheck]);

  // Outline of the active tab + the comment under the cursor.
  useEffect(() => {
    if (!editor) return undefined;
    const update = () => {
      const heads = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'heading' && node.textContent.trim()) heads.push({ pos, level: node.attrs.level, text: node.textContent.trim() });
        return node.isBlock && node.type.name !== 'heading';
      });
      setOutline(heads);
    };
    const onSelection = () => {
      const cid = commentAt(editor.state);
      setActiveComment(cid);
      if (cid) setSide((s) => (s === 'history' ? s : 'comments'));
    };
    update();
    editor.on('update', update);
    editor.on('selectionUpdate', onSelection);
    return () => { editor.off('update', update); editor.off('selectionUpdate', onSelection); };
  }, [editor]);

  useEffect(() => {
    if (doc?.title) window.document.title = `${doc.title} – Docs`;
    return () => { window.document.title = 'Docs'; };
  }, [doc?.title]);

  /* ---------- tabs ---------- */
  const selectTab = async (tabId) => {
    if (tabId === activeTabId) return;
    await flush();
    setDraft(null);
    setActiveTabId(tabId);
  };

  const addTab = async () => {
    try {
      await flush();
      const tab = await tabService.create(id);
      setTabs((list) => [...list, tab]);
      setActiveTabId(tab.id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const renameTab = async (tab, title) => {
    setTabs((list) => list.map((t) => (t.id === tab.id ? { ...t, title } : t)));
    try { await tabService.update(id, tab.id, { title }); } catch (err) { toast.error(err.message); loadTabs(); }
  };

  const moveTab = async (tab, dir) => {
    const ids = tabs.map((t) => t.id);
    const i = ids.indexOf(tab.id);
    [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
    setTabs(ids.map((x) => tabs.find((t) => t.id === x)));
    try { setTabs(await tabService.reorder(id, ids)); } catch (err) { toast.error(err.message); loadTabs(); }
  };

  const removeTab = async () => {
    try {
      await tabService.remove(id, deletingTab.id);
      if (deletingTab.id === activeTabId) setActiveTabId(tabs.find((t) => t.id !== deletingTab.id)?.id || null);
      setTabs((list) => list.filter((t) => t.id !== deletingTab.id));
      toast.success('Tab deleted');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const jumpTo = (pos) => {
    if (!editor) return;
    editor.chain().setTextSelection(pos + 1).scrollIntoView().run();
    const dom = editor.view.domAtPos(pos + 1)?.node;
    (dom?.nodeType === 1 ? dom : dom?.parentElement)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  /* ---------- comments ---------- */
  const startComment = useCallback(() => {
    if (!editor || !canComment) return;
    const { from, to, empty } = editor.state.selection;
    if (empty) { toast.error('Select some text to comment on'); return; }
    setDraft({ from, to, quote: editor.state.doc.textBetween(from, to, ' ').slice(0, 300) });
    setSide('comments');
  }, [editor, canComment, toast]);

  const createComment = async (body) => {
    const cid = crypto.randomUUID();
    try {
      const c = await commentService.create(id, { id: cid, body, quote: draft.quote, tabId: activeTabId });
      editor.chain().setTextSelection({ from: draft.from, to: draft.to }).setComment(cid).run();
      setComments((list) => [...list, c]);
      setActiveComment(cid);
      setDraft(null);
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  };

  const replyComment = async (thread, body) => {
    try {
      const c = await commentService.create(id, { body, parentId: thread.id, tabId: activeTabId });
      setComments((list) => [...list, c]);
    } catch (err) {
      toast.error(err.message);
      throw err;
    }
  };

  const resolveComment = async (thread, resolved) => {
    try {
      const c = await commentService.update(id, thread.id, { resolved });
      setComments((list) => list.map((x) => (x.id === c.id ? c : x)));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteComment = async (c) => {
    try {
      await commentService.remove(id, c.id);
      setComments((list) => list.filter((x) => x.id !== c.id && x.parentId !== c.id));
      if (!c.parentId) editor?.commands.unsetComment(c.id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const selectComment = (cid) => {
    setActiveComment(cid);
    const range = editor && findComment(editor.state.doc, cid);
    if (!range) return;
    editor.commands.setTextSelection(range.from + 1);
    const el = editor.view.dom.querySelector(`[data-comment-id="${cid}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  /* ---------- version history ---------- */
  const openHistory = () => {
    setSide('history');
    setPreview(null);
    loadVersions();
  };

  const selectVersion = async (vid) => {
    if (!vid) { setPreview(null); return; }
    try { setPreview(await versionService.get(id, vid)); } catch (err) { toast.error(err.message); }
  };

  const restoreVersion = async (v) => {
    try {
      await flush();
      await versionService.restore(id, v.id);
      setPreview(null);
      await loadTabs();
      loadVersions();
      toast.success('Version restored for everyone');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const nameCurrentVersion = async (name) => {
    await flush();
    await versionService.create(id, name);
    toast.success('Version saved');
    loadVersions();
  };

  const renameVersion = async (v, name) => {
    try {
      const updated = await versionService.rename(id, v.id, name);
      setVersions((list) => list.map((x) => (x.id === updated.id ? updated : x)));
    } catch (err) {
      toast.error(err.message);
    }
  };

  /* ---------- keyboard shortcuts ---------- */
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (e.altKey && k === 'm') { e.preventDefault(); startComment(); }
      else if (k === 'f' || (k === 'h' && canWrite)) { e.preventDefault(); setFindOpen(true); }
      else if (k === 's') { e.preventDefault(); flush(); }
      else if (k === 'p' && restricted) { e.preventDefault(); toast.error('The owner has turned off printing for this document'); }
      else if (k === 'k' && editor?.isEditable) { e.preventDefault(); setModal('link'); }
      else if (e.shiftKey && (e.key === '>' || e.key === '.') && editor?.isEditable) {
        e.preventDefault();
        const size = parseInt(editor.getAttributes('textStyle').fontSize, 10) || 15;
        editor.chain().focus().setFontSize(`${Math.min(96, size + 1)}px`).run();
      } else if (e.shiftKey && (e.key === '<' || e.key === ',') && editor?.isEditable) {
        e.preventDefault();
        const size = parseInt(editor.getAttributes('textStyle').fontSize, 10) || 15;
        editor.chain().focus().setFontSize(`${Math.max(6, size - 1)}px`).run();
      } else if (e.key === '\\' && editor?.isEditable) {
        e.preventDefault();
        editor.chain().focus().unsetAllMarks().run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editor, canWrite, flush, startComment, restricted, toast]);

  /* ---------- actions ---------- */
  const createDocument = async () => {
    try {
      const created = await documentService.create();
      window.open(documentPath(created.id), '_blank', 'noopener');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const importAsNewDocument = async (file) => {
    try {
      const created = await documentService.importAsNew(file);
      toast.success('Document created from file');
      navigate(documentPath(created.id));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const makeCopy = async () => {
    try {
      await flush();
      const copy = await documentService.create({ title: `Copy of ${doc.title}`.slice(0, 200), content: editor.getHTML() });
      toast.success('Copy created');
      navigate(documentPath(copy.id));
    } catch (err) {
      toast.error(err.message);
    }
  };

  // All tabs as one HTML document (each under its title); the open tab uses the live editor content.
  const wholeDocumentHtml = () => {
    const html = (t) => (t.id === activeTabId && editor ? editor.getHTML() : t.html || '');
    return tabs.length > 1 ? tabs.map((t) => `<h1>${escapeHtml(t.title)}</h1>${html(t)}`).join('') : html(tabs[0] || {});
  };

  const download = async (format, scope = 'tab') => {
    if (restricted) { toast.error('The owner has turned off downloading for this document'); return; }
    await flush();
    const title = scope === 'tab' && tabs.length > 1 ? `${doc.title} - ${activeTab?.title}` : doc.title;
    const html = scope === 'tab' ? editor.getHTML() : wholeDocumentHtml();
    try {
      if (format === 'pdf') await exportPdf({ title, html });
      else if (format === 'docx') downloadBlob(await documentService.exportDocx(id, scope === 'tab' ? activeTabId : undefined), `${title || 'document'}.docx`);
      else {
        const tmp = window.document.createElement('div');
        tmp.innerHTML = html;
        exportDocument(format, { title, html, text: tmp.innerText });
      }
    } catch (err) {
      toast.error(err.message || 'Export failed');
    }
  };

  const rename = async (title) => {
    setDocument((d) => ({ ...d, title }));
    await save({ title });
  };

  const removeDocument = async () => {
    try {
      await documentService.remove(id);
      toast.success('Document deleted');
      navigate(ROUTES.HOME);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const downloadAttachment = async (a) => {
    try {
      const { url } = await attachmentService.downloadUrl(a.id);
      window.location.assign(url);
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Place an attachment in the page at the cursor: images go in as the picture itself
  // (copied to page-image storage: signed links expire after 60s); other files as a link that downloads it.
  const insertAttachment = async (a) => {
    if (!editor || !editor.isEditable) return;
    const isImage = /\.(png|jpe?g|gif|webp|bmp)$/i.test(a.name);
    try {
      if (isImage && a.size <= 10 * 1024 * 1024) {
        // Copy into the page-image storage so the page keeps a URL, not megabytes of base64.
        const { url } = await attachmentService.downloadUrl(a.id);
        const blob = await (await fetch(url)).blob();
        const { url: src } = await imageService.upload(id, new File([blob], a.name, { type: blob.type || 'image/png' }));
        editor.chain().focus().setImage({ src, alt: a.name }).run();
      } else {
        editor.chain().focus().insertContent([
          { type: 'text', text: `📎 ${a.name}`, marks: [{ type: 'link', attrs: { href: `#attachment-${a.id}` } }] },
          { type: 'text', text: ' ' },
        ]).run();
      }
    } catch (err) {
      toast.error(err.message || 'Could not insert the file');
    }
  };

  // Open a link: file links download the attachment, others open in a new tab.
  const openLink = (href) => {
    if (!href) return;
    if (href.startsWith('#attachment-')) { downloadAttachment({ id: href.slice('#attachment-'.length) }); return; }
    const url = /^(https?:|mailto:)/i.test(href) ? href : `https://${href}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Links: Ctrl/Cmd+click opens while editing; a plain click opens when the page is read-only.
  useEffect(() => {
    const dom = editor?.view?.dom;
    if (!dom) return undefined;
    const onClick = (e) => {
      const link = e.target.closest?.('a[href]');
      if (!link) return;
      e.preventDefault();
      if (editor.isEditable && !(e.ctrlKey || e.metaKey)) return;
      openLink(link.getAttribute('href'));
    };
    dom.addEventListener('click', onClick);
    return () => dom.removeEventListener('click', onClick);
  }, [editor]); // eslint-disable-line react-hooks/exhaustive-deps

  const removeAttachment = async () => {
    try {
      await attachmentService.remove(deletingAttachment.id);
      setAttachments((list) => list.filter((x) => x.id !== deletingAttachment.id));
      toast.success('Attachment deleted');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const insertHtml = (html) => {
    editor.chain().focus().insertContent(html).run();
    toast.success('Content imported');
  };

  /* ---------- menus ---------- */
  const editable = canWrite && mode !== 'viewing' && !preview;
  const run = (fn) => () => editor && fn(editor.chain().focus());
  const isActive = (...a) => Boolean(editor?.isActive(...a));
  const formats = [
    ['docx', 'Microsoft Word (.docx)'],
    ['pdf', 'PDF document (.pdf)'],
    ['md', 'Markdown (.md)'],
    ['txt', 'Plain text (.txt)'],
    ['html', 'Web page (.html)'],
  ];

  const menus = useMemo(
    () => [
      {
        label: 'File',
        items: [
          { label: 'New document', icon: 'plus', onSelect: createDocument },
          { label: 'Open', icon: 'file', shortcut: 'Ctrl+O', onSelect: () => navigate(ROUTES.HOME) },
          { label: 'Make a copy', icon: 'copy', hidden: restricted, onSelect: makeCopy },
          { divider: true },
          { label: 'Upload as new document', icon: 'upload', onSelect: () => newDocInput.current?.click() },
          { label: 'Import into this tab', icon: 'import', disabled: !editable, onSelect: () => setUpload('import') },
          { label: 'Attach a file', icon: 'paperclip', disabled: !canEdit, onSelect: () => setUpload('attach') },
          {
            label: 'Download',
            icon: 'download',
            hidden: restricted,
            children: tabs.length > 1
              ? [
                ...formats.map(([f, l]) => ({ label: `This tab — ${l}`, onSelect: () => download(f, 'tab') })),
                { divider: true },
                ...formats.map(([f, l]) => ({ label: `All tabs — ${l}`, onSelect: () => download(f, 'all') })),
              ]
              : formats.map(([f, l]) => ({ label: l, onSelect: () => download(f, 'tab') })),
          },
          { label: 'Version history', icon: 'history', hidden: !canEdit, onSelect: openHistory },
          { divider: true },
          { label: 'Share', icon: 'people', onSelect: () => setModal('share') },
          { label: 'Rename', icon: 'edit', disabled: !canEdit, onSelect: () => setModal('rename') },
          { label: 'Move to trash', icon: 'trash', hidden: !doc?.isOwner, onSelect: () => setModal('delete') },
          { divider: true },
          { label: 'Details', icon: 'info', onSelect: () => setModal('details') },
          { label: 'Print', icon: 'print', shortcut: 'Ctrl+P', hidden: restricted, onSelect: () => window.print() },
        ],
      },
      {
        label: 'Edit',
        items: [
          { label: 'Undo', icon: 'undo', shortcut: 'Ctrl+Z', disabled: !editable, onSelect: run((c) => c.undo().run()) },
          { label: 'Redo', icon: 'redo', shortcut: 'Ctrl+Y', disabled: !editable, onSelect: run((c) => c.redo().run()) },
          { divider: true },
          { label: 'Select all', shortcut: 'Ctrl+A', onSelect: run((c) => c.selectAll().run()) },
          { label: 'Delete', disabled: !editable, onSelect: run((c) => c.deleteSelection().run()) },
          { divider: true },
          { label: 'Find and replace', icon: 'search', shortcut: 'Ctrl+H', onSelect: () => setFindOpen(true) },
        ],
      },
      {
        label: 'View',
        items: [
          {
            label: 'Mode',
            children: [
              { label: 'Editing', checked: mode === 'editing', disabled: !allowedModes.includes('editing'), onSelect: () => setMode('editing') },
              { label: 'Suggesting', checked: mode === 'suggesting', disabled: !allowedModes.includes('suggesting'), onSelect: () => setMode('suggesting') },
              { label: 'Viewing', checked: mode === 'viewing', onSelect: () => setMode('viewing') },
            ],
          },
          { label: 'Comments', icon: 'comment', checked: side === 'comments', onSelect: () => setSide((s) => (s === 'comments' ? null : 'comments')) },
          {
            label: 'Zoom',
            icon: 'zoom',
            children: [50, 75, 90, 100, 125, 150, 200].map((z) => ({ label: `${z}%`, checked: zoom === z, onSelect: () => setZoom(z) })),
          },
        ],
      },
      {
        label: 'Insert',
        items: [
          { label: 'Image', icon: 'image', disabled: !editable, onSelect: () => setModal('image') },
          { label: 'Link', icon: 'link', shortcut: 'Ctrl+K', disabled: !editable, onSelect: () => setModal('link') },
          { label: 'Comment', icon: 'comment', shortcut: 'Ctrl+Alt+M', disabled: !canComment || !editor || editor.state.selection.empty, onSelect: startComment },
          { label: 'Checklist', icon: 'checklist', disabled: !editable, onSelect: run((c) => c.toggleTaskList().run()) },
          { label: 'Horizontal line', icon: 'hr', disabled: !editable, onSelect: run((c) => c.setHorizontalRule().run()) },
          { divider: true },
          { label: 'Tab', icon: 'tabs', disabled: !canEdit, onSelect: addTab },
          { label: 'File attachment', icon: 'paperclip', disabled: !canEdit, onSelect: () => setUpload('attach') },
        ],
      },
      {
        label: 'Format',
        items: [
          {
            label: 'Text',
            children: [
              { label: 'Bold', shortcut: 'Ctrl+B', checked: isActive('bold'), onSelect: run((c) => c.toggleBold().run()) },
              { label: 'Italic', shortcut: 'Ctrl+I', checked: isActive('italic'), onSelect: run((c) => c.toggleItalic().run()) },
              { label: 'Underline', shortcut: 'Ctrl+U', checked: isActive('underline'), onSelect: run((c) => c.toggleUnderline().run()) },
              { label: 'Strikethrough', shortcut: 'Alt+Shift+5', checked: isActive('strike'), onSelect: run((c) => c.toggleStrike().run()) },
            ],
            disabled: !editable,
          },
          {
            label: 'Paragraph styles',
            disabled: !editable,
            children: [
              { label: 'Normal text', checked: isActive('paragraph'), onSelect: run((c) => c.setParagraph().run()) },
              ...[1, 2, 3].map((level) => ({
                label: `Heading ${level}`,
                checked: isActive('heading', { level }),
                onSelect: run((c) => c.setHeading({ level }).run()),
              })),
            ],
          },
          {
            label: 'Align & indent',
            disabled: !editable,
            children: [
              ...['left', 'center', 'right', 'justify'].map((a) => ({
                label: a === 'justify' ? 'Justified' : `${a[0].toUpperCase()}${a.slice(1)}`,
                checked: isActive({ textAlign: a }),
                onSelect: run((c) => c.setTextAlign(a).run()),
              })),
              { divider: true },
              { label: 'Increase indent', shortcut: 'Tab', onSelect: run((c) => c.indent().run()) },
              { label: 'Decrease indent', shortcut: 'Shift+Tab', onSelect: run((c) => c.outdent().run()) },
            ],
          },
          {
            label: 'Line spacing',
            disabled: !editable,
            children: ['1', '1.15', '1.5', '2'].map((v) => ({ label: v === '1' ? 'Single' : v === '2' ? 'Double' : v, onSelect: run((c) => c.setLineHeight(v).run()) })),
          },
          {
            label: 'Bullets & numbering',
            disabled: !editable,
            children: [
              { label: 'Bulleted list', checked: isActive('bulletList'), onSelect: run((c) => c.toggleBulletList().run()) },
              { label: 'Numbered list', checked: isActive('orderedList'), onSelect: run((c) => c.toggleOrderedList().run()) },
              { label: 'Checklist', checked: isActive('taskList'), onSelect: run((c) => c.toggleTaskList().run()) },
            ],
          },
          { divider: true },
          { label: 'Clear formatting', icon: 'clearFormat', shortcut: 'Ctrl+\\', disabled: !editable, onSelect: run((c) => c.unsetAllMarks().unsetTextAlign().setLineHeight(null).run()) },
        ],
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editor, doc, tabs, activeTabId, canEdit, canWrite, canComment, editable, restricted, mode, zoom, spellcheck, side, editor?.state]
  );

  if (loading) return <div className={styles.center}><Spinner size={32} label="Loading document" /></div>;
  if (error) {
    return error.status === 404 || error.status === 400
      ? <NotFound title="Document not found" description="This document does not exist or it has not been shared with you." />
      : <NotFound title="Could not open document" description={error.message} />;
  }

  const resolvedIds = comments.filter((c) => !c.parentId && c.resolved).map((c) => c.id);
  const previewTab = preview && (preview.tabs.find((t) => t.id === activeTabId) || preview.tabs[0]);
  const notice = !canWrite
    ? (role === 'commenter'
      ? 'You can comment on this document. Select text and press Ctrl+Alt+M to add a comment.'
      : 'You have view-only access to this document. Ask the owner for edit access to make changes.')
    : null;

  return (
    <div
      className={`${styles.page} ${restricted ? styles.noCopy : ''}`}
      onCopy={restricted ? (e) => { e.preventDefault(); toast.error('The owner has turned off copying for this document'); } : undefined}
      onCut={restricted ? (e) => e.preventDefault() : undefined}
    >
      {/* Resolved threads keep their mark (so they can be re-opened) but lose the highlight. */}
      {resolvedIds.length > 0 && (
        <style>{resolvedIds.map((c) => `.comment-mark[data-comment-id="${c}"]`).join(',')}{'{background:none;border-bottom:0}'}</style>
      )}
      {activeComment && <style>{`.comment-mark[data-comment-id="${activeComment}"]{background:#fcc934}`}</style>}

      <div className={`${styles.chrome} no-print`}>
        <EditorHeader
          title={doc.title}
          canRename={canEdit}
          isOwner={doc.isOwner}
          readOnly={!canWrite}
          readOnlyLabel={role === 'commenter' ? 'Can comment' : 'View only'}
          saveStatus={collab.status === 'disconnected' ? 'offline' : status}
          onRetrySave={flush}
          onTitleChange={(title) => {
            setDocument((d) => ({ ...d, title }));
            queue({ title });
          }}
          menus={menus}
          members={members}
          onShare={() => setModal('share')}
          extra={(
            <>
              <PresenceAvatars me={me} peers={peers} tabs={tabs} onJump={(p) => p.tabId && selectTab(p.tabId)} />
              {canEdit && (
                <button type="button" className={`${styles.headerBtn} ${side === 'history' ? styles.headerBtnOn : ''}`} onClick={() => (side === 'history' ? (setSide(null), setPreview(null)) : openHistory())} aria-label="Version history" title="Version history">
                  <Icon name="history" size={20} />
                </button>
              )}
              <button type="button" className={`${styles.headerBtn} ${side === 'comments' ? styles.headerBtnOn : ''}`} onClick={() => setSide((s) => (s === 'comments' ? null : 'comments'))} aria-label="Comments" title="Comments">
                <Icon name="comment" size={20} />
                {comments.filter((c) => !c.parentId && !c.resolved && (!c.tabId || c.tabId === activeTabId)).length > 0 && <span className={styles.badgeDot} />}
              </button>
            </>
          )}
          attachments={{
            count: attachments.length,
            attachments,
            loading: attachmentsLoading,
            canAdd: canEdit,
            canDelete: (a) => doc.isOwner || a.uploadedBy?.id === user.id,
            onAdd: () => setUpload('attach'),
            onDownload: downloadAttachment,
            onInsert: canWrite ? insertAttachment : undefined,
            onDelete: setDeletingAttachment,
          }}
        />
        <EditorToolbar
          editor={editor}
          canEdit={canWrite && !preview}
          allowedModes={allowedModes}
          mode={mode}
          onModeChange={setMode}
          zoom={zoom}
          onZoomChange={setZoom}
          spellcheck={spellcheck}
          onToggleSpellcheck={() => setSpellcheck((s) => !s)}
          onFind={() => setFindOpen(true)}
          onLink={() => setModal('link')}
          onImage={() => setModal('image')}
          onPrint={() => (restricted ? toast.error('The owner has turned off printing for this document') : window.print())}
          onComment={canComment ? startComment : undefined}
        />
      </div>

      {notice && <p className={`${styles.notice} no-print`} role="note">{notice}</p>}
      {mode === 'suggesting' && !preview && (
        <p className={`${styles.notice} ${styles.suggestNotice} no-print`} role="note">
          {canEdit
            ? 'Suggesting mode: your edits are shown as suggestions. Click a suggestion to accept or reject it.'
            : 'You can suggest changes: your edits appear as suggestions for an editor to accept or reject.'}
        </p>
      )}
      {preview && (
        <p className={`${styles.notice} ${styles.previewNotice} no-print`} role="note">
          Previewing an older version{preview.name ? ` “${preview.name}”` : ''} — {new Date(preview.createdAt).toLocaleString()}. Restore it from the panel, or choose “Current version” to go back.
        </p>
      )}

      <div className={styles.workspace}>
        <TabsPanel
          tabs={tabs}
          activeId={activeTabId}
          peers={peers}
          canManage={canEdit && !preview}
          outline={preview ? [] : outline}
          onSelect={selectTab}
          onAdd={addTab}
          onRename={renameTab}
          onRemove={setDeletingTab}
          onMove={moveTab}
          onJump={jumpTo}
        />

        {preview ? (
          <article className={styles.previewPage} aria-label="Version preview">
            {/* Snapshot HTML was sanitized by the server when it was saved. */}
            <div className="ProseMirror" dangerouslySetInnerHTML={{ __html: previewTab?.html || '<p><em>This tab was empty in that version.</em></p>' }} />
          </article>
        ) : unseeded ? (
          <article className={styles.previewPage} aria-label="Document">
            {/* Tab HTML was sanitized by the server when it was saved. */}
            <div className="ProseMirror" dangerouslySetInnerHTML={{ __html: activeTab.html }} />
          </article>
        ) : (
          <RichTextEditor editor={editor} zoom={zoom} />
        )}

        {side === 'comments' && (
          <CommentsPanel
            comments={comments}
            tabId={activeTabId}
            activeId={activeComment}
            me={user}
            canComment={canComment}
            canModerate={canEdit}
            isOwner={doc.isOwner}
            draft={draft}
            onCreate={createComment}
            onCancelDraft={() => setDraft(null)}
            onReply={replyComment}
            onResolve={resolveComment}
            onDelete={deleteComment}
            onSelect={selectComment}
            onClose={() => { setSide(null); setDraft(null); }}
          />
        )}
        {side === 'history' && (
          <VersionHistoryPanel
            versions={versions}
            loading={versionsLoading}
            selectedId={preview?.id || null}
            onSelect={selectVersion}
            onNameCurrent={() => setModal('nameVersion')}
            onRename={renameVersion}
            onRestore={restoreVersion}
            onClose={() => { setSide(null); setPreview(null); }}
          />
        )}
      </div>
      {!preview && <LinkBubble editor={editor} onOpen={openLink} onEdit={() => setModal('link')} />}
      {!preview && <SuggestionPopover editor={editor} enabled={canEdit && mode !== 'viewing'} />}

      {findOpen && editor && <FindReplace editor={editor} canEdit={editable} onClose={() => setFindOpen(false)} />}

      <input
        ref={newDocInput}
        type="file"
        accept={IMPORT_ACCEPT}
        className="visually-hidden"
        tabIndex={-1}
        onChange={(e) => { if (e.target.files[0]) importAsNewDocument(e.target.files[0]); e.target.value = ''; }}
      />

      <UploadModal
        open={Boolean(upload)}
        context="editor"
        initialMode={upload}
        documentId={doc.id}
        onClose={() => setUpload(null)}
        onAttached={(a) => setAttachments((list) => [a, ...list])}
        onInsertHtml={insertHtml}
      />
      <ShareModal
        open={modal === 'share'}
        document={doc}
        members={members}
        onMembersChange={setMembers}
        onDocumentChange={(updated) => setDocument((d) => ({ ...d, ...updated }))}
        onClose={() => setModal(null)}
      />
      <LinkModal open={modal === 'link'} editor={editor} onClose={() => setModal(null)} />
      <ImageModal open={modal === 'image'} editor={editor} docId={id} onClose={() => setModal(null)} />
      <RenameModal open={modal === 'rename'} initialTitle={doc.title} onClose={() => setModal(null)} onSubmit={rename} />
      <RenameModal
        open={modal === 'nameVersion'}
        heading="Name current version"
        label="Version name"
        submitLabel="Save"
        initialTitle=""
        onClose={() => setModal(null)}
        onSubmit={nameCurrentVersion}
      />
      <DocumentDetailsModal open={modal === 'details'} onClose={() => setModal(null)} document={doc} members={members} stats={textStats(editor)} />
      <ConfirmModal
        open={Boolean(deletingTab)}
        title="Delete tab?"
        message={`“${deletingTab?.title}” and everything in it will be deleted for everyone. You can bring it back from version history.`}
        confirmLabel="Delete"
        danger
        onClose={() => setDeletingTab(null)}
        onConfirm={removeTab}
      />
      <ConfirmModal
        open={modal === 'delete'}
        title="Delete document?"
        message={`“${doc.title}” and its attachments will be permanently deleted for everyone it is shared with. This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onClose={() => setModal(null)}
        onConfirm={removeDocument}
      />
      <ConfirmModal
        open={Boolean(deletingAttachment)}
        title="Delete attachment?"
        message={`“${deletingAttachment?.name}” will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onClose={() => setDeletingAttachment(null)}
        onConfirm={removeAttachment}
      />
    </div>
  );
};

export default Editor;
