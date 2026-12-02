import Image from '@tiptap/extension-image';

// Image with a drag handle on the bottom-right corner (keeps aspect ratio).
// Width is stored as the <img width="…"> attribute, so it survives save/sanitize/export.
const MIN = 40;

const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (el) => {
          const w = parseInt(el.getAttribute('width') || el.style.width, 10);
          return Number.isFinite(w) ? w : null;
        },
        renderHTML: (attrs) => (attrs.width ? { width: attrs.width } : {}),
      },
    };
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      let current = node;
      const wrap = document.createElement('span');
      wrap.className = 'resizable-image';
      wrap.contentEditable = 'false';
      const img = document.createElement('img');
      const handle = document.createElement('span');
      handle.className = 'resizable-image__handle';
      handle.title = 'Drag to resize';
      wrap.append(img, handle);
      // No native image drag/selection (Chrome stalls on big data-URL images); select the node ourselves.
      img.draggable = false;
      img.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        const pos = typeof getPos === 'function' ? getPos() : null;
        if (pos == null) return;
        editor.chain().focus(undefined, { scrollIntoView: false }).setNodeSelection(pos).run();
      });

      const apply = (n) => {
        img.src = n.attrs.src;
        img.alt = n.attrs.alt || '';
        if (n.attrs.title) img.title = n.attrs.title;
        if (n.attrs.width) img.style.width = `${n.attrs.width}px`;
        else img.style.removeProperty('width');
      };
      apply(node);

      handle.addEventListener('mousedown', (e) => {
        if (!editor.isEditable) return;
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX;
        const startW = img.getBoundingClientRect().width;
        const maxW = editor.view.dom.clientWidth;
        wrap.classList.add('is-resizing');
        const move = (ev) => {
          const w = Math.round(Math.min(maxW, Math.max(MIN, startW + ev.clientX - startX)));
          img.style.width = `${w}px`;
        };
        const up = () => {
          window.removeEventListener('mousemove', move);
          window.removeEventListener('mouseup', up);
          wrap.classList.remove('is-resizing');
          const width = Math.round(img.getBoundingClientRect().width);
          const pos = typeof getPos === 'function' ? getPos() : null;
          if (pos == null || width === current.attrs.width) return;
          editor.view.dispatch(editor.view.state.tr.setNodeMarkup(pos, undefined, { ...current.attrs, width }));
        };
        window.addEventListener('mousemove', move);
        window.addEventListener('mouseup', up);
      });

      return {
        dom: wrap,
        update: (n) => {
          if (n.type !== current.type) return false;
          current = n;
          apply(n);
          return true;
        },
        selectNode: () => wrap.classList.add('is-selected'),
        deselectNode: () => wrap.classList.remove('is-selected'),
        ignoreMutation: () => true,
      };
    };
  },
});

export default ResizableImage;
