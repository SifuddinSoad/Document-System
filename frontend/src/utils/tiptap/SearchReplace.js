import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export const searchKey = new PluginKey('searchReplace');

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Find every match of `term` inside text blocks; returns [{from, to}].
const findMatches = (doc, term, caseSensitive) => {
  if (!term) return [];
  const re = new RegExp(escapeRegExp(term), caseSensitive ? 'g' : 'gi');
  const results = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return;
    // Build the block's text with a position map (text nodes only).
    let text = '';
    const map = [];
    node.forEach((child, offset) => {
      if (child.isText) {
        for (let i = 0; i < child.text.length; i++) map.push(pos + 1 + offset + i);
        text += child.text;
      } else {
        text += '￼';
        map.push(-1);
      }
    });
    let m;
    while ((m = re.exec(text))) {
      if (!m[0].length) { re.lastIndex++; continue; }
      const from = map[m.index];
      const to = map[m.index + m[0].length - 1] + 1;
      if (from >= 0 && to > from) results.push({ from, to });
    }
    return false;
  });
  return results;
};

const SearchReplace = Extension.create({
  name: 'searchReplace',
  addStorage() {
    return { term: '', caseSensitive: false, results: [], index: 0 };
  },
  addCommands() {
    const refresh = (editor) => {
      const s = editor.storage.searchReplace;
      s.results = findMatches(editor.state.doc, s.term, s.caseSensitive);
      if (s.index >= s.results.length) s.index = 0;
      editor.view.dispatch(editor.state.tr.setMeta(searchKey, true));
    };
    const select = (editor) => {
      const s = editor.storage.searchReplace;
      const r = s.results[s.index];
      if (!r) return false;
      editor.commands.setTextSelection(r);
      editor.commands.scrollIntoView();
      return true;
    };
    return {
      setSearchTerm: (term, caseSensitive = false) => ({ editor }) => {
        Object.assign(editor.storage.searchReplace, { term, caseSensitive, index: 0 });
        refresh(editor);
        return true;
      },
      findNext: () => ({ editor }) => {
        const s = editor.storage.searchReplace;
        if (!s.results.length) return false;
        s.index = (s.index + 1) % s.results.length;
        refresh(editor);
        return select(editor);
      },
      findPrevious: () => ({ editor }) => {
        const s = editor.storage.searchReplace;
        if (!s.results.length) return false;
        s.index = (s.index - 1 + s.results.length) % s.results.length;
        refresh(editor);
        return select(editor);
      },
      replaceCurrent: (replacement) => ({ editor }) => {
        const s = editor.storage.searchReplace;
        const r = s.results[s.index];
        if (!r) return false;
        editor.chain().insertContentAt(r, replacement).run();
        refresh(editor);
        return true;
      },
      replaceAll: (replacement) => ({ editor }) => {
        const s = editor.storage.searchReplace;
        if (!s.results.length) return false;
        const { tr } = editor.state;
        [...s.results].reverse().forEach((r) => {
          if (replacement) tr.insertText(replacement, r.from, r.to);
          else tr.delete(r.from, r.to);
        });
        editor.view.dispatch(tr);
        refresh(editor);
        return true;
      },
      clearSearch: () => ({ editor }) => {
        Object.assign(editor.storage.searchReplace, { term: '', results: [], index: 0 });
        editor.view.dispatch(editor.state.tr.setMeta(searchKey, true));
        return true;
      },
    };
  },
  addProseMirrorPlugins() {
    const ext = this;
    return [
      new Plugin({
        key: searchKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, old) {
            const s = ext.storage;
            if (!tr.docChanged && !tr.getMeta(searchKey)) return old.map(tr.mapping, tr.doc);
            if (tr.docChanged) s.results = findMatches(tr.doc, s.term, s.caseSensitive);
            return DecorationSet.create(
              tr.doc,
              s.results.map((r, i) =>
                Decoration.inline(r.from, r.to, { class: i === s.index ? 'search-match search-current' : 'search-match' })
              )
            );
          },
        },
        props: {
          decorations(state) {
            return searchKey.getState(state);
          },
        },
      }),
    ];
  },
});

export default SearchReplace;
