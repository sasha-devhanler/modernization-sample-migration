/* eslint-disable */
/* global WebImporter */

import tableBorderedParser from './parsers/table-bordered.js';
import columnsMediaParser from './parsers/columns-media.js';
import cardsArticleParser from './parsers/cards-article.js';
import cleanupTransformer from './transformers/otrivin-cleanup.js';
import sectionsTransformer from './transformers/otrivin-sections.js';

const PAGE_TEMPLATE = {
  "name": "article",
  "urls": [
    "https://www.otrivin.co.in/cold-sinusitis-allergy-symptoms/sinusitis-symptoms/"
  ],
  "representativeUrl": "https://www.otrivin.co.in/cold-sinusitis-allergy-symptoms/sinusitis-symptoms/",
  "description": "Article/condition pages: long-form copy, table, media columns, references, related article cards",
  "urlPattern": "/cold-sinusitis-allergy-symptoms/*",
  "blocks": [
    {
      "name": "table-bordered",
      "instances": [
        ".container-inner-narrow table"
      ]
    },
    {
      "name": "columns-media",
      "instances": [
        ".box.out-of-box-image",
        ".container-inner-narrow .image.mb-first"
      ]
    },
    {
      "name": "cards-article",
      "instances": [
        ".container-teaser-bottom",
        ".box.container-inner.grid-padded"
      ]
    }
  ],
  "sections": [
    {
      "id": "section-1",
      "name": "Intro",
      "selector": [
        ".Content.paragraphSystem > .box.container-full-width.first"
      ],
      "style": "light-grey",
      "blocks": [],
      "defaultContent": [
        ".box.container-full-width.first .richText-content"
      ]
    },
    {
      "id": "section-2",
      "name": "Sinusitis symptoms",
      "selector": [
        ".richText.container-inner-narrow.padding-xlarge-half-top"
      ],
      "style": null,
      "blocks": [],
      "defaultContent": [
        ".richText.container-inner-narrow.padding-xlarge-half-top .richText-content"
      ]
    },
    {
      "id": "section-3",
      "name": "How long do symptoms last",
      "selector": [
        ".box.container-inner-narrow.padding-xlarge-half-bottom.screen-change.odd"
      ],
      "style": null,
      "blocks": [
        "table-bordered"
      ],
      "defaultContent": [
        ".box.container-inner-narrow.padding-xlarge-half-bottom.screen-change.odd .richText-content"
      ]
    },
    {
      "id": "section-4",
      "name": "Treatment",
      "selector": [
        ".box.container-inner-narrow.screen-change.even"
      ],
      "style": null,
      "blocks": [
        "columns-media"
      ],
      "defaultContent": [
        ".box.container-inner-narrow.screen-change.even .richText.first .richText-content",
        ".box.container-inner-narrow.screen-change.even .richText.col-md-6.even .richText-content",
        ".box.container-inner-narrow.screen-change.even .richText.margin-bottom-large .richText-content"
      ]
    },
    {
      "id": "section-5",
      "name": "Reach for Otrivin",
      "selector": [
        ".Content.paragraphSystem > .box.container-full-width.margin-50-bottom-mb"
      ],
      "style": "light-grey",
      "blocks": [],
      "defaultContent": [
        ".box.container-full-width.margin-50-bottom-mb .richText-content"
      ]
    },
    {
      "id": "section-6",
      "name": "Products CTA",
      "selector": [
        ".image.text-center.margin-64-top-dt"
      ],
      "style": "centered",
      "blocks": [],
      "defaultContent": [
        ".image.text-center.margin-64-top-dt",
        ".image.text-center.margin-64-top-dt + .richText"
      ]
    },
    {
      "id": "section-7",
      "name": "References",
      "selector": [
        ".richTextEnhanced.references"
      ],
      "style": null,
      "blocks": [],
      "defaultContent": [
        ".richTextEnhanced.references .richText-content"
      ]
    },
    {
      "id": "section-8",
      "name": "Learn more",
      "selector": [
        ".box.container-inner.grid-padded"
      ],
      "style": null,
      "blocks": [
        "cards-article"
      ],
      "defaultContent": [
        ".grid-padded .reference-learn-more"
      ]
    }
  ]
};

const parsers = {
  'table-bordered': tableBorderedParser,
  'columns-media': columnsMediaParser,
  'cards-article': cardsArticleParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections ({sitename}-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    // Page metadata plus the page template, so article pages get body.article styling.
    const pageMetadata = WebImporter.Blocks.getMetadata(document) || {};
    pageMetadata.Template = PAGE_TEMPLATE.name;
    main.append(WebImporter.Blocks.getMetadataBlock(document, pageMetadata));
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
