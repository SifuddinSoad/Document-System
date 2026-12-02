import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

// Google-Docs-like pages. The page (<article>) is painted as a stack of sheets (see
// RichTextEditor.module.css); a top-level block that would cross the bottom margin of a
// sheet gets padding-top (a node decoration) so it starts on the next sheet.
// Purely visual: nothing is added to the document, so HTML/export/Yjs are unaffected.
export const PAGE_HEIGHT = 1056; // US Letter at 96dpi
export const PAGE_GAP = 20;
const PITCH = PAGE_HEIGHT + PAGE_GAP;

const key = new PluginKey('pagination');

const Pagination = Extension.create({
  name: 'pagination',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key,
        state: {
          init: () => ({ breaks: new Map(), set: DecorationSet.empty }),
          apply(tr, value, _old, state) {
            const next = tr.getMeta(key);
            if (next) {
              const decos = [...next].map(([pos, pad]) => {
                const node = state.doc.nodeAt(pos);
                return node && Decoration.node(pos, pos + node.nodeSize, { class: 'page-break-before', style: `padding-top:${pad}px` });
              }).filter(Boolean);
              return { breaks: next, set: DecorationSet.create(state.doc, decos) };
            }
            if (!tr.docChanged) return value;
            // Keep old breaks (mapped) until the next measurement replaces them.
            const breaks = new Map();
            value.breaks.forEach((pad, pos) => {
              const r = tr.mapping.mapResult(pos, 1);
              if (!r.deleted) breaks.set(r.pos, pad);
            });
            return { breaks, set: value.set.map(tr.mapping, tr.doc) };
          },
        },
        props: { decorations: (state) => key.getState(state).set },
        view(view) {
          let frame = 0;
          const measure = () => {
            frame = 0;
            if (view.isDestroyed) return;
            const page = view.dom.closest('article');
            if (!page) return;
            const padTop = parseFloat(getComputedStyle(page).paddingTop) || 0;
            const padBottom = parseFloat(getComputedStyle(page).paddingBottom) || 0;
            const paged = getComputedStyle(page).getPropertyValue('--paged').trim() === '1'; // off on small screens
            const current = key.getState(view.state).breaks;
            const next = new Map();
            let shift = 0; // extra space added above the current block by new breaks
            let removed = 0; // old break padding above the current block
            let bottom = 0;
            view.state.doc.forEach((node, pos) => {
              const el = view.nodeDOM(pos);
              if (!(el instanceof HTMLElement)) return;
              const oldPad = current.get(pos) || 0;
              const top = el.offsetTop - removed; // natural top, without any break padding
              const height = el.offsetHeight - oldPad;
              removed += oldPad;
              const y = padTop + top + shift; // in page coordinates
              const sheet = Math.floor(y / PITCH);
              const limit = sheet * PITCH + PAGE_HEIGHT - padBottom;
              const sheetTop = sheet * PITCH + padTop;
              if (paged && y + height > limit && y > sheetTop + 1 && height <= PAGE_HEIGHT - padTop - padBottom) {
                const pad = Math.round((sheet + 1) * PITCH + padTop - y);
                next.set(pos, pad);
                shift += pad;
              }
              bottom = y + (next.get(pos) || 0) + height;
            });
            const sheets = paged ? Math.max(1, Math.ceil((bottom + padBottom) / PITCH)) : 1;
            page.style.minHeight = paged ? `${sheets * PITCH - PAGE_GAP}px` : '';
            const same = next.size === current.size && [...next].every(([p, v]) => Math.abs((current.get(p) ?? -99) - v) <= 1);
            if (!same) view.dispatch(view.state.tr.setMeta(key, next).setMeta('addToHistory', false));
          };
          const schedule = () => { if (!frame) frame = setTimeout(measure, 60); };
          const onLoad = (e) => { if (e.target.tagName === 'IMG') schedule(); };
          view.dom.addEventListener('load', onLoad, true);
          window.addEventListener('resize', schedule);
          schedule();
          return {
            update: schedule,
            destroy() {
              if (frame) clearTimeout(frame);
              view.dom.removeEventListener('load', onLoad, true);
              window.removeEventListener('resize', schedule);
            },
          };
        },
      }),
    ];
  },
});

export default Pagination;
