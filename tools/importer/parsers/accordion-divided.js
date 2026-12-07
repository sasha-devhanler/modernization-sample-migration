/* eslint-disable */
/* global WebImporter */

/**
 * Parser for accordion-divided (otrivin.co.in product page "How it works /
 * How to use / Product information").
 * Source: .accordion > .component-content > ul.accordion-container > li.accordion-slide
 * One row per slide: [title text (plain), panel content (paragraphs, lists, links)].
 * Accordion chrome (header, title link wrapper, content wrappers) is dropped.
 */
const CONTENT_SELECTOR = ':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, :scope > h6, '
  + ':scope > p, :scope > ul, :scope > ol, :scope > table, :scope > picture, :scope > img, :scope > blockquote';

export default function parse(element, { document }) {
  const cells = [];

  element.querySelectorAll('li.accordion-slide').forEach((slide) => {
    const titleEl = slide.querySelector('.accordion-title-text')
      || slide.querySelector('.accordion-title');
    const title = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : '';

    const panel = slide.querySelector('.accordion-content')
      || slide.querySelector('.accordion-content-wrapper');
    const content = [];
    if (panel) {
      const roots = [...panel.querySelectorAll('.richText-content')];
      if (roots.length) {
        roots.forEach((root) => {
          root.querySelectorAll(CONTENT_SELECTOR).forEach((el) => {
            if (el.textContent.trim() || el.querySelector('img') || el.matches('img, picture')) content.push(el);
          });
        });
      } else {
        // Fallback: any semantic content inside the panel
        panel.querySelectorAll('p, ul, ol, table, picture, img').forEach((el) => {
          if (el.parentElement.closest('p, ul, ol, table, picture')) return;
          if (el.textContent.trim() || el.querySelector('img') || el.matches('img, picture')) content.push(el);
        });
      }
    }

    if (!title && !content.length) return;
    cells.push([title, content.length ? content : '']);
  });

  const block = WebImporter.Blocks.createBlock(document, { name: 'accordion-divided', cells });
  element.replaceWith(block);
}
