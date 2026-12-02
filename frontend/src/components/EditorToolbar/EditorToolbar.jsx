import { useEffect, useReducer, useState } from 'react';
import Icon from '../Icon';
import Popover from '../Popover';
import ColorPicker from '../ColorPicker';
import ToolbarSelect from '../ToolbarSelect';
import ModeSelect from '../ModeSelect';
import styles from './EditorToolbar.module.css';

const DEFAULT_SIZE = 15;
const ZOOMS = [50, 75, 90, 100, 125, 150, 200].map((z) => ({ value: z, label: `${z}%` }));
const STYLES = [
  { value: 'p', label: 'Normal text', style: { fontSize: 14 } },
  { value: 'h1', label: 'Heading 1', style: { fontSize: 22, fontWeight: 600 } },
  { value: 'h2', label: 'Heading 2', style: { fontSize: 18, fontWeight: 600 } },
  { value: 'h3', label: 'Heading 3', style: { fontSize: 16, fontWeight: 600 } },
];
export const FONTS = ['Inter', 'Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Trebuchet MS'].map((f) => ({
  value: f,
  label: f,
  style: { fontFamily: f },
}));
const LINE_HEIGHTS = ['1', '1.15', '1.5', '2'].map((v) => ({ value: v, label: v === '1' ? 'Single' : v === '2' ? 'Double' : v }));
const ALIGNS = [
  { value: 'left', icon: 'alignLeft', label: 'Left align' },
  { value: 'center', icon: 'alignCenter', label: 'Center align' },
  { value: 'right', icon: 'alignRight', label: 'Right align' },
  { value: 'justify', icon: 'alignJustify', label: 'Justify' },
];

const ToolButton = ({ label, shortcut, active, disabled, onClick, children }) => (
  <button
    type="button"
    className={`${styles.tool} ${active ? styles.active : ''}`}
    aria-label={label}
    title={shortcut ? `${label} (${shortcut})` : label}
    aria-pressed={active === undefined ? undefined : active}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
  >
    {children}
  </button>
);

const Divider = () => <span className={styles.divider} aria-hidden="true" />;

const EditorToolbar = ({
  editor, canEdit, allowedModes, mode, onModeChange, zoom, onZoomChange, onComment,
  spellcheck, onToggleSpellcheck, onFind, onLink, onImage, onPrint,
}) => {
  // Re-render on every transaction so active states follow the cursor.
  const [, rerender] = useReducer((x) => x + 1, 0);
  const [paintMarks, setPaintMarks] = useState(null);

  useEffect(() => {
    if (!editor) return undefined;
    editor.on('transaction', rerender);
    return () => editor.off('transaction', rerender);
  }, [editor]);

  // Paint format: after copying, the next non-empty selection receives the copied marks.
  useEffect(() => {
    if (!editor || !paintMarks) return undefined;
    const apply = () => {
      const { from, to, empty } = editor.state.selection;
      if (empty) return;
      const { tr } = editor.state;
      tr.removeMark(from, to);
      paintMarks.forEach((m) => tr.addMark(from, to, m));
      editor.view.dispatch(tr);
      setPaintMarks(null);
    };
    const dom = editor.view.dom;
    dom.addEventListener('mouseup', apply);
    dom.classList.add('paint-cursor');
    return () => { dom.removeEventListener('mouseup', apply); dom.classList.remove('paint-cursor'); };
  }, [editor, paintMarks]);

  const editable = Boolean(editor) && canEdit && mode !== 'viewing';
  const off = !editable;
  const chain = () => editor.chain().focus();
  const is = (name, attrs) => Boolean(editor?.isActive(name, attrs));
  const attr = (mark, key) => editor?.getAttributes(mark)[key];

  const block = is('heading', { level: 1 }) ? 'h1' : is('heading', { level: 2 }) ? 'h2' : is('heading', { level: 3 }) ? 'h3' : 'p';
  const setBlock = (v) => (v === 'p' ? chain().setParagraph().run() : chain().setHeading({ level: Number(v[1]) }).run());

  const size = parseInt(attr('textStyle', 'fontSize'), 10) || DEFAULT_SIZE;
  const setSize = (n) => {
    const v = Math.max(6, Math.min(96, Number(n) || DEFAULT_SIZE));
    chain().setFontSize(`${v}px`).run();
  };
  const font = (attr('textStyle', 'fontFamily') || 'Inter').replace(/["']/g, '');
  const color = attr('textStyle', 'color');
  const highlight = attr('highlight', 'color');
  const align = ALIGNS.find((a) => is({ textAlign: a.value })) || ALIGNS[0];
  const lineHeight = editor?.getAttributes(is('heading') ? 'heading' : 'paragraph').lineHeight || '1.15';
  const [sizeDraft, setSizeDraft] = useState(null);

  return (
    <div role="toolbar" aria-label="Formatting" className={styles.toolbar}>
      <div className={styles.group}>
        <ToolButton label="Search the document" shortcut="Ctrl+F" disabled={!editor} onClick={onFind}><Icon name="search" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton label="Undo" shortcut="Ctrl+Z" disabled={off || !editor.can().undo?.()} onClick={() => chain().undo().run()}><Icon name="undo" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton label="Redo" shortcut="Ctrl+Y" disabled={off || !editor.can().redo?.()} onClick={() => chain().redo().run()}><Icon name="redo" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton label="Print" shortcut="Ctrl+P" disabled={!editor} onClick={onPrint}><Icon name="print" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton label="Spelling check" active={spellcheck} disabled={!editor} onClick={onToggleSpellcheck}><Icon name="spellcheck" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton
          label="Paint format"
          active={Boolean(paintMarks)}
          disabled={off}
          onClick={() => setPaintMarks(paintMarks ? null : editor.state.selection.$from.marks())}
        >
          <Icon name="paintFormat" size={18} strokeWidth={2} />
        </ToolButton>
        <ToolbarSelect label="Zoom" value={zoom} options={ZOOMS} onChange={onZoomChange} width={72} disabled={!editor} />
      </div>
      <Divider />

      <div className={styles.group}>
        <ToolbarSelect label="Styles" value={block} options={STYLES} onChange={setBlock} width={118} disabled={off} />
        <Divider />
        <ToolbarSelect label="Font" value={font} options={FONTS} onChange={(f) => chain().setFontFamily(f).run()} width={112} disabled={off} />
        <Divider />
        <ToolButton label="Decrease font size" shortcut="Ctrl+Shift+," disabled={off} onClick={() => setSize(size - 1)}><span className={styles.glyph}>−</span></ToolButton>
        <label className={styles.sizeWrap}>
          <span className="visually-hidden">Font size</span>
          <input
            className={styles.sizeInput}
            value={sizeDraft ?? size}
            disabled={off}
            inputMode="numeric"
            onFocus={(e) => { setSizeDraft(String(size)); e.target.select(); }}
            onChange={(e) => setSizeDraft(e.target.value.replace(/\D/g, '').slice(0, 2))}
            onBlur={() => { if (sizeDraft && Number(sizeDraft) !== size) setSize(sizeDraft); setSizeDraft(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
          />
        </label>
        <ToolButton label="Increase font size" shortcut="Ctrl+Shift+." disabled={off} onClick={() => setSize(size + 1)}><span className={styles.glyph}>+</span></ToolButton>
      </div>
      <Divider />

      <div className={styles.group}>
        <ToolButton label="Bold" shortcut="Ctrl+B" active={is('bold')} disabled={off} onClick={() => chain().toggleBold().run()}><span className={styles.bold}>B</span></ToolButton>
        <ToolButton label="Italic" shortcut="Ctrl+I" active={is('italic')} disabled={off} onClick={() => chain().toggleItalic().run()}><span className={styles.italic}>I</span></ToolButton>
        <ToolButton label="Underline" shortcut="Ctrl+U" active={is('underline')} disabled={off} onClick={() => chain().toggleUnderline().run()}><span className={styles.underline}>U</span></ToolButton>
        <Popover
          trigger={({ toggle, open }) => (
            <ToolButton label="Text color" active={open} disabled={off} onClick={toggle}>
              <span className={styles.colorGlyph}>A<span className={styles.colorBar} style={{ background: color || '#1f2328' }} /></span>
            </ToolButton>
          )}
        >
          {({ close }) => (
            <ColorPicker value={color} resetLabel="Default color" onSelect={(c) => { chain().setColor(c).run(); close(); }} onReset={() => { chain().unsetColor().run(); close(); }} />
          )}
        </Popover>
        <Popover
          trigger={({ toggle, open }) => (
            <ToolButton label="Highlight color" active={open} disabled={off} onClick={toggle}>
              <span className={styles.colorGlyph}><Icon name="highlight" size={16} strokeWidth={2} /><span className={styles.colorBar} style={{ background: highlight || 'transparent' }} /></span>
            </ToolButton>
          )}
        >
          {({ close }) => (
            <ColorPicker value={highlight} resetLabel="None" onSelect={(c) => { chain().setHighlight({ color: c }).run(); close(); }} onReset={() => { chain().unsetHighlight().run(); close(); }} />
          )}
        </Popover>
      </div>
      <Divider />

      <div className={styles.group}>
        <ToolButton label="Insert link" shortcut="Ctrl+K" active={is('link')} disabled={off} onClick={onLink}><Icon name="link" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton label="Insert image" disabled={off} onClick={onImage}><Icon name="image" size={18} strokeWidth={2} /></ToolButton>
      </div>
      <Divider />

      <div className={styles.group}>
        <Popover
          trigger={({ toggle, open }) => (
            <ToolButton label="Align & indent" active={open} disabled={off} onClick={toggle}>
              <Icon name={align.icon} size={18} strokeWidth={2} /><Icon name="chevronDown" size={12} strokeWidth={2.4} />
            </ToolButton>
          )}
        >
          {({ close }) => (
            <div className={styles.inlineGroup}>
              {ALIGNS.map((a) => (
                <ToolButton key={a.value} label={a.label} active={align.value === a.value} onClick={() => { chain().setTextAlign(a.value).run(); close(); }}>
                  <Icon name={a.icon} size={18} strokeWidth={2} />
                </ToolButton>
              ))}
            </div>
          )}
        </Popover>
        <Popover
          trigger={({ toggle, open }) => (
            <ToolButton label="Line & paragraph spacing" active={open} disabled={off} onClick={toggle}><Icon name="lineSpacing" size={18} strokeWidth={2} /></ToolButton>
          )}
        >
          {({ close }) => (
            <ul className={styles.menuList}>
              {LINE_HEIGHTS.map((l) => (
                <li key={l.value}>
                  <button type="button" className={`${styles.menuItem} ${lineHeight === l.value ? styles.menuActive : ''}`} onMouseDown={(e) => e.preventDefault()} onClick={() => { chain().setLineHeight(l.value).run(); close(); }}>
                    <span className={styles.tick}>{lineHeight === l.value && <Icon name="check" size={16} strokeWidth={2} />}</span>{l.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Popover>
        <ToolButton label="Checklist" shortcut="Ctrl+Shift+9" active={is('taskList')} disabled={off} onClick={() => chain().toggleTaskList().run()}><Icon name="checklist" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton label="Bulleted list" shortcut="Ctrl+Shift+8" active={is('bulletList')} disabled={off} onClick={() => chain().toggleBulletList().run()}><Icon name="bulletList" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton label="Numbered list" shortcut="Ctrl+Shift+7" active={is('orderedList')} disabled={off} onClick={() => chain().toggleOrderedList().run()}><Icon name="numberList" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton label="Decrease indent" shortcut="Shift+Tab" disabled={off} onClick={() => chain().outdent().run()}><Icon name="indentDecrease" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton label="Increase indent" shortcut="Tab" disabled={off} onClick={() => chain().indent().run()}><Icon name="indentIncrease" size={18} strokeWidth={2} /></ToolButton>
        <ToolButton label="Clear formatting" shortcut="Ctrl+\" disabled={off} onClick={() => chain().unsetAllMarks().unsetTextAlign().setLineHeight(null).run()}><Icon name="clearFormat" size={18} strokeWidth={2} /></ToolButton>
      </div>

      {onComment && (
        <ToolButton label="Add comment" shortcut="Ctrl+Alt+M" disabled={!editor || editor.state.selection.empty} onClick={onComment}>
          <Icon name="comment" size={18} strokeWidth={2} />
        </ToolButton>
      )}
      <span className={styles.spacer} />
      <ModeSelect mode={mode} onChange={onModeChange} canEdit={canEdit} allowed={allowedModes} />
    </div>
  );
};

export default EditorToolbar;
