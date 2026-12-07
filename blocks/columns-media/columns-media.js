/**
 * columns-media: side-by-side text and illustration.
 * Each row = one set of columns; a cell holding only a picture is the media column.
 */
export default function decorate(block) {
  const firstRow = block.firstElementChild;
  const cols = firstRow ? [...firstRow.children] : [];
  if (cols.length) block.classList.add(`columns-media-${cols.length}-cols`);

  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      if (pic && col.textContent.trim() === '') {
        col.classList.add('columns-media-img-col');
      } else {
        col.classList.add('columns-media-text-col');
      }
    });
  });

  // authored photo-first order (article pages) gets its own layout
  if (cols[0] && cols[0].classList.contains('columns-media-img-col')) {
    block.classList.add('columns-media-image-first');
  }

  // product hero (product pages): the text column carries the page h1
  if (block.querySelector('.columns-media-text-col h1')) {
    block.classList.add('columns-media-product');
  }

  // source renders the headline's trailing "?" (or an h1's trailing ".") in the accent red
  const heading = block.querySelector('.columns-media-text-col h2, .columns-media-text-col h1');
  const walker = heading && document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  let lastText = null;
  while (walker && walker.nextNode()) {
    if (walker.currentNode.textContent.trim()) lastText = walker.currentNode;
  }
  const accentRe = heading && heading.tagName === 'H1' ? /[?.]\s*$/ : /\?\s*$/;
  if (lastText && accentRe.test(lastText.textContent)) {
    const value = lastText.textContent.replace(/\s+$/, '');
    lastText.textContent = value.slice(0, -1);
    const accent = document.createElement('span');
    accent.className = 'columns-media-accent';
    accent.textContent = value.slice(-1);
    lastText.after(accent);
  }
}
