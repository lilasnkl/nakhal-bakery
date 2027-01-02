// أزرار الهيدر في صفحات الرفوف: قائمة المخبوزات، المفضلة، وإيقاف الحركة.
import { createPanel } from './bakery-panel.js';
import { favorites } from './lib/favorites.js';
import { motion } from './lib/motion.js';
import { icon } from './ui.js';

export function startHeader() {
  const bar = document.querySelector('.bar');
  const panel = createPanel(document.querySelector('.panel'));
  const heart = bar.querySelector('[data-panel="favorites"]');
  const pause = bar.querySelector('.pause');

  bar.querySelector('[data-panel="kinds"]').insertAdjacentHTML('afterbegin', icon('croissant'));
  heart.innerHTML = `${icon('heart')}<b></b>`;

  function paintFavorites() {
    const count = favorites.list().length;
    heart.querySelector('b').textContent = count || '';
    heart.setAttribute('aria-label', count ? `المفضلة، ${count}` : 'المفضلة');
    document.querySelectorAll('[data-fav]').forEach((button) => {
      button.setAttribute('aria-pressed', favorites.has(button.dataset.fav));
    });
  }
  function paintPause() {
    pause.innerHTML = icon(motion.paused ? 'play' : 'pause');
    pause.setAttribute('aria-label', motion.paused ? 'تشغيل الحركة' : 'إيقاف الحركة');
  }

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-panel]');
    const fav = e.target.closest('[data-fav]');
    if (opener) panel.open(opener.dataset.panel);
    else if (fav) {
      favorites.toggle(fav.dataset.fav);
      panel.refresh();
      paintFavorites();
    } else if (e.target.closest('.pause')) {
      motion.toggle();
      paintPause();
    }
  });
  // مفتاح / يفتح البحث، أياً كانت لغة لوحة المفاتيح
  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest?.('input');
    if (e.code !== 'Slash' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || typing) return;
    if (document.body.dataset.page !== 'category') return;
    e.preventDefault();
    panel.search();
  });
  paintFavorites();
  paintPause();
}
