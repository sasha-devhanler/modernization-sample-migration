/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-article.js
  var import_article_exports = {};
  __export(import_article_exports, {
    default: () => import_article_default
  });

  // tools/importer/parsers/table-bordered.js
  function cleanCell(td, document2) {
    const holder = document2.createElement("div");
    const paras = [...td.children].filter((c) => c.tagName === "P");
    if (paras.length && paras.length === td.children.length) {
      paras.forEach((p, i) => {
        if (i) holder.append(" ");
        holder.append(...p.childNodes);
      });
    } else {
      holder.append(...td.childNodes);
    }
    holder.querySelectorAll("br").forEach((br) => br.replaceWith(" "));
    const walker = document2.createTreeWalker(
      holder,
      4
      /* SHOW_TEXT */
    );
    const texts = [];
    let n = walker.nextNode();
    while (n) {
      texts.push(n);
      n = walker.nextNode();
    }
    texts.forEach((t) => {
      t.nodeValue = t.nodeValue.replace(/[\s ]+/g, " ");
    });
    holder.querySelectorAll("strong, b, em, i, span, u").forEach((el) => {
      if (!el.textContent.trim() && !el.querySelector("img, picture, a")) el.remove();
    });
    holder.querySelectorAll("span").forEach((s) => s.replaceWith(...s.childNodes));
    holder.normalize();
    const trimEdges = (el) => {
      const first = el.firstChild;
      if (first && first.nodeType === 3) {
        first.nodeValue = first.nodeValue.replace(/^\s+/, "");
        if (!first.nodeValue) first.remove();
      }
      const last = el.lastChild;
      if (last && last.nodeType === 3) {
        last.nodeValue = last.nodeValue.replace(/\s+$/, "");
        if (!last.nodeValue) last.remove();
      }
    };
    holder.querySelectorAll("strong, b, em, i").forEach(trimEdges);
    trimEdges(holder);
    trimEdges(holder);
    const nodes = [...holder.childNodes];
    return nodes.length ? nodes : "";
  }
  function parse(element, { document: document2 }) {
    const table = element.tagName === "TABLE" ? element : element.querySelector("table");
    const rows = table ? [...table.querySelectorAll(":scope > thead > tr, :scope > tbody > tr, :scope > tr")] : [];
    const cells = [];
    let columnCount = 0;
    rows.forEach((tr) => {
      const row = [...tr.children].filter((c) => c.tagName === "TD" || c.tagName === "TH").map((c) => cleanCell(c, document2));
      if (row.some((c) => c !== "")) {
        cells.push(row);
        columnCount = Math.max(columnCount, row.length);
      }
    });
    cells.forEach((row) => {
      while (row.length < columnCount) row.push("");
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "table-bordered", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns-media.js
  function resolveImg(img) {
    if (!img) return null;
    const src = img.getAttribute("src") || "";
    if (!src || /^data:/i.test(src)) {
      let real = img.getAttribute("data-src") || "";
      if (!real) {
        const container = img.closest("picture") || img.parentElement;
        const ns = container && container.querySelector("noscript");
        const m = ns && (ns.textContent || ns.innerHTML || "").match(/src=["']([^"']+)["']/i);
        if (m) [, real] = m;
      }
      if (real) img.setAttribute("src", real);
    }
    return img;
  }
  function parseArticle(element, document2) {
    const img = resolveImg(element.querySelector("picture img") || element.querySelector("img"));
    let sibling = element.nextElementSibling;
    while (sibling && !sibling.matches(".richText")) {
      if (sibling.textContent.trim() || sibling.querySelector("img")) {
        sibling = null;
        break;
      }
      sibling = sibling.nextElementSibling;
    }
    const textRoot = sibling ? sibling.querySelector(".richText-content") || sibling : null;
    const textCell = [];
    if (textRoot) {
      textRoot.querySelectorAll(":scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > p, :scope > ul, :scope > ol").forEach((el) => {
        if (el.textContent.trim() || el.querySelector("img")) textCell.push(el);
      });
    }
    const cells = [[img || "", textCell.length ? textCell : ""]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "columns-media", cells });
    if (sibling) sibling.remove();
    element.replaceWith(block);
  }
  function parseProduct(element, document2) {
    const textCell = [];
    element.querySelectorAll(".richText-content").forEach((root) => {
      if (root.closest(".image")) return;
      root.querySelectorAll(":scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > p, :scope > ul, :scope > ol").forEach((el) => {
        if (!el.textContent.trim() && !el.querySelector("img")) return;
        if (/^H[1-4]$/.test(el.tagName)) {
          const heading = document2.createElement(el.tagName.toLowerCase());
          heading.textContent = el.textContent.replace(/\s+/g, " ").trim();
          textCell.push(heading);
        } else {
          textCell.push(el);
        }
      });
    });
    const img = resolveImg(element.querySelector(".image picture img") || element.querySelector(".image img"));
    const cells = [[textCell.length ? textCell : "", img || ""]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "columns-media", cells });
    element.replaceWith(block);
  }
  function parse2(element, { document: document2 }) {
    if (element.matches(".image") && !element.querySelector(".richText")) {
      parseArticle(element, document2);
      return;
    }
    if (element.querySelector(".product-callout-buy-now")) {
      parseProduct(element, document2);
      return;
    }
    const textRoot = element.querySelector(".richText .richText-content") || element.querySelector(".richText");
    const textCell = [];
    if (textRoot) {
      const h = textRoot.querySelector("h1, h2, h3");
      if (h) {
        const heading = document2.createElement(h.tagName.toLowerCase());
        heading.textContent = h.textContent.replace(/\s+/g, " ").trim();
        textCell.push(heading);
      }
      textRoot.querySelectorAll(":scope > p, :scope > ul, :scope > ol").forEach((el) => {
        if (el.textContent.trim()) textCell.push(el);
      });
    }
    const img = resolveImg(element.querySelector(".image picture img") || element.querySelector(".image img"));
    const cells = [[textCell.length ? textCell : "", img || ""]];
    const block = WebImporter.Blocks.createBlock(document2, { name: "columns-media", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-article.js
  function resolveImg2(img) {
    if (!img) return null;
    const src = img.getAttribute("src") || "";
    if (!src || /^data:/i.test(src)) {
      let real = img.getAttribute("data-src") || "";
      if (!real) {
        const container = img.closest("picture") || img.parentElement;
        const ns = container && container.querySelector("noscript");
        const m = ns && (ns.textContent || ns.innerHTML || "").match(/src=["']([^"']+)["']/i);
        if (m) [, real] = m;
      }
      if (real) img.setAttribute("src", real);
    }
    return img;
  }
  function parse3(element, { document: document2 }) {
    const intro = [];
    const introRoot = element.querySelector(".reference-learn-more .richText-content") || element.querySelector(".reference-learn-more");
    if (introRoot) {
      introRoot.querySelectorAll("h1, h2, h3, h4, p").forEach((el) => {
        const text = el.textContent.replace(/\s+/g, " ").trim().replace(/\s+([.?!])$/, "$1");
        if (!text) return;
        if (/^H\d$/.test(el.tagName)) {
          const heading = document2.createElement(el.tagName.toLowerCase());
          heading.textContent = text;
          intro.push(heading);
        } else {
          intro.push(el);
        }
      });
    }
    const cells = [];
    element.querySelectorAll(".article-teaser").forEach((teaser) => {
      const titleLink = teaser.querySelector(".richText-content a[href]");
      const imgLink = teaser.querySelector(".image a[href]");
      const href = titleLink && titleLink.getAttribute("href") || imgLink && imgLink.getAttribute("href") || "";
      const img = resolveImg2(teaser.querySelector(".image img"));
      let imageCell = "";
      if (img) {
        if (href) {
          const a = document2.createElement("a");
          a.href = href;
          a.append(img);
          imageCell = a;
        } else {
          imageCell = img;
        }
      }
      let titleCell = "";
      const textEl = teaser.querySelector(".richText-content");
      const titleText = titleLink ? titleLink.textContent.replace(/\s+/g, " ").trim() : textEl ? textEl.textContent.replace(/\s+/g, " ").trim() : "";
      if (titleText) {
        const p = document2.createElement("p");
        if (href) {
          const a = document2.createElement("a");
          a.href = href;
          a.textContent = titleText;
          const t = titleLink && titleLink.getAttribute("title");
          if (t) a.title = t;
          p.append(a);
        } else {
          p.textContent = titleText;
        }
        titleCell = p;
      }
      if (imageCell || titleCell) cells.push([imageCell, titleCell]);
    });
    const block = WebImporter.Blocks.createBlock(document2, { name: "cards-article", cells });
    if (intro.length) element.before(...intro);
    element.replaceWith(block);
  }

  // tools/importer/transformers/otrivin-cleanup.js
  var LAZY_PLACEHOLDER = /^data:image\/(gif|svg\+xml|png);base64,/i;
  function firstFromSrcset(srcset) {
    if (!srcset) return "";
    const first = srcset.split(",")[0].trim();
    return first.split(/\s+/)[0] || "";
  }
  function resolveLazyImages(element) {
    element.querySelectorAll("img").forEach((img) => {
      const current = img.getAttribute("src") || "";
      const hasRealSrc = current && !LAZY_PLACEHOLDER.test(current);
      let resolved = img.getAttribute("data-src") || firstFromSrcset(img.getAttribute("data-srcset")) || img.getAttribute("data-original") || "";
      if (!resolved) {
        const picture = img.closest("picture");
        if (picture) {
          const sources = [...picture.querySelectorAll("source")];
          for (let i = 0; i < sources.length && !resolved; i += 1) {
            resolved = firstFromSrcset(sources[i].getAttribute("data-srcset")) || firstFromSrcset(sources[i].getAttribute("srcset"));
          }
        }
      }
      if (!resolved) {
        const container = img.closest("picture") || img.parentElement;
        const noscript = container && container.querySelector("noscript");
        if (noscript) {
          const match = (noscript.textContent || noscript.innerHTML || "").match(/src=["']([^"']+)["']/i);
          if (match) [, resolved] = match;
        }
      }
      if (resolved && !hasRealSrc) img.setAttribute("src", resolved);
      img.removeAttribute("data-src");
      img.removeAttribute("data-srcset");
      if (img.classList.contains("lazyload")) img.classList.remove("lazyload");
    });
    element.querySelectorAll("noscript").forEach((n) => n.remove());
  }
  function removeComments(element, test) {
    const doc = element.ownerDocument || document;
    const walker = doc.createTreeWalker(
      element,
      128
      /* NodeFilter.SHOW_COMMENT */
    );
    const toRemove = [];
    let node = walker.nextNode();
    while (node) {
      if (test(node.nodeValue || "")) toRemove.push(node);
      node = walker.nextNode();
    }
    toRemove.forEach((c) => c.remove());
  }
  function stripLeadingNbsp(cell) {
    const doc = cell.ownerDocument || document;
    const walker = doc.createTreeWalker(cell, 1 | 4);
    let lineStart = true;
    let node = walker.nextNode();
    while (node) {
      if (node.nodeType === 1) {
        if (node.tagName === "BR" || node.tagName === "P") lineStart = true;
      } else if (lineStart) {
        const text = node.nodeValue || "";
        const stripped = text.replace(/^[\s ]+/, "");
        if (stripped !== text) node.nodeValue = stripped;
        if (stripped) lineStart = false;
      }
      node = walker.nextNode();
    }
  }
  function transform(hookName, element, payload) {
    if (hookName === "beforeTransform") {
      resolveLazyImages(element);
      removeComments(element, (text) => /^\s*\[if\b|<!\[endif\]|\[endif\]/i.test(text));
      element.querySelectorAll("picture video").forEach((v) => {
        while (v.firstChild) v.parentNode.insertBefore(v.firstChild, v);
        v.remove();
      });
      WebImporter.DOMUtils.remove(element, [
        // site chrome
        "#header",
        "#footer",
        ".breadcrumbs",
        // UserWay accessibility widget
        ".uw-sl",
        ".uwy",
        ".userway_buttons_wrapper",
        "iframe.uwif",
        '[class*="userway"]',
        // cookie / consent banners and popups
        "#onetrust-consent-sdk",
        "#onetrust-banner-sdk",
        ".optanon-alert-box-wrapper",
        '[id*="cookie-banner"]',
        '[class*="cookie-banner"]',
        '[class*="cookie-consent"]',
        ".buy-now-popup",
        "#buy-header-popup",
        // carousel navigation (non-authorable)
        "ul.carousel-nav",
        // references "Show all" / "Close references" toggle controls (article);
        // all <li> references are kept as content
        ".richTextEnhanced.references p.references-show-all",
        ".richTextEnhanced.references p.references-hide",
        // tracking
        "iframe#universal_pixel_mnucaez",
        'iframe[src*="doubleclick.net"]',
        'iframe[src*="adsrvr.org"]',
        'iframe[src*="googletagmanager"]',
        'img[src*="google.com/pagead"]',
        'img[src*="adservice.google"]',
        'img[src*="facebook.com/tr"]',
        ".analytics-image-tracking",
        ".analytics-breadcrumbs-tracking",
        // non-content
        "script",
        "style",
        "link",
        "noscript"
      ]);
      element.querySelectorAll("a[href]").forEach((a) => {
        if (!a.querySelector(".button-primary") || a.closest("strong")) return;
        const strong = a.ownerDocument.createElement("strong");
        a.replaceWith(strong);
        strong.append(a);
      });
      element.querySelectorAll("span.button-primary").forEach((span) => {
        if (!span.querySelector("a[href]") || span.closest("strong")) return;
        const strong = span.ownerDocument.createElement("strong");
        while (span.firstChild) strong.append(span.firstChild);
        span.replaceWith(strong);
      });
      element.querySelectorAll("td, th").forEach(stripLeadingNbsp);
      element.querySelectorAll("a[id]:not([href])").forEach((a) => {
        if (!a.textContent.trim() && !a.querySelector("img, picture, svg")) a.remove();
      });
    }
    if (hookName === "afterTransform") {
      WebImporter.DOMUtils.remove(element, [
        "iframe",
        "noscript",
        "script",
        "style",
        "link",
        "source:not([srcset]):not([src])"
      ]);
      element.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach(({ name }) => {
          if (name.startsWith("data-uw") || name.startsWith("data-analytics") || name.startsWith("data-track") || name === "data-path-id" || name === "data-theme-path" || name === "onclick") {
            el.removeAttribute(name);
          }
        });
      });
    }
  }

  // tools/importer/transformers/otrivin-sections.js
  var MARKER = "data-excat-section-id";
  function findSectionElement(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (let i = 0; i < selectors.length; i += 1) {
      if (selectors[i]) {
        try {
          const el = root.querySelector(selectors[i]);
          if (el) return el;
        } catch (e) {
        }
      }
    }
    return null;
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && template.sections;
    if (!sections || sections.length < 2) return;
    const doc = element.ownerDocument || document;
    if (hookName === "beforeTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = findSectionElement(element, section);
        if (el) {
          if (i > 0 || section.style) {
            const hr = doc.createElement("hr");
            if (section.style) hr.setAttribute(MARKER, section.id);
            el.parentNode.insertBefore(hr, el);
          }
        }
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (section.style) {
          const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
          let anchor = null;
          if (marker) {
            let node = marker.nextElementSibling;
            let last = null;
            while (node && node.tagName !== "HR") {
              last = node;
              node = node.nextElementSibling;
            }
            anchor = last || marker;
          } else {
            anchor = findSectionElement(element, section);
          }
          if (anchor) {
            const meta = WebImporter.Blocks.createBlock(doc, {
              name: "Section Metadata",
              cells: { style: section.style }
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

  // tools/importer/import-article.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "table-bordered": parse,
    "columns-media": parse2,
    "cards-article": parse3
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document2, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document2.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
  function markPageTargets(payload) {
    const { document: document2, params } = payload;
    executeTransformers("beforeTransform", document2.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document2, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document2.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_article_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document: document2, url, params } = payload;
      const main = document2.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document2.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document: document2, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document2.createElement("hr"));
      const pageMetadata = WebImporter.Blocks.getMetadata(document2) || {};
      pageMetadata.Template = PAGE_TEMPLATE.name;
      main.append(WebImporter.Blocks.getMetadataBlock(document2, pageMetadata));
      WebImporter.rules.transformBackgroundImages(main, document2);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document2);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document2.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_article_exports);
})();
