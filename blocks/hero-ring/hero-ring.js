/**
 * hero-ring: full-bleed background photo with a circular ring graphic
 * framing the headline and CTA.
 * Row 1: background image. Row 2: optional ring image, heading, text, CTA.
 * Tolerates a single row (first picture becomes the background).
 */
export default function decorate(block) {
  const rows = [...block.children];
  const pictures = [...block.querySelectorAll('picture')];

  // background: a row whose only content is a picture, else the first picture
  let bgPicture = null;
  const bgRow = rows.find((row) => {
    const pic = row.querySelector('picture');
    return pic && row.textContent.trim() === '' && row.querySelectorAll('picture').length === 1;
  });
  if (bgRow) bgPicture = bgRow.querySelector('picture');
  else if (pictures.length) [bgPicture] = pictures;

  const background = document.createElement('div');
  background.className = 'hero-ring-background';
  if (bgPicture) background.append(bgPicture);

  const content = document.createElement('div');
  content.className = 'hero-ring-content';
  rows.forEach((row) => {
    [...row.children].forEach((cell) => {
      while (cell.firstChild) content.append(cell.firstChild);
    });
  });

  // ring graphic: any remaining picture inside the content
  const ringPicture = content.querySelector('picture');
  if (ringPicture) {
    const ring = document.createElement('div');
    ring.className = 'hero-ring-ring';
    const wrapperP = ringPicture.parentElement;
    ring.append(ringPicture);
    if (wrapperP && wrapperP !== content && wrapperP.tagName === 'P' && !wrapperP.textContent.trim() && !wrapperP.children.length) wrapperP.remove();
    content.prepend(ring);
  }

  // text group sits on top of the ring
  const text = document.createElement('div');
  text.className = 'hero-ring-text';
  [...content.childNodes].forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains('hero-ring-ring')) return;
    if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) {
      node.remove();
      return;
    }
    text.append(node);
  });
  content.append(text);

  // source renders the headline's closing full stop in the accent red
  const heading = text.querySelector('h1, h2');
  const walker = heading && document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  let lastText = null;
  while (walker && walker.nextNode()) {
    if (walker.currentNode.textContent.trim()) lastText = walker.currentNode;
  }
  if (lastText && /\.\s*$/.test(lastText.textContent)) {
    const value = lastText.textContent.replace(/\s+$/, '');
    lastText.textContent = value.slice(0, -1);
    const dot = document.createElement('span');
    dot.className = 'hero-ring-dot';
    dot.textContent = '.';
    lastText.after(dot);
  }

  if (!bgPicture) block.classList.add('hero-ring-no-background');
  block.replaceChildren(background, content);
}
