/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-ring (otrivin.co.in home hero).
 * Source: .carousel.carousel-image-ring (one-slide slick carousel; nav removed by cleanup).
 * Row 1: background photo.
 * Row 2: ring image, H1 "Otrivin helps you breathe your best.", "Explore" CTA (/products/).
 *
 * The ring graphic is a CSS background on the .container-circle rich text on the
 * live site, so it is read from computed style when available, with the known
 * source asset as fallback.
 */
const RING_FALLBACK = 'https://a-cf65.ch-static.com/content/dam/cf-consumer-healthcare/otrivin-v3/es_ES/products/otv-307/otv-es-new-circle-color-hp.png';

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

function cssBackgroundUrl(el) {
  if (!el || typeof window === 'undefined' || !window.getComputedStyle) return '';
  const nodes = [el, ...el.querySelectorAll('*')];
  for (let i = 0; i < nodes.length; i += 1) {
    for (const pseudo of [null, '::before', '::after']) {
      try {
        const bg = window.getComputedStyle(nodes[i], pseudo).backgroundImage || '';
        const m = bg.match(/url\(["']?([^"')]+)["']?\)/i);
        if (m && /circle/i.test(m[1])) return m[1];
      } catch (e) {
        // ignore
      }
    }
  }
  return '';
}

export default function parse(element, { document }) {
  const slide = element.querySelector('.carousel-slide') || element;

  // Background photo: the switchable image component of the slide
  const bgImg = resolveImg(slide.querySelector('.image.switchable-image picture img')
    || slide.querySelector('.image picture img, .image img'));

  // Ring graphic + text live in the circle rich text component
  const circle = slide.querySelector('.richTextHyperlinkedImage.container-circle')
    || slide.querySelector('.richTextEnhanced');
  const textRoot = circle ? (circle.querySelector('.richText-content') || circle) : slide;

  let ringImg = null;
  if (circle) {
    ringImg = [...circle.querySelectorAll('img')].find((img) => !textRoot.contains(img) || textRoot === circle) || null;
  }
  if (!ringImg) {
    ringImg = document.createElement('img');
    ringImg.src = cssBackgroundUrl(circle) || RING_FALLBACK;
    ringImg.alt = '';
  }

  const heading = textRoot.querySelector('h1, h2');
  const ctaLinks = [...textRoot.querySelectorAll('p a[href]')];

  const cells = [];
  cells.push([bgImg || '']);

  const content = [ringImg];
  if (heading) {
    const h1 = document.createElement('h1');
    h1.textContent = heading.textContent.replace(/\s+/g, ' ').trim();
    content.push(h1);
  }
  ctaLinks.forEach((a) => {
    const p = document.createElement('p');
    const link = document.createElement('a');
    link.href = a.getAttribute('href');
    link.textContent = a.textContent.trim();
    // Source CTAs styled as buttons (span.button-primary) become bold links,
    // which EDS decorates as primary buttons.
    if (a.querySelector('.button-primary') || a.closest('strong')) {
      const strong = document.createElement('strong');
      strong.append(link);
      p.append(strong);
    } else {
      p.append(link);
    }
    content.push(p);
  });
  cells.push([content]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-ring', cells });
  element.replaceWith(block);
}
