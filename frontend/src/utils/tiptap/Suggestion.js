import { Extension, Mark, getMarkRange } from '@tiptap/core';
import { Plugin, PluginKey, Selection } from '@tiptap/pm/state';
import { ySyncPluginKey } from 'y-prosemirror';
import { ReplaceStep, AddMarkStep, RemoveMarkStep } from '@tiptap/pm/transform';

// "Suggesting" mode: new text is marked as a suggested insertion, deleted text is
// kept and marked as a suggested deletion. Accept/Reject apply or discard them.

export const SuggestionInsert = Mark.create({
  name: 'suggestionInsert',
  inclusive: false,
  excludes: 'suggestionDelete',
  parseHTML: () => [{ tag: 'span.suggest-ins' }],
  renderHTML: () => ['span', { class: 'suggest-ins' }, 0],
});

export const SuggestionDelete = Mark.create({
  name: 'suggestionDelete',
  inclusive: false,
  excludes: 'suggestionInsert',
  parseHTML: () => [{ tag: 'span.suggest-del' }],
  renderHTML: () => ['span', { class: 'suggest-del' }, 0],
});

// Suggested inline formatting change; `old` = JSON of the marks before the change.
export const SuggestionFormat = Mark.create({
  name: 'suggestionFormat',
  inclusive: false,
  addAttributes: () => ({
    old: { default: '[]', parseHTML: (el) => el.getAttribute('data-old') || '[]', renderHTML: (a) => ({ 'data-old': a.old }) },
  }),
  parseHTML: () => [{ tag: 'span.suggest-fmt' }],
  renderHTML: ({ HTMLAttributes }) => ['span', { ...HTMLAttributes, class: 'suggest-fmt' }, 0],
});

const SUGGEST_MARKS = ['suggestionInsert', 'suggestionDelete', 'suggestionFormat'];
const BLOCKS = ['paragraph', 'heading'];
const blockState = (node) => {
  const { suggestOld, suggestSplit, ...attrs } = node.attrs;
  return JSON.stringify({ type: node.type.name, attrs });
};

// Undo an inline format suggestion on text nodes in [from, to).
const restoreMarks = (tr, from, to) => {
  const { schema } = tr.doc.type;
  const fmt = schema.marks.suggestionFormat;
  const jobs = [];
  tr.doc.nodesBetween(from, to, (node, pos) => {
    const m = node.isText && fmt.isInSet(node.marks);
    if (m) jobs.push([Math.max(pos, from), Math.min(pos + node.nodeSize, to), node.marks, m.attrs.old]);
  });
  jobs.forEach(([a, b, marks, old]) => {
    marks.forEach((mk) => { if (!SUGGEST_MARKS.includes(mk.type.name)) tr.removeMark(a, b, mk.type); });
    tr.removeMark(a, b, fmt);
    try { JSON.parse(old).forEach((j) => tr.addMark(a, b, schema.markFromJSON(j))); } catch { /* ignore */ }
  });
};

// Accept (keep=true) or reject a block (type/attrs) suggestion at pos.
const resolveBlock = (tr, pos, keep) => {
  const node = tr.doc.nodeAt(pos);
  if (!node) return;
  const { suggestOld, suggestSplit } = node.attrs;
  if (suggestOld) {
    let type = null; let attrs = { ...node.attrs, suggestOld: null };
    if (!keep) {
      try { const o = JSON.parse(suggestOld); type = tr.doc.type.schema.nodes[o.type] || null; attrs = { ...o.attrs, suggestOld: null, suggestSplit }; } catch { /* keep */ }
    }
    tr.setNodeMarkup(pos, type, attrs);
  }
  if (suggestSplit) {
    const cur = tr.doc.nodeAt(pos);
    if (keep) { tr.setNodeMarkup(pos, null, { ...cur.attrs, suggestSplit: null }); return; }
    // Reject a suggested line break: join this block back onto the previous textblock.
    const prev = Selection.findFrom(tr.doc.resolve(pos), -1, true);
    if (prev && prev.from < pos) tr.delete(prev.from, pos + 1);
    else tr.setNodeMarkup(pos, null, { ...cur.attrs, suggestSplit: null });
  }
};

// Resolve every suggestion in [from, to) (whole doc when called from accept/reject all).
const resolveRange = (tr, from, to, keep, withBlocks) => {
  const { schema } = tr.doc.type;
  const ins = schema.marks.suggestionInsert;
  const del = schema.marks.suggestionDelete;
  const fmt = schema.marks.suggestionFormat;
  const drop = keep ? del : ins;
  const unmark = keep ? ins : del;
  if (!keep) restoreMarks(tr, from, to);
  else tr.removeMark(from, to, fmt);
  const ranges = [];
  tr.doc.nodesBetween(from, to, (node, pos) => {
    if (node.isText && drop.isInSet(node.marks)) ranges.push([Math.max(pos, from), Math.min(pos + node.nodeSize, to)]);
  });
  tr.removeMark(from, to, unmark);
  ranges.reverse().forEach(([a, b]) => tr.delete(a, b));
  if (withBlocks) {
    const blocks = [];
    tr.doc.nodesBetween(0, tr.doc.content.size, (n, p) => { if (n.attrs?.suggestOld || n.attrs?.suggestSplit) blocks.push(p); });
    blocks.reverse().forEach((p) => resolveBlock(tr, p, keep));
  }
};

// Which suggestion is under the cursor? → { kind, from, to } or null.
export const getSuggestionAt = (state) => {
  const { $from } = state.selection;
  const marks = [...($from.nodeAfter?.marks || []), ...($from.nodeBefore?.marks || [])];
  for (const name of SUGGEST_MARKS) {
    const type = state.schema.marks[name];
    if (!marks.some((m) => m.type === type)) continue;
    const range = getMarkRange($from, type)
      || ($from.nodeBefore && getMarkRange(state.doc.resolve($from.pos - 1), type));
    if (range) return { kind: name, ...range };
  }
  for (let d = $from.depth; d > 0; d -= 1) {
    const a = $from.node(d).attrs || {};
    if (a.suggestOld || a.suggestSplit) return { kind: a.suggestOld ? 'block' : 'split', pos: $from.before(d) };
  }
  return null;
};

const key = new PluginKey('suggestion');
const SKIP = 'suggestion-skip';

// Mark [from, to) as deleted; text that is itself a pending insertion is really removed.
const markDeleted = (tr, from, to) => {
  const { schema } = tr.doc.type;
  const ins = schema.marks.suggestionInsert;
  const del = schema.marks.suggestionDelete;
  const toRemove = [];
  tr.doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isText) return;
    const start = Math.max(pos, from);
    const end = Math.min(pos + node.nodeSize, to);
    if (ins.isInSet(node.marks)) toRemove.push([start, end]);
    else tr.addMark(start, end, del.create());
  });
  toRemove.reverse().forEach(([a, b]) => tr.delete(a, b));
  return tr;
};

const Suggestion = Extension.create({
  name: 'suggestion',
  addStorage() {
    return { enabled: false };
  },
  addCommands() {
    const all = (keep) => ({ state, dispatch }) => {
      const tr = state.tr.setMeta(SKIP, true);
      resolveRange(tr, 0, state.doc.content.size, keep, true);
      if (dispatch) dispatch(tr);
      return true;
    };
    const one = (keep) => ({ state, dispatch }) => {
      const hit = getSuggestionAt(state);
      if (!hit) return false;
      const tr = state.tr.setMeta(SKIP, true);
      if (hit.kind === 'block' || hit.kind === 'split') resolveBlock(tr, hit.pos, keep);
      else resolveRange(tr, hit.from, hit.to, keep, false);
      if (dispatch) dispatch(tr);
      return true;
    };
    return {
      setSuggesting: (enabled) => ({ editor }) => {
        editor.storage.suggestion.enabled = enabled;
        return true;
      },
      acceptAllSuggestions: () => all(true),
      rejectAllSuggestions: () => all(false),
      acceptSuggestion: () => one(true),
      rejectSuggestion: () => one(false),
    };
  },
  addGlobalAttributes() {
    return [{
      types: BLOCKS,
      attributes: {
        suggestOld: {
          default: null,
          parseHTML: (el) => el.getAttribute('data-suggest-old'),
          renderHTML: (a) => (a.suggestOld ? { 'data-suggest-old': a.suggestOld } : {}),
          keepOnSplit: false,
        },
        // Block created by Enter while suggesting (a suggested line break).
        suggestSplit: {
          default: null,
          parseHTML: (el) => (el.getAttribute('data-suggest-split') ? true : null),
          renderHTML: (a) => (a.suggestSplit ? { 'data-suggest-split': 'true' } : {}),
          keepOnSplit: false,
        },
      },
    }];
  },
  addProseMirrorPlugins() {
    const storage = this.storage;
    return [
      new Plugin({
        key,
        props: {
          // Backspace/Delete/cut over normal text become "suggested deletions".
          handleKeyDown(view, event) {
            if (!storage.enabled || !view.editable) return false;
            if (event.key !== 'Backspace' && event.key !== 'Delete') return false;
            const { state } = view;
            const { selection } = state;
            let { from, to } = selection;
            if (selection.empty) {
              const $pos = selection.$from;
              if (event.key === 'Backspace') {
                if ($pos.parentOffset === 0) return false; // joining blocks: allow
                from -= 1;
              } else {
                if ($pos.parentOffset === $pos.parent.content.size) return false;
                to += 1;
              }
            }
            const tr = markDeleted(state.tr.setMeta(SKIP, true), from, to);
            const cursor = event.key === 'Backspace' ? tr.mapping.map(from) : tr.mapping.map(to);
            tr.setSelection(state.selection.constructor.near(tr.doc.resolve(cursor)));
            view.dispatch(tr);
            return true;
          },
          handleDOMEvents: {
            cut(view, event) {
              if (!storage.enabled || view.state.selection.empty) return false;
              const { from, to } = view.state.selection;
              event.clipboardData?.setData('text/plain', view.state.doc.textBetween(from, to, '\n'));
              event.preventDefault();
              view.dispatch(markDeleted(view.state.tr.setMeta(SKIP, true), from, to));
              return true;
            },
          },
        },
        // Any other inserted content (typing, paste, drop) is tagged as a suggested insertion.
        appendTransaction(transactions, oldState, newState) {
          if (!storage.enabled) return null;
          const ins = newState.schema.marks.suggestionInsert;
          const del = newState.schema.marks.suggestionDelete;
          const fmt = newState.schema.marks.suggestionFormat;
          const ranges = [];
          const fmtRanges = [];
          const blockOld = new Map();
          const splits = [];
          transactions.forEach((tr) => {
            if (!tr.docChanged || tr.getMeta(SKIP) || tr.getMeta(ySyncPluginKey)?.isChangeOrigin) return; // remote changes are not mine
            tr.steps.forEach((step, i) => {
              const before = tr.docs[i];
              const later = tr.mapping.slice(i);
              // Inline formatting change → remember the marks the text had before.
              if (step instanceof AddMarkStep || step instanceof RemoveMarkStep) {
                if (SUGGEST_MARKS.includes(step.mark.type.name) || step.mark.type.name === 'comment') return;
                before.nodesBetween(step.from, step.to, (node, pos) => {
                  if (!node.isText || ins.isInSet(node.marks) || fmt.isInSet(node.marks)) return;
                  const a = Math.max(pos, step.from); const b = Math.min(pos + node.nodeSize, step.to);
                  const old = JSON.stringify(node.marks.filter((m) => !SUGGEST_MARKS.includes(m.type.name)).map((m) => m.toJSON()));
                  fmtRanges.push([later.map(a, 1), later.map(b, -1), old]);
                });
                return;
              }
              // Block type/attribute change (heading, alignment, spacing, indent).
              if (!(step instanceof ReplaceStep) || !step.slice.content.textBetween(0, step.slice.content.size, '', '')) {
                const f = step.from ?? step.pos; const t = step.to ?? (f + 1);
                if (f == null) return;
                before.nodesBetween(f, Math.min(t, before.content.size), (node, pos) => {
                  if (!BLOCKS.includes(node.type.name)) return;
                  const p = later.map(pos, 1);
                  if (!blockOld.has(p)) blockOld.set(p, node.attrs.suggestOld || blockState(node));
                  return false;
                });
                if (!(step instanceof ReplaceStep)) return;
                // Enter: a text-less replace that opens a new block → mark that block.
                if (step.from === step.to && step.slice.openStart > 0 && step.slice.content.childCount > 1) {
                  splits.push(tr.mapping.slice(i + 1).map(step.from + step.slice.size, 1));
                }
                return;
              }
              if (!(step instanceof ReplaceStep) || !step.slice.size) return;
              if (!step.slice.content.textBetween(0, step.slice.content.size, '', '')) return;
              const after = tr.mapping.slice(i + 1);
              const start = after.map(step.from, -1);
              const end = after.map(step.from + step.slice.size, 1);
              ranges.push([start, end]);
            });
          });
          if (!ranges.length && !fmtRanges.length && !blockOld.size && !splits.length) return null;
          const tr = newState.tr.setMeta(SKIP, true);
          const size = tr.doc.content.size;
          fmtRanges.forEach(([a, b, old]) => { if (b > a && b <= size) tr.addMark(a, b, fmt.create({ old })); });
          splits.forEach((p) => {
            if (p > size) return;
            const $p = tr.doc.resolve(p);
            if (!$p.parent.isTextblock || !$p.depth) return;
            const at = $p.before($p.depth);
            tr.setNodeMarkup(at, null, { ...$p.parent.attrs, suggestSplit: true });
          });
          blockOld.forEach((old, p) => {
            const node = tr.doc.nodeAt(p);
            if (!node || !BLOCKS.includes(node.type.name)) return;
            const same = blockState(node) === old;
            if (same && node.attrs.suggestOld) tr.setNodeMarkup(p, null, { ...node.attrs, suggestOld: null });
            else if (!same && node.attrs.suggestOld !== old) tr.setNodeMarkup(p, null, { ...node.attrs, suggestOld: old });
          });
          ranges.forEach(([a, b]) => {
            const from = Math.max(0, Math.min(a, tr.doc.content.size));
            const to = Math.max(from, Math.min(b, tr.doc.content.size));
            tr.removeMark(from, to, del);
            tr.addMark(from, to, ins.create());
          });
          return tr;
        },
      }),
    ];
  },
});

export default Suggestion;
