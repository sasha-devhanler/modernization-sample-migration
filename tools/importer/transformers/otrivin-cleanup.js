/* eslint-disable */
/* global WebImporter */

/**
 * Cleanup transformer for otrivin.co.in (AEM 6 / zg platform).
 *
 * beforeTransform: resolves lazy-loaded images and removes chrome that would
 * otherwise interfere with block matching (header, footer, widgets, carousel nav,
 * IE conditional comments, empty anchor ids).
 * afterTransform: final cleanup of residual non-authorable elements and
 * tracking attributes. HTML comments are NOT touched here (XWalk field hints).
 */

const LAZY_PLACEHOLDER = /^data:image\/(gif|svg\+xml|png);base64,/i;

function firstFromSrcset(srcset) {
  if (!srcset) return '';
  const first = srcset.split(',')[0].trim();
  return first.split(/\s+/)[0] || '';
}

function resolveLazyImages(element) {
  element.querySelectorAll('img').forEach((img) => {
    const current = img.getAttribute('src') || '';
    const hasRealSrc = current && !LAZY_PLACEHOLDER.test(current);

    let resolved = img.getAttribute('data-src')
      || firstFromSrcset(img.getAttribute('data-srcset'))
      || img.getAttribute('data-original')
      || '';

    // <picture><source data-srcset|srcset> fallback
    if (!resolved) {
      const picture = img.closest('picture');
      if (picture) {
        const sources = [...picture.querySelectorAll('source')];
        for (let i = 0; i < sources.length && !resolved; i += 1) {
          resolved = firstFromSrcset(sources[i].getAttribute('data-srcset'))
            || firstFromSrcset(sources[i].getAttribute('srcset'));
        }
      }
    }

    // <noscript><img src></noscript> sibling fallback (zg lazyload pattern)
    if (!resolved) {
      const container = img.closest('picture') || img.parentElement;
      const noscript = container && container.querySelector('noscript');
      if (noscript) {
        const match = (noscript.textContent || noscript.innerHTML || '').match(/src=["']([^"']+)["']/i);
        if (match) [, resolved] = match;
      }
    }

    if (resolved && !hasRealSrc) img.setAttribute('src', resolved);
    img.removeAttribute('data-src');
    img.removeAttribute('data-srcset');
    if (img.classList.contains('lazyload')) img.classList.remove('lazyload');
  });

  // noscript duplicates are no longer needed once src is resolved
  element.querySelectorAll('noscript').forEach((n) => n.remove());
}

function removeComments(element, test) {
  const doc = element.ownerDocument || document;
  const walker = doc.createTreeWalker(element, 128 /* NodeFilter.SHOW_COMMENT */);
  const toRemove = [];
  let node = walker.nextNode();
  while (node) {
    if (test(node.nodeValue || '')) toRemove.push(node);
    node = walker.nextNode();
  }
  toRemove.forEach((c) => c.remove());
}

function stripLeadingNbsp(cell) {
  const doc = cell.ownerDocument || document;
  // SHOW_ELEMENT (1) | SHOW_TEXT (4)
  const walker = doc.createTreeWalker(cell, 1 | 4);
  let lineStart = true;
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === 1) {
      if (node.tagName === 'BR' || node.tagName === 'P') lineStart = true;
    } else if (lineStart) {
      const text = node.nodeValue || '';
      const stripped = text.replace(/^[\s ]+/, '');
      if (stripped !== text) node.nodeValue = stripped;
      if (stripped) lineStart = false;
    }
    node = walker.nextNode();
  }
}

export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    // Resolve lazy images first, while noscript/source fallbacks still exist
    resolveLazyImages(element);

    // IE conditional comments (<!--[if IE 9]><video ...><![endif]-->)
    removeComments(element, (text) => /^\s*\[if\b|<!\[endif\]|\[endif\]/i.test(text));
    // Hidden IE9 <video> wrappers that may have been parsed as elements
    element.querySelectorAll('picture video').forEach((v) => {
      while (v.firstChild) v.parentNode.insertBefore(v.firstChild, v);
      v.remove();
    });

    WebImporter.DOMUtils.remove(element, [
      // site chrome
      '#header',
      '#footer',
      '.breadcrumbs',
      // UserWay accessibility widget
      '.uw-sl',
      '.uwy',
      '.userway_buttons_wrapper',
      'iframe.uwif',
      '[class*="userway"]',
      // cookie / consent banners and popups
      '#onetrust-consent-sdk',
      '#onetrust-banner-sdk',
      '.optanon-alert-box-wrapper',
      '[id*="cookie-banner"]',
      '[class*="cookie-banner"]',
      '[class*="cookie-consent"]',
      '.buy-now-popup',
      '#buy-header-popup',
      // carousel navigation (non-authorable)
      'ul.carousel-nav',
      // references "Show all" / "Close references" toggle controls (article);
      // all <li> references are kept as content
      '.richTextEnhanced.references p.references-show-all',
      '.richTextEnhanced.references p.references-hide',
      // tracking
      'iframe#universal_pixel_mnucaez',
      'iframe[src*="doubleclick.net"]',
      'iframe[src*="adsrvr.org"]',
      'iframe[src*="googletagmanager"]',
      'img[src*="google.com/pagead"]',
      'img[src*="adservice.google"]',
      'img[src*="facebook.com/tr"]',
      '.analytics-image-tracking',
      '.analytics-breadcrumbs-tracking',
      // non-content
      'script',
      'style',
      'link',
      'noscript',
    ]);

    // Source button links (<a><span class="button-primary">…</span></a>) become
    // bold links so EDS decorates them as primary buttons.
    element.querySelectorAll('a[href]').forEach((a) => {
      if (!a.querySelector('.button-primary') || a.closest('strong')) return;
      const strong = a.ownerDocument.createElement('strong');
      a.replaceWith(strong);
      strong.append(a);
    });
    // Inverse pattern (<span class="button-primary"><a>…</a></span>, article
    // "Go to products page"): replace the span with <strong> around the link.
    element.querySelectorAll('span.button-primary').forEach((span) => {
      if (!span.querySelector('a[href]') || span.closest('strong')) return;
      const strong = span.ownerDocument.createElement('strong');
      while (span.firstChild) strong.append(span.firstChild);
      span.replaceWith(strong);
    });

    // Strip leading &nbsp; padding in table cells (cell start and after <br>)
    element.querySelectorAll('td, th').forEach(stripLeadingNbsp);

    // Empty anchor id markers (<a id="01474116776"></a>)
    element.querySelectorAll('a[id]:not([href])').forEach((a) => {
      if (!a.textContent.trim() && !a.querySelector('img, picture, svg')) a.remove();
    });
  }

  if (hookName === 'afterTransform') {
    WebImporter.DOMUtils.remove(element, [
      'iframe',
      'noscript',
      'script',
      'style',
      'link',
      'source:not([srcset]):not([src])',
    ]);

    // Strip tracking / platform attributes
    element.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach(({ name }) => {
        if (
          name.startsWith('data-uw')
          || name.startsWith('data-analytics')
          || name.startsWith('data-track')
          || name === 'data-path-id'
          || name === 'data-theme-path'
          || name === 'onclick'
        ) {
          el.removeAttribute(name);
        }
      });
    });
  }
}
