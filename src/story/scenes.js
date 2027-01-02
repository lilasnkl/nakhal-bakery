// مشاهد القصة: المطبخ، السماء، الكروت، ثم الفرن. كل مشهد يأخذ مكانه من تقدّم القصة s.p.
// الكاميرا تنزل طوال القصة: المطبخ يخرج من الأعلى والغيم يطلع من تحت، ثم يخرج هو ويظهر الفرن.
import { clamp, ease, lerp, span } from '../lib/math.js';
import { hopDrop } from './performer.js';
import { createTrail } from './trail.js';
import { FLIGHT, GALLERY, LANDING } from './timeline.js';

const HERO_LAYERS = ['plate', 'b1', 'b2', 'b3', 'hook', 'mill'];

// ظهور واختفاء كل جملة من جمل المنطاد
const SAY_TIMES = [
  [0.12, 0.3, 0.74, 0.88],
  [1.24, 1.4, 1.76, 1.9],
];

const move = (node, x, y) => {
  node.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
};

export function createScenes({ s, $, $$, hero, rig, heroRig, current }) {
  const el = {
    heroCanvas: $('.hero-canvas'),
    heroStill: $('.hero-first'),
    heroShade: $('.hero-shade'),
    heroCopy: $('.hero-copy'),
    sky: $('.sky'),
    skyFar: $('.sky-far'),
    skyNear: $('.sky-near'),
    says: $$('.say'),
    flightEnd: $('.fly-end'),
    flightEndLines: $$('.fly-end span, .fly-end p'),
    gallery: $('.gallery'),
    galleryTitle: $('.g-title'),
    galleryFoot: $('.g-foot'),
    deck: $('.deck'),
    cards: $$('.card'),
    oven: $('.oven'),
    ovenImage: $('.oven img'),
    dune: $('.dune'),
    duneDay: $('.dune img'),
    duneNight: $('.dune img + img'),
    end: $('.end'),
  };
  const drawTrail = createTrail({ s, $, $$ });
  let frames = 0;
  let heroReady = false;

  // يضبط الشفافية ويخفي العنصر كلياً حين لا يُرى، ويعيد هل هو ظاهر
  const visible = new Map();
  function show(node, opacity) {
    const on = opacity > 0.004;
    if (visible.get(node) !== on) {
      visible.set(node, on);
      node.style.visibility = on ? 'inherit' : 'hidden';
    }
    if (on) node.style.opacity = opacity.toFixed(3);
    return on;
  }

  function kitchen(dt, leaving, rise) {
    const { p, H } = s;
    const on = leaving < 1 ? 1 : 0;
    if (show(el.heroCanvas, on) && heroRig.has(...HERO_LAYERS)) {
      // أثناء خروج المطبخ يكفي رسمه كل إطارين، فاللوحة نفسها هي التي تتحرك
      if (leaving === 0 || frames % 2 === 0) {
        const leave = rig.has('jump') ? span(p, 0.45, 1.05) : 0;
        hero.draw(s.t, leaving ? dt * 2 : dt, p, { speed: s.speed, leave, mouse: s.mouse });
      }
      if (!heroReady) {
        heroReady = true;
        el.heroStill.classList.add('gone');
      }
    } else if (!hero.cam) hero.cam = hero.camera(p);

    const up = -(rise ** 2.2) * H * 0.85;
    move(el.heroCanvas, 0, up);
    move(el.heroShade, 0, up);
    show(el.heroShade, rise < 0.6 ? on : 0);
    if (heroReady && !on) el.heroStill.style.display = 'none';

    const copy = 1 - span(p, 0.22, 0.6);
    show(el.heroCopy, copy);
    move(el.heroCopy, 0, -(1 - copy) * H * 0.12);
  }

  function sky(e, leaving, rise) {
    const { p, t, W, H } = s;
    const lift = ease(span(e, 0.3, 1.02));
    if (!show(el.sky, leaving > 0 && lift < 1 ? 1 : 0)) return;
    move(el.sky, 0, (1 - rise) * H * 1.36 - lift * H * 1.36);
    el.sky.style.setProperty('--veil', span(e, 0.08, 0.3).toFixed(2));
    el.sky.style.setProperty('--mist', (1 - span(p, FLIGHT + 0.2, FLIGHT + 0.5)).toFixed(2));
    // الغيوم للمنطاد فقط: تكمل صعودها وتختفي مع وصول الكروت، فتبقى خلفيتها لوناً سادة
    const clear = ease(span(p, LANDING - 0.1, LANDING + 0.6));
    const fall = span(p, 0.95, GALLERY);
    const drift = (p - 1) * W;
    show(el.skyFar, 1 - clear);
    move(el.skyFar, drift * 0.035 + t * 1.6, -fall * H * 0.24);
    show(el.skyNear, rise > 0.45 ? 1 - clear : 0);
    move(el.skyNear, drift * 0.11 + t * 4, (1 - fall) * H * 0.42 - clear * H * 0.5);
  }

  function flightCopy() {
    const q = s.p - FLIGHT;
    el.says.forEach((node, i) => {
      const [inStart, inEnd, outStart, outEnd] = SAY_TIMES[i];
      const enter = span(q, inStart, inEnd);
      const leave = span(q, outStart, outEnd);
      show(node, enter * (1 - leave));
      move(node, 0, (1 - enter) * 26 - leave * 22);
    });
    if (!show(el.flightEnd, span(q, 1.95, 2.3) * (1 - span(q, 2.98, 3.2)))) return;
    el.flightEndLines.forEach((node, i) => {
      const enter = span(q, 1.95 + i * 0.14, 2.25 + i * 0.14);
      node.style.opacity = enter;
      move(node, 0, (1 - ease(enter)) * 30);
    });
  }

  function gallery(e) {
    const { p, H, m } = s;
    const enter = ease(span(p, LANDING + 0.05, LANDING + 0.72));
    const leave = ease(span(e, 0.06, 0.6));
    if (!show(el.gallery, p > LANDING && leave < 1 ? 1 : 0)) return;
    move(el.deck, 0, (1 - enter) * H * 0.85 - leave * H * 1.05 + (e > 0 ? 0 : hopDrop(s)));

    const controls = span(p, LANDING + 0.6, LANDING + 0.95) * (1 - span(e, 0.02, 0.2));
    el.galleryTitle.style.opacity = controls;
    el.galleryFoot.style.opacity = controls;
    el.galleryFoot.style.pointerEvents = controls > 0.5 ? 'auto' : 'none';

    const gap = m.cw * (m.tall ? 0.94 : 0.86);
    el.cards.forEach((node, i) => {
      const d = i - s.deck;
      const away = Math.abs(d);
      const dip = i === current() ? s.dip : 0;
      const x = -Math.sign(d) * (Math.min(away, 1) * gap + Math.max(0, away - 1) * gap * 0.5);
      const y = dip * m.ch * 0.035;
      const z = -Math.min(away, 2.4) * m.ch * 0.36;
      const turn = clamp(d, -1.4, 1.4) * 34;
      node.style.transform =
        `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) ` +
        `rotateY(${turn.toFixed(2)}deg) rotateX(${(-dip * 5).toFixed(2)}deg)`;
      node.style.zIndex = String(20 - Math.round(away * 4));
      node.style.opacity = clamp(3 - away).toFixed(2);
      node.style.setProperty('--dim', (Math.min(away, 1.6) * 0.2).toFixed(2));
    });
  }

  function dune(e) {
    const { W, H, m } = s;
    const enter = ease(span(e, 0.02, 0.62));
    const pan = ease(span(e, 0.25, 1.15));
    s.dune.x = m.tall ? lerp(W - m.dw * 0.98, -m.dw * 0.06, pan) : (W - m.dw) / 2;
    s.dune.y = lerp(H * 1.02, H - m.dh * (m.tall ? 0.81 : 0.78), enter);
    // بلا تقريب، فتبقى المجرفة ملتصقة بالمنحدر
    el.dune.style.transform = `translate3d(${s.dune.x}px,${s.dune.y}px,0)`;
  }

  function oven(e) {
    const night = ease(span(e, 0.45, 1.05));
    if (show(el.oven, e > 0.28 ? 1 : 0)) {
      const y = (1 - ease(span(e, 0.4, 1.4))) * s.H * 0.14;
      const zoom = 1.12 - 0.06 * span(e, 0.5, 2);
      el.ovenImage.style.transform = `translate3d(0,${y.toFixed(1)}px,0) scale(${zoom.toFixed(4)})`;
    }
    if (show(el.dune, e > 0.01 ? 1 : 0)) {
      dune(e);
      show(el.duneNight, night);
      show(el.duneDay, night < 1 ? 1 : 0);
    }
    const copy = span(e, 1.5, 1.85);
    show(el.end, copy);
    move(el.end, 0, (1 - ease(copy)) * 34);
    el.end.classList.toggle('live', copy > 0.6);
  }

  return function draw(dt) {
    const e = Math.max(0, s.p - GALLERY); // ما مضى بعد الكروت
    const leaving = span(s.p, 0.95, FLIGHT + 0.2);
    const rise = ease(leaving);
    kitchen(dt, leaving, rise);
    sky(e, leaving, rise);
    drawTrail(s.p - FLIGHT);
    flightCopy();
    gallery(e);
    oven(e);
    document.documentElement.classList.toggle('on-dark', s.p < FLIGHT - 0.06 || e > 0.8);
    frames++;
  };
}
