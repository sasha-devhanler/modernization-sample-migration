/*
 * Footer block
 * Reads all copy, links and images from the footer fragment (footer.plain.html)
 * and wraps the authored sections in layout shells. No content lives here.
 */

/**
 * Fetches the footer fragment. Metadata-independent dual fetch:
 * /content first (local preview), then the site root (DA / EDS).
 * @returns {Promise<HTMLElement|null>} container holding the fragment sections
 */
async function fetchFooterFragment() {
  let resp = await fetch('/content/footer.plain.html');
  if (!resp.ok) resp = await fetch('/footer.plain.html');
  if (!resp.ok) return null;
  const container = document.createElement('div');
  container.innerHTML = await resp.text();
  // resolve relative media against the fragment location
  const base = new URL(resp.url || '/footer.plain.html', window.location.href);
  container.querySelectorAll('img[src], source[srcset]').forEach((el) => {
    const attr = el.tagName === 'IMG' ? 'src' : 'srcset';
    const value = el.getAttribute(attr);
    if (value && !/^(https?:|data:|\/\/|\/)/i.test(value)) {
      el.setAttribute(attr, new URL(value, base).href);
    }
  });
  return container;
}

/**
 * Picks a layout role for an authored section based on what it contains.
 * @param {Element} section top-level fragment section
 * @param {boolean} isLast whether the section is the last one
 * @returns {string} role name
 */
function getSectionRole(section, isLast) {
  const hasList = !!section.querySelector('ul, ol');
  const hasImage = !!section.querySelector('img, picture');
  const hasText = [...section.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6')]
    .some((el) => el.textContent.trim());
  if (hasList) return 'links';
  if (hasImage && !hasText) return 'brand';
  if (isLast) return 'bottom';
  return 'info';
}

/**
 * Authored new-tab marker: a link whose href ends in "#_blank" opens in a new tab
 * (marker removed). All other links open in the same tab.
 * @param {Element} scope element containing links
 */
function decorateLinks(scope) {
  scope.querySelectorAll('a[href$="#_blank"]').forEach((a) => {
    a.setAttribute('href', a.getAttribute('href').slice(0, -'#_blank'.length));
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const fragment = await fetchFooterFragment();
  block.textContent = '';
  if (!fragment) return;

  const band = document.createElement('div');
  band.className = 'footer-band';
  const inner = document.createElement('div');
  inner.className = 'footer-inner';

  const sections = [...fragment.children].filter((el) => el.tagName === 'DIV');
  sections.forEach((section, i) => {
    const role = getSectionRole(section, i === sections.length - 1);
    section.className = `footer-section footer-${role}`;
    inner.append(section);
  });

  decorateLinks(inner);
  band.append(inner);
  block.append(band);
}
