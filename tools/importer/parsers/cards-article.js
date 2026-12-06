/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-article (otrivin.co.in related-content teasers).
 * Source: .container-teaser-bottom.
 * One row per .article-teaser: [linked thumbnail image, linked title].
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

export default function parse(element, { document }) {
  const cells = [];
  element.querySelectorAll('.article-teaser').forEach((teaser) => {
    const titleLink = teaser.querySelector('.richText-content a[href]');
    const imgLink = teaser.querySelector('.image a[href]');
    const href = (titleLink && titleLink.getAttribute('href'))
      || (imgLink && imgLink.getAttribute('href')) || '';
    const img = resolveImg(teaser.querySelector('.image img'));

    let imageCell = '';
    if (img) {
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.append(img);
        imageCell = a;
      } else {
        imageCell = img;
      }
    }

    let titleCell = '';
    const textEl = teaser.querySelector('.richText-content');
    const titleText = titleLink ? titleLink.textContent.replace(/\s+/g, ' ').trim()
      : (textEl ? textEl.textContent.replace(/\s+/g, ' ').trim() : '');
    if (titleText) {
      const p = document.createElement('p');
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = titleText;
        const t = titleLink && titleLink.getAttribute('title');
        if (t) a.title = t;
        p.append(a);
      } else {
        p.textContent = titleText;
      }
      titleCell = p;
    }

    if (imageCell || titleCell) cells.push([imageCell, titleCell]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-article', cells });
  element.replaceWith(block);
}
