/* eslint-disable */
/* global WebImporter */

/**
 * Parser for columns-media (otrivin.co.in "Blocked nose" section).
 * Source: .box.out-of-box-image.
 * One row: [h2 + paragraph(s) (keeps <sup>), genie illustration image].
 */
function resolveImg(img) {
  if (!img) return null;
  const src = img.getAttribute('src') || '';
  if (!src || /^data:/i.test(src)) {
    let real = img.getAttribute('data-src') || '';
    if (!real) {
      const container = img.closest('picture') || img.parentElement;
      const ns = container && container.querySelector('noscript');
      const m = ns && (ns.textContent || ns.innerHTML || '').match(/src=["']([^"']+)["']/i);
      if (m) [, real] = m;
    }
    if (real) img.setAttribute('src', real);
  }
  return img;
}

/**
 * Article shape: the instance is the photo component (.image.mb-first) and the
 * text column is its next sibling .richText (bold lead + list).
 * One row: [photo, text column content]. The sibling is removed once consumed.
 */
function parseArticle(element, document) {
  const img = resolveImg(element.querySelector('picture img') || element.querySelector('img'));

  let sibling = element.nextElementSibling;
  while (sibling && !sibling.matches('.richText')) {
    if (sibling.textContent.trim() || sibling.querySelector('img')) { sibling = null; break; }
    sibling = sibling.nextElementSibling;
  }
  const textRoot = sibling
    ? (sibling.querySelector('.richText-content') || sibling)
    : null;

  const textCell = [];
  if (textRoot) {
    textRoot.querySelectorAll(':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > p, :scope > ul, :scope > ol')
      .forEach((el) => {
        if (el.textContent.trim() || el.querySelector('img')) textCell.push(el);
      });
  }

  const cells = [[img || '', textCell.length ? textCell : '']];
  const block = WebImporter.Blocks.createBlock(document, { name: 'columns-media', cells });
  if (sibling) sibling.remove();
  element.replaceWith(block);
}

export default function parse(element, { document }) {
  if (element.matches('.image') && !element.querySelector('.richText')) {
    parseArticle(element, document);
    return;
  }

  const textRoot = element.querySelector('.richText .richText-content')
    || element.querySelector('.richText');

  const textCell = [];
  if (textRoot) {
    const h = textRoot.querySelector('h1, h2, h3');
    if (h) {
      const heading = document.createElement(h.tagName.toLowerCase());
      heading.textContent = h.textContent.replace(/\s+/g, ' ').trim();
      textCell.push(heading);
    }
    // Paragraphs are moved as-is so inline <sup> references survive
    textRoot.querySelectorAll(':scope > p, :scope > ul, :scope > ol').forEach((el) => {
      if (el.textContent.trim()) textCell.push(el);
    });
  }

  const img = resolveImg(element.querySelector('.image picture img')
    || element.querySelector('.image img'));

  const cells = [[textCell.length ? textCell : '', img || '']];

  const block = WebImporter.Blocks.createBlock(document, { name: 'columns-media', cells });
  element.replaceWith(block);
}
