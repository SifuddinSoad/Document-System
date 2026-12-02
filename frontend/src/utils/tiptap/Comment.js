import { Mark, getMarkRange } from '@tiptap/core';

// Highlight for commented text. The thread itself lives in the comments table (same id).
const Comment = Mark.create({
  name: 'comment',
  inclusive: false,
  excludes: '',
  addAttributes: () => ({
    id: { default: null, parseHTML: (el) => el.getAttribute('data-comment-id'), renderHTML: (a) => ({ 'data-comment-id': a.id }) },
  }),
  parseHTML: () => [{ tag: 'span[data-comment-id]' }],
  renderHTML: ({ HTMLAttributes }) => ['span', { ...HTMLAttributes, class: 'comment-mark' }, 0],
  addCommands() {
    return {
      setComment: (id) => ({ commands }) => commands.setMark(this.name, { id }),
      // Remove every highlight of one thread (resolve / delete).
      unsetComment: (id) => ({ tr, state, dispatch }) => {
        const type = state.schema.marks.comment;
        state.doc.descendants((node, pos) => {
          node.marks.forEach((m) => {
            if (m.type === type && m.attrs.id === id) tr.removeMark(pos, pos + node.nodeSize, m);
          });
        });
        if (dispatch) dispatch(tr);
        return true;
      },
    };
  },
});

// Comment id under the cursor, if any.
export const commentAt = (state) => {
  const { $from } = state.selection;
  const type = state.schema.marks.comment;
  const mark = [...($from.nodeAfter?.marks || []), ...($from.nodeBefore?.marks || [])].find((m) => m.type === type);
  return mark?.attrs.id || null;
};

// Position range of a thread's first highlight (to scroll to it).
export const findComment = (doc, id) => {
  let found = null;
  doc.descendants((node, pos) => {
    if (found) return false;
    if (node.marks.some((m) => m.type.name === 'comment' && m.attrs.id === id)) found = { from: pos, to: pos + node.nodeSize };
    return undefined;
  });
  return found;
};

export { getMarkRange };
export default Comment;
