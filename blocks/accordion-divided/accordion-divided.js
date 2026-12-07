/*
 * Accordion Divided Block
 * Full-width collapsible rows separated by dividers.
 * Row: cell 1 = title, cell 2 = panel content.
 * Each item toggles independently; the first item starts open.
 */

const BLOCK_TAGS = new Set([
  'P', 'DIV', 'UL', 'OL', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'TABLE', 'BLOCKQUOTE', 'PRE', 'PICTURE', 'HR',
]);

/**
 * Authors often put bare text (and inline links) straight into the panel cell.
 * Group runs of inline nodes into paragraphs so the panel text gets
 * consistent paragraph spacing.
 * @param {HTMLElement} container panel body
 */
function wrapInlineContent(container) {
  let para = null;
  [...container.childNodes].forEach((node) => {
    const isBlock = node.nodeType === Node.ELEMENT_NODE && BLOCK_TAGS.has(node.tagName);
    const isBlankText = node.nodeType === Node.TEXT_NODE && !node.textContent.trim();
    if (isBlock) {
      para = null;
      return;
    }
    if (!para) {
      if (isBlankText) return;
      para = document.createElement('p');
      node.before(para);
    }
    para.append(node);
  });
}

export default function decorate(block) {
  const rows = [...block.children];
  let first = true;
  rows.forEach((row) => {
    const cells = [...row.children];
    if (!cells.length) {
      row.remove();
      return;
    }

    const [label, ...rest] = cells;

    const summary = document.createElement('summary');
    summary.className = 'accordion-divided-item-label';
    const title = document.createElement('span');
    title.className = 'accordion-divided-item-title';
    title.append(...label.childNodes);
    summary.append(title);

    // panel content: cell 2, plus any extra authored cells
    const body = document.createElement('div');
    body.className = 'accordion-divided-item-body';
    rest.forEach((cell) => body.append(...cell.childNodes));
    wrapInlineContent(body);

    const details = document.createElement('details');
    details.className = 'accordion-divided-item';
    if (first) {
      details.open = true;
      first = false;
    }
    details.append(summary, body);
    row.replaceWith(details);
  });
}
