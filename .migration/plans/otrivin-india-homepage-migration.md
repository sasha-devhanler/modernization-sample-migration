# Otrivin India Homepage Migration Plan

## Status
**Approved and ready to run.** You've approved this plan. I'm still in planning mode, which can only read files, so I can't start the migration until it's switched to Execute mode. Once that happens, I'll work through the checklist below in order.

## Overview
This plan moves the homepage of **https://www.otrivin.co.in/** to AEM Edge Delivery Services. The project uses Document Authoring and already has a starter set of blocks: hero, cards, columns, header, footer, fragment and widget. All work stays in the local workspace. Nothing goes to Document Authoring, preview or live unless you ask for it.

## Scope
- **Page:** the homepage, `https://www.otrivin.co.in/`, migrated as a single page rather than the whole site.
- **Content:** every main-content section, rebuilt as authorable blocks and default content.
- **Design:** the brand's colours, fonts and spacing, plus styling for each block so it matches the original.
- **Header and footer:** I'll migrate these after the page content, with the same navigation links and footer content as the original.
- **Not included:** other pages, publishing, and uploading to Document Authoring. Each can be done later on request.

## Approach
1. **Analyze the page.** Capture the original's structure, sections, images and metadata, then decide which parts become blocks and which stay as plain content.
2. **Map blocks.** Reuse the existing blocks (hero, cards, columns) where they match at least 80%. Create new blocks or variants only where needed, for example a product showcase, a carousel or an FAQ accordion.
3. **Build the import setup.** Write parsers and cleanup rules for each block, plus an import script for this page.
4. **Import the content.** Run the import to produce the page, then check that no text, images or links are missing.
5. **Migrate the design.** Pull site-wide design tokens (colours, typography, spacing) and style each block against the original.
6. **Migrate the header and footer.** Rebuild the navigation, including desktop and mobile behaviour, and the footer.
7. **Compare visually.** Put the preview and the original side by side, then fix differences in layout, styling and content.

## Checklist
- [ ] Analyze the Otrivin homepage: sections, content structure, block candidates, screenshots
- [ ] Name block variants, reusing hero, cards and columns where they fit
- [ ] Record block and section mappings for the homepage template
- [ ] Generate or extend block code for any new blocks or variants
- [ ] Generate import parsers and cleanup/section transformers
- [ ] Create and bundle the homepage import script
- [ ] Import the homepage content and check it is complete (text, images, links, metadata)
- [ ] Extract site-wide design tokens (colours, fonts, spacing) into global styles
- [ ] Style each migrated block to match the original
- [ ] Migrate the header/navigation (desktop and mobile)
- [ ] Migrate the footer
- [ ] Compare the full page against the original and fix the differences
- [ ] Summarize what was migrated and anything that needs follow-up

## Notes
- At the end, the changes exist only in the local workspace. Uploading to Document Authoring, previewing or publishing happens only if you explicitly ask.
- If the original site blocks automated access, the page capture falls back to an alternative fetch method automatically.
