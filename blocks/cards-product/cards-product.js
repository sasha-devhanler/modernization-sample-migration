import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * cards-product: grid of teaser cards. Each row = one card: image cell + title/link cell.
 * The card's first link is reused to make the image clickable when it isn't linked.
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      const onlyPicture = div.querySelector('picture') && div.textContent.trim() === '';
      div.className = onlyPicture ? 'cards-product-card-image' : 'cards-product-card-body';
    });
    if (!li.textContent.trim() && !li.querySelector('picture')) return;

    const link = li.querySelector('.cards-product-card-body a[href]');
    const imageCell = li.querySelector('.cards-product-card-image');
    if (link && imageCell && !imageCell.querySelector('a')) {
      const a = document.createElement('a');
      a.href = link.href;
      a.tabIndex = -1;
      a.setAttribute('aria-hidden', 'true');
      while (imageCell.firstChild) a.append(imageCell.firstChild);
      imageCell.append(a);
    }
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });
  block.replaceChildren(ul);
}
