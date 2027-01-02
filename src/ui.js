// أجزاء HTML مشتركة بين الصفحات.
import { site } from './data/site.js';
import { categories, categoryUrl, cutUrl, shelfImage } from './data/catalog.js';
import { cuts, lying } from './data/cuts.js';
import { favorites } from './lib/favorites.js';

const CONTACT_LABELS = { address: 'العنوان', phone: 'الهاتف', hours: 'أوقات الدوام', email: 'البريد' };
const ARROWS = { right: 'M9 5l7 7-7 7', left: 'M15 5l-7 7 7 7' };

export const setTitle = (title) => {
  document.title = title ? `${title} | ${site.fullName}` : `${site.fullName} | من العجين إلى اللقمة الأولى`;
};

export const draftNote = (text) => (site.showDraftNotes ? `<p class="draft">${text}</p>` : '');

export const arrowIcon = (side) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROWS[side]}"/></svg>`;

export const brand = () =>
  site.logo
    ? `<img class="logo" src="${site.logo}" alt="${site.fullName}" width="271" height="203">`
    : `<span>${site.name}</span>`;

export function contactBlock() {
  const rows = Object.entries(site.contact)
    .filter(([, value]) => value)
    .map(([key, value]) => `<div><dt>${CONTACT_LABELS[key]}</dt><dd>${value}</dd></div>`);
  const social = site.social.map((x) => `<a href="${x.url}" rel="noopener">${x.label}</a>`);
  return [
    rows.length ? `<dl class="contact">${rows.join('')}</dl>` : '',
    social.length ? `<p class="social">${social.join('')}</p>` : '',
    rows.length ? '' : draftNote('نسخة تطويرية: العنوان ووسائل التواصل بانتظار بياناتكم المعتمدة.'),
  ].join('');
}

export const foot = () =>
  `<footer class="foot">${brand()}<p>${site.footer.text}</p>${contactBlock()}</footer>`;

const image = (src, [width, height], alt, className) =>
  `<img class="${className}" src="${src}" alt="${alt}" width="${width}" height="${height}" draggable="false">`;

// صورة المنتج المقصوصة عن خلفيتها، وصورته كما يقف على الرف
export const cut = (key, alt, className = '') => image(cutUrl(key), cuts[key], alt, className);
export const shelfCut = (item, className) =>
  image(shelfImage(item), (item.c.lying ? lying : cuts)[item.key], item.title, className);

const ICONS = {
  heart:
    '<path d="M12 20C6 15.6 3.2 12.4 3.2 9A4.7 4.7 0 0 1 12 6.6 4.7 4.7 0 0 1 20.8 9c0 3.4-2.8 6.6-8.8 11z"/>',
  pause: '<path d="M9 6.5v11M15 6.5v11" stroke-width="3"/>',
  play: '<path d="M8.5 6l9.5 6-9.5 6z" fill="currentColor"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.7"/><path d="M15.6 15.6L20.5 20.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  croissant:
    '<path d="M9.4 15.2L7.2 6.9C9.6 4.2 14.4 4.2 16.8 6.9l-2.2 8.3c-1.5-1.3-3.7-1.3-5.2 0zM7.2 6.9C4.7 7.4 3 9.3 2.5 11.7l5.6 4.6 1.3-1.1M16.8 6.9c2.5.5 4.2 2.4 4.7 4.8l-5.6 4.6-1.3-1.1M2.5 11.7c-1.4 2.7-1 6 1.3 7.7 2.2.2 3.9-1 4.3-3.1M21.5 11.7c1.4 2.7 1 6-1.3 7.7-2.2.2-3.9-1-4.3-3.1M12 5v9"/>',
  next: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  prev: '<path d="M4 12h16M14 6l6 6-6 6"/>',
};
export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

export const WHEAT = `
  <svg class="wheat" viewBox="0 0 68 28" aria-hidden="true">
    <path d="M67 21C52 15 34 12 15 13M15 13C10 9 5 9 1 12c4 4 9 5 14 1zM27 13c-1-5 3-9 10-10 0 6-4 10-10 10zM41 14c-1-5 3-9 10-10 0 6-4 10-10 10zM24 13c2 5 7 8 13 7-2-5-7-8-13-7zM37 14c2 6 7 9 14 8-2-6-7-9-14-8z"/>
  </svg>`;

// قلب المفضلة
export const favButton = ({ key, title }) =>
  `<button type="button" class="fav" data-fav="${key}" aria-pressed="${favorites.has(
    key
  )}" aria-label="أضف ${title} إلى المفضلة">${icon('heart')}</button>`;

// بقية الأصناف في آخر الصفحة
const kindHtml = (c) => `
  <a class="kind" href="${categoryUrl(c)}" data-link>
    <img src="${c.image}" alt="" width="1012" height="1012" loading="lazy" draggable="false">
    <span><strong>${c.name}</strong><small>${c.line}</small></span>
  </a>`;
export const others = (c) => `
  <nav class="others" aria-label="أصناف أخرى">
    <h2>${WHEAT}أصناف أخرى</h2>
    <div>${categories
      .filter((x) => x !== c)
      .map(kindHtml)
      .join('')}</div>
  </nav>`;
