/* eslint-disable */
/* global WebImporter */

/**
 * Section transformer for otrivin.co.in.
 *
 * beforeTransform: inserts <hr> section breaks before every non-first section
 * (while parser target elements still exist). Styled sections get a marker
 * attribute on their <hr>; a styled first section gets a temporary marked <hr>.
 * afterTransform: inserts Section Metadata blocks for styled sections and
 * removes temporary markers.
 *
 * The "All products" CTA (.notIndexableBox + .richTextEnhanced) sits between
 * section 2 and section 3; since the break is inserted before section 3's
 * element, the CTA stays in section 2.
 */

const MARKER = 'data-excat-section-id';

function findSectionElement(root, section) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (let i = 0; i < selectors.length; i += 1) {
    if (selectors[i]) {
      try {
        const el = root.querySelector(selectors[i]);
        if (el) return el;
      } catch (e) {
        // unsupported selector in this DOM implementation; try next
      }
    }
  }
  return null;
}

export default function transform(hookName, element, payload) {
  const template = payload && payload.template;
  const sections = template && template.sections;
  if (!sections || sections.length < 2) return;
  const doc = element.ownerDocument || document;

  if (hookName === 'beforeTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const el = findSectionElement(element, section);
      if (el) {
        if (i > 0 || section.style) {
          const hr = doc.createElement('hr');
          if (section.style) hr.setAttribute(MARKER, section.id);
          el.parentNode.insertBefore(hr, el);
        }
      }
    }
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      if (section.style) {
        const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
        // Locate the end of this section: next section break or end of content
        let anchor = null;
        if (marker) {
          let node = marker.nextElementSibling;
          let last = null;
          while (node && node.tagName !== 'HR') {
            last = node;
            node = node.nextElementSibling;
          }
          anchor = last || marker;
        } else {
          anchor = findSectionElement(element, section);
        }

        if (anchor) {
          const meta = WebImporter.Blocks.createBlock(doc, {
            name: 'Section Metadata',
            cells: { style: section.style },
          });
          anchor.after(meta);
        }

        if (marker) {
          if (i === 0) marker.remove();
          else marker.removeAttribute(MARKER);
        }
      }
    }
  }
}
