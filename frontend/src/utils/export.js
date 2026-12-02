import TurndownService from 'turndown';

const safeName = (title) => (title || 'document').replace(/[\/:*?"<>|]+/g, '').trim().slice(0, 100) || 'document';

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Final text: drop suggested deletions, keep suggested insertions.
const finalHtml = (html) => {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  tmp.querySelectorAll('.suggest-del').forEach((el) => el.remove());
  tmp.querySelectorAll('.suggest-ins').forEach((el) => el.replaceWith(...el.childNodes));
  return tmp.innerHTML;
};

const turndown = () => {
  const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced' });
  td.addRule('taskItem', {
    filter: (node) => node.nodeName === 'LI' && node.getAttribute('data-type') === 'taskItem',
    replacement: (content, node) => `- [${node.getAttribute('data-checked') === 'true' ? 'x' : ' '}] ${content.trim()}\n`,
  });
  td.addRule('strike', { filter: ['s', 'del', 'strike'], replacement: (c) => `~~${c}~~` });
  td.addRule('underline', { filter: ['u'], replacement: (c) => `<u>${c}</u>` });
  return td;
};

export const exportDocument = (format, { title, html, text }) => {
  const name = safeName(title);
  const content = finalHtml(html);
  if (format === 'txt') {
    downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), `${name}.txt`);
  } else if (format === 'md') {
    downloadBlob(new Blob([turndown().turndown(content)], { type: 'text/markdown;charset=utf-8' }), `${name}.md`);
  } else if (format === 'html') {
    const page = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${title}</title>\n<style>body{font-family:Inter,Arial,sans-serif;max-width:816px;margin:40px auto;line-height:1.6;color:#1f2328}</style>\n</head>\n<body>\n${content}\n</body>\n</html>\n`;
    downloadBlob(new Blob([page], { type: 'text/html;charset=utf-8' }), `${name}.html`);
  }
};

// Real .pdf file download (html2pdf.js, loaded on demand).
export async function exportPdf({ title, html }) {
  const { default: html2pdf } = await import('html2pdf.js');
  const el = document.createElement('div');
  el.className = 'pdf-export';
  el.style.cssText = 'width:680px;padding:0;font-family:Arial,sans-serif;font-size:11pt;line-height:1.5;color:#000;';
  el.innerHTML = finalHtml(html);
  await html2pdf()
    .set({
      margin: [18, 18, 18, 18],
      filename: `${safeName(title)}.pdf`,
      image: { type: 'jpeg', quality: 0.95 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] },
    })
    .from(el)
    .save();
}
