/* eslint-disable */
/* global WebImporter */

/**
 * Parser for table-bordered (otrivin.co.in article data table).
 * Source: .container-inner-narrow table.
 * One block row per <tr>; the first row is the header row
 * (Length of time with symptoms | Type of sinusitis).
 *
 * Source cells are padded with &nbsp; indents and manual <br> line wraps
 * (layout hacks, not content), and contain empty <strong> leftovers. Those are
 * dropped; inline formatting such as <strong>, <em>, <a>, <sup> is kept.
 */
function cleanCell(td, document) {
  const holder = document.createElement('div');
  // Unwrap <p> wrappers so the cell holds inline content (multiple <p> join with a space)
  const paras = [...td.children].filter((c) => c.tagName === 'P');
  if (paras.length && paras.length === td.children.length) {
    paras.forEach((p, i) => {
      if (i) holder.append(' ');
      holder.append(...p.childNodes);
    });
  } else {
    holder.append(...td.childNodes);
  }

  // Manual line wraps become spaces
  holder.querySelectorAll('br').forEach((br) => br.replaceWith(' '));

  // Normalise &nbsp; padding and whitespace runs in text nodes
  const walker = document.createTreeWalker(holder, 4 /* SHOW_TEXT */);
  const texts = [];
  let n = walker.nextNode();
  while (n) { texts.push(n); n = walker.nextNode(); }
  texts.forEach((t) => { t.nodeValue = t.nodeValue.replace(/[\s ]+/g, ' '); });

  // Drop empty inline wrappers (e.g. trailing <strong> </strong>)
  holder.querySelectorAll('strong, b, em, i, span, u').forEach((el) => {
    if (!el.textContent.trim() && !el.querySelector('img, picture, a')) el.remove();
  });
  // Unwrap remaining non-semantic <span>s
  holder.querySelectorAll('span').forEach((s) => s.replaceWith(...s.childNodes));
  holder.normalize();

  // Trim leading/trailing whitespace of the cell and of inline wrappers
  const trimEdges = (el) => {
    const first = el.firstChild;
    if (first && first.nodeType === 3) {
      first.nodeValue = first.nodeValue.replace(/^\s+/, '');
      if (!first.nodeValue) first.remove();
    }
    const last = el.lastChild;
    if (last && last.nodeType === 3) {
      last.nodeValue = last.nodeValue.replace(/\s+$/, '');
      if (!last.nodeValue) last.remove();
    }
  };
  holder.querySelectorAll('strong, b, em, i').forEach(trimEdges);
  trimEdges(holder);
  trimEdges(holder);

  const nodes = [...holder.childNodes];
  return nodes.length ? nodes : '';
}

export default function parse(element, { document }) {
  const table = element.tagName === 'TABLE' ? element : element.querySelector('table');
  const rows = table ? [...table.querySelectorAll(':scope > thead > tr, :scope > tbody > tr, :scope > tr')] : [];

  const cells = [];
  let columnCount = 0;
  rows.forEach((tr) => {
    const row = [...tr.children]
      .filter((c) => c.tagName === 'TD' || c.tagName === 'TH')
      .map((c) => cleanCell(c, document));
    if (row.some((c) => c !== '')) {
      cells.push(row);
      columnCount = Math.max(columnCount, row.length);
    }
  });
  // Pad short rows so the block table stays rectangular
  cells.forEach((row) => { while (row.length < columnCount) row.push(''); });

  const block = WebImporter.Blocks.createBlock(document, { name: 'table-bordered', cells });
  element.replaceWith(block);
}
