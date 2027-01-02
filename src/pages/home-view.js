// قالب الصفحة الأولى: المشاهد فوق بعضها داخل مسرح واحد ثابت، والقصة تحركها.
import { site } from '../data/site.js';
import { categories, categoryUrl } from '../data/catalog.js';
import { trailHtml } from '../story/trail.js';
import { arrowIcon, contactBlock } from '../ui.js';

const HAT = `
  <svg viewBox="0 0 44 38" aria-hidden="true">
    <path d="M10 24C3 23 1 17 4 12c2-4 7-5 10-3 2-5 6-8 10-7 5 0 8 3 9 7 5-1 9 2 9 7s-3 8-8 8z" fill="#fffaf0" stroke="#8a5a34" stroke-width="1.6"/>
    <path d="M10 22h24v11c0 2-24 2-24 0z" fill="#f3e2c4" stroke="#8a5a34" stroke-width="1.6"/>
    <path d="M16 14c1 3 1 5 1 8M27 14c-1 3-1 5-1 8" stroke="#d9bd92" stroke-width="1.4" fill="none"/>
  </svg>`;

export const titleLines = (list) => list.map((line) => `<span>${line}</span>`).join(' ');

export const cardHtml = (c, i) => `
  <a class="card" href="${categoryUrl(c)}" data-link data-i="${i}" draggable="false">
    <img src="${c.image}" alt="" width="1012" height="1012" draggable="false" ${
  i > 1 ? 'loading="lazy"' : ''
}>
    <canvas class="top" aria-hidden="true"></canvas>
    <span class="card-label"><strong>${c.name}</strong><small>${c.line}</small></span>
  </a>`;

export const endHtml = () => `
  <div class="end-copy">
    <h2>${titleLines(site.footer.title)}</h2>
    <p>${site.footer.text}</p>
    <p class="bye">${site.footer.goodbye}</p>
    ${contactBlock()}
    <div class="end-row"><button class="btn" data-go="top">${site.footer.again}</button></div>
  </div>`;

const heroHtml = () => `
  <canvas class="hero-canvas" aria-hidden="true"></canvas>
  <div class="hero-shade"></div>
  <img class="hero-first" src="/assets/hero/still.webp" alt="خباز صغير يعجن أمام عجانة كبيرة وطاحونة حجر، وبجانبه سمون سندويش طازج" fetchpriority="high">
  <section class="hero-copy">
    <h1>${titleLines(site.hero.title)}</h1>
    <p>${site.hero.text}</p>
    <div>
      <button class="btn light" data-go="fly">${site.hero.cta}</button>
      <button class="link" data-go="kinds">${site.hero.skip}</button>
    </div>
  </section>`;

const flightHtml = () => `
  <div class="sky" aria-hidden="true"><i class="sky-far"></i><i class="sky-near"></i></div>
  ${trailHtml()}
  <section class="fly-copy" aria-label="رحلة المنطاد">
    ${site.flight.lines.map((line, i) => `<p class="say say-${i}">${line}</p>`).join('')}
    <div class="fly-end"><h2>${titleLines(site.flight.title)}</h2><p>${site.flight.text}</p></div>
  </section>`;

const trackStop = (c, i) =>
  `<button data-i="${i}" style="right:${i * 25}%"><b></b><span>${c.name}</span></button>`;

const galleryHtml = () => `
  <section class="gallery" aria-label="أصناف المخبز">
    <h2 class="g-title">${site.gallery.title}</h2>
    <div class="deck">${categories.map(cardHtml).join('')}</div>
    <div class="g-foot">
      <div class="g-nav">
        <button class="arrow" data-step="-1" aria-label="الصنف السابق">${arrowIcon('right')}</button>
        <div class="track" role="group" aria-label="التقدم بين الأصناف">
          <i class="rail"></i><i class="fill"></i>
          ${categories.map(trackStop).join('')}
          <i class="hat">${HAT}</i>
        </div>
        <button class="arrow" data-step="1" aria-label="الصنف التالي">${arrowIcon('left')}</button>
      </div>
      <a class="btn open" data-link href="${categoryUrl(categories[0])}"></a>
      <p class="hint" aria-live="polite"></p>
    </div>
  </section>`;

const ovenHtml = () => `
  <div class="oven" aria-hidden="true"><img src="/assets/scenes/oven.webp" alt="" loading="lazy"><i></i></div>
  <div class="dune" aria-hidden="true">
    <img src="/assets/scenes/flour-slope.webp" alt="" loading="lazy">
    <img src="/assets/scenes/flour-slope-night.webp" alt="" loading="lazy">
  </div>
  <footer class="end">${endHtml()}</footer>`;

export const storyHtml = () => `
  <div class="story">
    <div class="stage">
      ${heroHtml()}
      ${flightHtml()}
      ${galleryHtml()}
      ${ovenHtml()}
      <canvas class="actor-canvas" aria-hidden="true"></canvas>
    </div>
  </div>`;
