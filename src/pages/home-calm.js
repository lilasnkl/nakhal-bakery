// الصفحة الأولى بلا حركة: لمن يفضّل تقليل الحركة، أو لجهاز لا يدعم WebGL.
import { site } from '../data/site.js';
import { categories } from '../data/catalog.js';
import { cardHtml, endHtml, titleLines } from './home-view.js';

export function calmHome(root) {
  const { hero, flight, gallery } = site;
  root.innerHTML = `
  <div class="calm">
    <section class="calm-hero">
      <img src="/assets/hero/still.webp" alt="خباز صغير يعجن أمام عجانة كبيرة، وبجانبه سمون سندويش طازج" width="1600" height="901">
      <div><h1>${titleLines(hero.title)}</h1><p>${hero.text}</p><a class="btn" href="#kinds">${
    hero.skip
  }</a></div>
    </section>
    <section class="calm-fly" id="fly">
      <img src="/assets/actor/balloon.webp" alt="الخباز معلّق بحبال تحت سمونة طائرة" width="988" height="1080">
      <div>
        <h2>${titleLines(flight.title)}</h2>
        ${[...flight.lines, flight.text].map((line) => `<p>${line}</p>`).join('')}
      </div>
    </section>
    <section class="calm-kinds" id="kinds">
      <h2>${gallery.title}</h2>
      <div class="calm-grid">${categories.map(cardHtml).join('')}</div>
    </section>
    <footer class="calm-end" id="oven">
      <img class="calm-oven" src="/assets/scenes/oven.webp" alt="" loading="lazy">
      <img class="calm-bye" src="/assets/actor/wave.webp" alt="الخباز يلوّح مودّعاً" loading="lazy">
      ${endHtml()}
    </footer>
  </div>`;

  const go = (where) => {
    if (where === 'top') scrollTo(0, 0);
    else document.getElementById(where)?.scrollIntoView();
  };
  root.querySelector('[data-go=top]').onclick = () => go('top');
  return { go, destroy() {} };
}
