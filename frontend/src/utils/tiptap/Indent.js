import { Extension } from '@tiptap/core';

const STEP = 40;
const MAX = 8;

// Block indent: list items nest/un-nest; other blocks get margin-left steps.
const Indent = Extension.create({
  name: 'indent',
  addOptions() {
    return { types: ['paragraph', 'heading'] };
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (el) => Math.min(MAX, Math.round((parseInt(el.style.marginLeft, 10) || 0) / STEP)),
            renderHTML: (attrs) => (attrs.indent ? { style: `margin-left: ${attrs.indent * STEP}px` } : {}),
          },
        },
      },
    ];
  },
  addCommands() {
    const change = (delta) => ({ editor, state, tr, dispatch }) => {
      const listItem = editor.isActive('taskItem') ? 'taskItem' : editor.isActive('listItem') ? 'listItem' : null;
      if (listItem) {
        return delta > 0 ? editor.commands.sinkListItem(listItem) : editor.commands.liftListItem(listItem);
      }
      const { from, to } = state.selection;
      let changed = false;
      state.doc.nodesBetween(from, to, (node, pos) => {
        if (!this.options.types.includes(node.type.name)) return;
        const next = Math.max(0, Math.min(MAX, (node.attrs.indent || 0) + delta));
        if (next !== node.attrs.indent) {
          tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
          changed = true;
        }
      });
      if (changed && dispatch) dispatch(tr);
      return changed;
    };
    return { indent: () => change(1), outdent: () => change(-1) };
  },
  addKeyboardShortcuts() {
    return {
      Tab: () => this.editor.commands.indent(),
      'Shift-Tab': () => this.editor.commands.outdent(),
    };
  },
});

export default Indent;
