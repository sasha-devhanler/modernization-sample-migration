/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-product (otrivin.co.in product range grid).
 * Source: .notIndexableBox. The element also contains the section intro
 * (h2 + paragraph in .richTextEnhanced.padding-xlarge-half-top.first), which is
 * kept as default content placed before the block.
 * One row per .product-teaser: [linked packshot image, linked title].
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
  // Intro default content (kept outside the block)
  const introRoot = element.querySelector('.richTextEnhanced.padding-xlarge-half-top.first .richText-content')
    || element.querySelector('.richTextEnhanced.padding-xlarge-half-top.first');
  const intro = [];
  if (introRoot) {
    const h = introRoot.querySelector('h1, h2, h3');
    if (h) {
      const heading = document.createElement(h.tagName.toLowerCase());
      heading.textContent = h.textContent.replace(/\s+/g, ' ').trim().replace(/\s+([.?!])$/, '$1');
      intro.push(heading);
    }
    introRoot.querySelectorAll(':scope > p').forEach((p) => {
      if (p.textContent.trim()) intro.push(p);
    });
  }

  const cells = [];
  element.querySelectorAll('.product-teaser').forEach((teaser) => {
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
    const titleText = titleLink ? titleLink.textContent.replace(/\s+/g, ' ').trim()
      : (teaser.querySelector('.richText-content') || { textContent: '' }).textContent.trim();
    if (titleText) {
      const p = document.createElement('p');
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = titleText;
        p.append(a);
      } else {
        p.textContent = titleText;
      }
      titleCell = p;
    }

    if (imageCell || titleCell) cells.push([imageCell, titleCell]);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-product', cells });
  if (intro.length) element.before(...intro);
  element.replaceWith(block);
}
