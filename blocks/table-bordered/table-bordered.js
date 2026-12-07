/*
 * Table Bordered Block
 * Data table with a header row and a border on every cell.
 * Based on https://www.aem.live/developer/block-collection/table
 */

/**
 * Turns the authored rows into a semantic table. The first row is the header row.
 * @param {Element} block
 */
export default async function decorate(block) {
  const rows = [...block.children].filter((row) => row.children.length);
  if (!rows.length) return;

  const columnCount = Math.max(...rows.map((row) => row.children.length));
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');

  rows.forEach((row, i) => {
    const isHeader = i === 0;
    const tr = document.createElement('tr');
    const cells = [...row.children];

    cells.forEach((cell, j) => {
      const td = document.createElement(isHeader ? 'th' : 'td');
      if (isHeader) td.setAttribute('scope', 'col');
      // A short row spans the remaining columns so the grid stays intact.
      if (j === cells.length - 1 && cells.length < columnCount) {
        td.colSpan = columnCount - cells.length + 1;
      }
      td.append(...cell.childNodes);
      tr.append(td);
    });

    if (isHeader) thead.append(tr);
    else tbody.append(tr);
  });

  table.append(thead, tbody);
  block.replaceChildren(table);
}
