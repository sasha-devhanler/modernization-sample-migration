/*
 * Header block
 * Reads all copy, links and images from the nav fragment (nav.plain.html) and
 * builds the interactive chrome (dropdowns, CTA dialog, search form, hamburger).
 */

// media query match that indicates desktop width
const isDesktop = window.matchMedia('(width >= 900px)');

// fragment sections, in authoring order
const SECTION_NAMES = ['brand', 'sections', 'tools', 'search', 'utility'];

/**
 * Fetches the nav fragment. Metadata-independent dual fetch:
 * /content first (local preview), then the site root (DA / EDS).
 * @returns {Promise<HTMLElement|null>} container holding the fragment sections
 */
async function fetchNavFragment() {
  let resp = await fetch('/content/nav.plain.html');
  if (!resp.ok) resp = await fetch('/nav.plain.html');
  if (!resp.ok) return null;
  const container = document.createElement('div');
  container.innerHTML = await resp.text();
  // resolve relative media against the fragment location
  const base = new URL(resp.url || '/nav.plain.html', window.location.href);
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
 * Collapses every expanded dropdown trigger inside a scope
 * @param {Element} scope element containing triggers
 * @param {Element} [except] trigger to leave untouched
 */
function collapseDropdowns(scope, except) {
  scope.querySelectorAll('.nav-drop > a[aria-expanded="true"]').forEach((trigger) => {
    if (trigger !== except) trigger.setAttribute('aria-expanded', 'false');
  });
}

/**
 * Whether a pointer click landed on the trigger's chevron (drawn after the label)
 * rather than on the label text itself
 * @param {Element} trigger dropdown trigger link
 * @param {MouseEvent} e click event
 * @returns {boolean}
 */
function isChevronClick(trigger, e) {
  if (!e.clientX && !e.clientY) return false; // keyboard activation
  const range = document.createRange();
  range.selectNodeContents(trigger);
  const textRect = range.getBoundingClientRect();
  return e.clientX > textRect.right;
}

/**
 * Turns nested lists of the sections area into hover dropdowns
 * @param {Element} sections the nav-sections element
 */
function decorateSections(sections) {
  const list = sections.querySelector(':scope ul');
  if (!list) return;
  list.classList.add('nav-list');
  [...list.children].forEach((li) => {
    li.classList.add('nav-item');
    const trigger = li.querySelector(':scope > a, :scope > p > a');
    const panel = li.querySelector(':scope > ul');
    if (!trigger || !panel) return;
    if (trigger.parentElement !== li) li.prepend(trigger);
    li.classList.add('nav-drop');
    panel.classList.add('nav-dropdown');
    trigger.setAttribute('aria-haspopup', 'true');
    trigger.setAttribute('aria-expanded', 'false');

    const open = () => {
      collapseDropdowns(sections, trigger);
      trigger.setAttribute('aria-expanded', 'true');
    };
    const close = () => trigger.setAttribute('aria-expanded', 'false');

    li.addEventListener('mouseenter', () => { if (isDesktop.matches) open(); });
    li.addEventListener('mouseleave', () => { if (isDesktop.matches) close(); });
    li.addEventListener('focusin', () => { if (isDesktop.matches) open(); });
    li.addEventListener('focusout', (e) => {
      if (isDesktop.matches && !li.contains(e.relatedTarget)) close();
    });
    trigger.addEventListener('click', (e) => {
      // desktop: trigger navigates to its landing page
      if (isDesktop.matches) return;
      // mobile: chevron toggles; label expands first, then navigates once open
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      if (expanded && !isChevronClick(trigger, e)) return;
      e.preventDefault();
      collapseDropdowns(sections, trigger);
      trigger.setAttribute('aria-expanded', expanded ? 'false' : 'true');
    });
  });
}

/**
 * Builds the call-to-action button and its dialog from the tools section.
 * The first paragraph is the CTA label; a following list becomes the dialog content.
 * @param {Element} tools the nav-tools element
 */
function decorateTools(tools) {
  const labelEl = tools.querySelector(':scope > p');
  const list = tools.querySelector(':scope > ul');
  if (!labelEl) return;
  const labelLink = labelEl.querySelector('a');
  if (!list && labelLink) {
    labelLink.classList.add('nav-cta');
    return;
  }

  const cta = document.createElement('button');
  cta.type = 'button';
  cta.className = 'nav-cta';
  cta.textContent = labelEl.textContent.trim();
  cta.setAttribute('aria-haspopup', 'dialog');
  cta.setAttribute('aria-expanded', 'false');

  const dialog = document.createElement('div');
  dialog.className = 'nav-cta-dialog';
  dialog.id = 'nav-cta-dialog';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', cta.textContent);
  cta.setAttribute('aria-controls', dialog.id);

  const content = document.createElement('div');
  content.className = 'nav-cta-dialog-content';
  if (list) {
    list.classList.add('nav-cta-list');
    list.querySelectorAll('a').forEach((a) => {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      const img = a.querySelector('img');
      if (img && !a.getAttribute('aria-label')) a.setAttribute('aria-label', img.alt);
    });
    content.append(list);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'nav-cta-close';
  close.setAttribute('aria-label', 'Close');
  close.textContent = 'x';
  content.append(close);
  dialog.append(content);

  const setOpen = (open) => {
    cta.setAttribute('aria-expanded', open ? 'true' : 'false');
    dialog.classList.toggle('is-open', open);
    if (open) close.focus();
  };
  cta.addEventListener('click', () => setOpen(cta.getAttribute('aria-expanded') !== 'true'));
  close.addEventListener('click', () => { setOpen(false); cta.focus(); });

  labelEl.replaceWith(cta);
  tools.append(dialog);
}

/**
 * Builds the expandable search form from the search section.
 * Section content: a link wrapping the search icon (href = results page),
 * then a paragraph with the input placeholder and one with the cancel label.
 * @param {Element} search the nav-search element
 * @param {Element} nav the nav element
 */
function decorateSearch(search, nav) {
  const link = search.querySelector('a');
  const icon = search.querySelector('img');
  const texts = [...search.querySelectorAll(':scope > p')]
    .filter((p) => !p.querySelector('a, img'))
    .map((p) => p.textContent.trim())
    .filter(Boolean);
  const [placeholder = '', cancelLabel = ''] = texts;

  const bar = document.createElement('div');
  bar.className = 'nav-search-bar';

  const form = document.createElement('form');
  form.className = 'nav-search-form';
  form.method = 'get';
  form.action = link ? link.getAttribute('href') : '';
  form.setAttribute('role', 'search');

  const label = document.createElement('label');
  label.className = 'nav-search-field';

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'nav-search-submit';
  submit.setAttribute('aria-label', placeholder);
  if (icon) {
    const submitIcon = icon.cloneNode(true);
    submitIcon.alt = '';
    submit.append(submitIcon);
  }

  const input = document.createElement('input');
  input.type = 'text';
  input.name = 'q';
  input.maxLength = 2048;
  input.placeholder = placeholder;
  input.setAttribute('aria-label', placeholder);

  label.append(input);
  form.append(submit, label);
  bar.append(form);

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'nav-search-toggle';
  toggle.setAttribute('aria-label', icon ? icon.alt : placeholder);
  toggle.setAttribute('aria-expanded', 'false');
  if (icon) toggle.append(icon);

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('search-open', open);
    if (open) input.focus();
  };
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));

  if (cancelLabel) {
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'nav-search-cancel';
    cancel.textContent = cancelLabel;
    cancel.addEventListener('click', () => { setOpen(false); toggle.focus(); });
    bar.append(cancel);
  }

  search.replaceChildren(bar, toggle);
}

/**
 * Opens or closes the mobile menu
 * @param {Element} nav the nav element
 * @param {boolean} [force] explicit state
 */
function toggleMenu(nav, force) {
  const button = nav.querySelector('.nav-hamburger button');
  const expanded = force !== undefined ? !force : button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', expanded ? 'false' : 'true');
  button.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
  nav.classList.toggle('menu-open', !expanded);
  // lock page scroll behind the full-screen mobile menu
  document.body.style.overflowY = !expanded && !isDesktop.matches ? 'hidden' : '';
  if (!expanded) {
    const searchOpen = nav.querySelector('.nav-search-toggle[aria-expanded="true"]');
    if (searchOpen) searchOpen.click();
  } else {
    collapseDropdowns(nav);
  }
}

/**
 * Closes any open header layer on Escape
 * @param {Element} nav the nav element
 */
function closeAllOnEscape(nav) {
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape') return;
    collapseDropdowns(nav);
    const ctaOpen = nav.querySelector('.nav-cta[aria-expanded="true"]');
    if (ctaOpen) ctaOpen.click();
    const searchOpen = nav.querySelector('.nav-search-toggle[aria-expanded="true"]');
    if (searchOpen) searchOpen.click();
    if (!isDesktop.matches && nav.classList.contains('menu-open')) toggleMenu(nav, false);
  });
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const fragment = await fetchNavFragment();
  block.textContent = '';
  if (!fragment) return;

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main');

  [...fragment.children].forEach((section, i) => {
    if (section.tagName !== 'DIV') return;
    const name = SECTION_NAMES[i] || `extra-${i}`;
    section.classList.add('section', `nav-${name}`);
    nav.append(section);
  });

  const brand = nav.querySelector('.nav-brand');
  if (brand) {
    [...brand.children].forEach((child, i) => {
      child.classList.add(i === 0 ? 'nav-brand-primary' : 'nav-brand-secondary');
      // an optional second image in a logo link is the small-screen variant
      const imgs = child.querySelectorAll('img');
      if (imgs.length > 1) {
        imgs.forEach((img, j) => img.classList.add(j === 0 ? 'nav-logo-desktop' : 'nav-logo-mobile'));
      }
      const link = child.querySelector('a');
      if (link && /^https?:/i.test(link.getAttribute('href') || '') && link.host !== window.location.host) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
    });
  }

  const sections = nav.querySelector('.nav-sections');
  if (sections) decorateSections(sections);

  const tools = nav.querySelector('.nav-tools');
  if (tools) decorateTools(tools);

  const search = nav.querySelector('.nav-search');
  if (search) decorateSearch(search, nav);

  const utility = nav.querySelector('.nav-utility');
  if (utility) {
    utility.setAttribute('aria-hidden', 'true');
    utility.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', '-1'));
  }

  // hamburger for mobile
  const hamburger = document.createElement('div');
  hamburger.className = 'nav-hamburger';
  hamburger.innerHTML = `<button type="button" aria-controls="nav" aria-expanded="false" aria-label="Open navigation">
      <span class="nav-hamburger-icon"></span>
    </button>`;
  hamburger.querySelector('button').addEventListener('click', () => toggleMenu(nav));
  nav.prepend(hamburger);

  // reset state when crossing the desktop breakpoint
  isDesktop.addEventListener('change', () => {
    collapseDropdowns(nav);
    toggleMenu(nav, false);
  });
  closeAllOnEscape(nav);

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(nav);
  block.append(navWrapper);
}
