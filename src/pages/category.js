// رفوف المخبز: كل منتجات الصنف واقفة على خشب حقيقي، والخباز يؤشر على ما تختاره.
import { categories, categoryUrl, shelfImage, shelfItems } from '../data/catalog.js';
import { listener, prefersCalm, queries } from '../lib/dom.js';
import { clamp } from '../lib/math.js';
import { motion } from '../lib/motion.js';
import { drawPose, FEET } from '../story/actor.js';
import { Rig } from '../story/rig.js';
import { favButton, foot, icon, others, shelfCut } from '../ui.js';

const POINTER = '/assets/actor/point.webp';
const NARROW = '(max-width: 760px), (max-width: 1100px) and (orientation: portrait)';
const WIDE_ROWS = { 3: [2, 1], 4: [2, 2], 5: [3, 2] };
const TOUR_TIME = 2.4; // كم ثانية يؤشر على كل منتج وحده
const LOAD_LIMIT = 700;

// الخشب والمنتجات تُحمّل قبل الدخول حتى يظهر الرف كاملاً دفعة واحدة، مع حد أقصى للانتظار
export function shelfReady(c) {
  const urls = ['/assets/shelf/wall.webp', '/assets/shelf/plank.webp', ...shelfItems(c).map(shelfImage)];
  const images = urls.map((url) => {
    const image = new Image();
    image.src = url;
    return image.decode().catch(() => {});
  });
  return Promise.race([Promise.all(images), new Promise((done) => setTimeout(done, LOAD_LIMIT))]);
}

// كم منتجاً على كل رف
function rowSizes(count, narrow) {
  if (!narrow && WIDE_ROWS[count]) return WIDE_ROWS[count];
  const most = narrow ? 2 : 3;
  return Array.from({ length: Math.ceil(count / most) }, (_, row) => Math.min(most, count - row * most));
}

const itemHtml = (item, i) => {
  const [name, type] = item.label;
  return `
  <div class="item" data-key="${item.key}" style="--i:${i};--size:${item.shelfWidth ?? 1}">
    <span class="heap">${shelfCut(item, 'front')}</span>
    <span class="tag">
      <a href="${item.url}" data-link><span><strong>${name}</strong>${type ? ` ${type}` : ''}</span>${icon(
    'next'
  )}</a>
      ${favButton(item)}
    </span>
  </div>`;
};

// الصنف السابق والتالي، والرفوف تدور: بعد الأخير يأتي الأول
function nearHtml(c) {
  const at = categories.indexOf(c);
  const near = (step) => categories[(at + step + categories.length) % categories.length];
  const [prev, next] = [near(-1), near(1)];
  return `
  <nav class="near" aria-label="الصنف السابق والتالي">
    <a href="${categoryUrl(prev)}" data-link rel="prev">${icon('prev')}${prev.name}</a>
    <a href="${categoryUrl(next)}" data-link rel="next">${next.name}${icon('next')}</a>
  </nav>`;
}

const pageHtml = (c) => `
  <section class="shelves" aria-label="منتجات ${c.name}">
    <div class="wall" aria-hidden="true"></div>
    <header class="host">
      <nav class="crumbs" aria-label="مسار التنقل">
        <a href="/" data-link data-back>كل الأصناف</a><span aria-current="page">${c.name}</span>
      </nav>
      <h1>${c.world}</h1>
      <p>${c.line}</p>
      ${nearHtml(c)}
      <canvas class="baker" aria-hidden="true"></canvas>
    </header>
    <div class="rows"></div>
  </section>
  ${others(c)}${foot()}`;

export function category(root, c) {
  const items = shelfItems(c);
  const narrow = matchMedia(NARROW);
  const ac = new AbortController();
  const on = listener(ac.signal);
  document.documentElement.classList.add('on-dark');
  root.innerHTML = pageHtml(c);
  const { $ } = queries(root);
  const shelves = $('.shelves');
  const rows = $('.rows');
  const canvas = $('.baker');

  let nodes = [];
  function fillShelves() {
    let i = 0;
    rows.innerHTML = rowSizes(items.length, narrow.matches)
      .map((size) => {
        const row = items.slice(i, i + size).map((item) => itemHtml(item, i++));
        return `<div class="row n${size}">${row.join('')}</div>`;
      })
      .join('');
    nodes = [...rows.querySelectorAll('.item')];
  }
  fillShelves();
  on(narrow, 'change', fillShelves);

  // المنتج الذي يقف عليه الزائر بالماوس أو بلوحة المفاتيح
  let held = null;
  const hold = (e) => {
    held = e.target.closest?.('.item');
  };
  const release = () => {
    held = null;
  };
  on(rows, 'pointerover', hold);
  on(rows, 'pointerleave', release);
  on(rows, 'focusin', hold);
  on(rows, 'focusout', release);

  // الخباز: ذراعه تتبع المنتج الذي تقف عليه، وإن لم تختر يعرّفك على الرف واحداً واحداً
  let rig = null;
  let raf = 0;
  let dead = false;
  let last = 0;
  let t = 0;
  let hop = 1;
  let arm = 0;
  let lean = 0;
  let shown = null;

  function aimAt(node, { x, y, size, dt }) {
    const target = node.querySelector('.front').getBoundingClientRect();
    const shoulderX = x - size * 0.12;
    const shoulderY = y - size * 0.24;
    const angle = Math.atan2(
      shoulderY - (target.top + target.height / 2),
      Math.max(40, shoulderX - (target.left + target.width / 2))
    );
    arm += (clamp(0.62 - angle, -0.3, 0.6) - arm) * Math.min(1, dt * 7);
    lean += (clamp(-angle * 0.05, -0.04, 0.04) - lean) * Math.min(1, dt * 5);
  }

  function frame(now) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    // مع زر الإيقاف يبقى كل شيء مرسوماً في مكانه بلا حركة
    const dt = motion.paused ? 0 : Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const box = canvas.getBoundingClientRect();
    if (box.bottom < 0 || document.hidden) return;
    t += dt;
    hop = motion.paused ? 1 : Math.min(1, hop + dt / 0.75);

    const node = held ?? nodes[Math.floor(t / TOUR_TIME) % nodes.length];
    if (node !== shown) {
      shown = node;
      nodes.forEach((x) => x.classList.toggle('lit', x === node));
    }
    const size = Math.min(box.height * 0.93, box.width / 0.86);
    const x = box.width * 0.54;
    const y = box.height - 6 - size * FEET;
    if (node) aimAt(node, { x: box.left + x, y: box.top + y, size, dt });

    const air = Math.sin(hop * Math.PI);
    const squash = hop > 0.86 ? Math.sin(((hop - 0.86) / 0.14) * Math.PI) * 0.06 : 0;
    rig.resize();
    rig.begin();
    rig.shadow(
      x,
      box.height - 9,
      size * 0.3 * (1 - air * 0.3),
      size * 0.035,
      0.75 * (1 - air * 0.6),
      [0.07, 0.03, 0.01]
    );
    drawPose(rig, 'point', {
      x,
      y: y - air * size * 0.05,
      size,
      rot: lean,
      flip: true,
      t,
      squash,
      anim: { arm, gesture: held ? 0.5 : 1 },
    });
  }

  function startBaker() {
    if (dead) return;
    if (prefersCalm()) {
      t = 0.5;
      frame(performance.now());
      cancelAnimationFrame(raf);
    } else {
      hop = 0;
      raf = requestAnimationFrame(frame);
    }
  }
  try {
    rig = new Rig(canvas);
    rig.load('point', POINTER).then(startBaker);
  } catch {
    canvas.outerHTML = `<img class="baker still" src="${POINTER}" alt="">`;
  }

  return {
    // تنزل المنتجات على الرفوف بعد أن يكتمل الحيط
    enter: () => shelves.classList.add('in'),
    // رجوع من المسرح: كل شيء في مكانه بلا حركة دخول
    settle: () => shelves.classList.add('in', 'still'),
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      ac.abort();
      rig?.destroy();
      document.documentElement.classList.remove('on-dark');
    },
  };
}
