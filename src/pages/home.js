// الصفحة الأولى: تربط التمرير بالقصة. المشاهد في scenes.js، والخباز في performer.js، والقالب في home-view.js.
import { gsap } from 'gsap';
import { site } from '../data/site.js';
import { categories, categoryUrl } from '../data/catalog.js';
import { listener, prefersCalm, queries } from '../lib/dom.js';
import { clamp } from '../lib/math.js';
import { storyPlace } from '../lib/story-place.js';
import { Flour } from '../story/flour.js';
import { HeroScene } from '../story/hero-scene.js';
import { createPerformer } from '../story/performer.js';
import { Rig } from '../story/rig.js';
import { createScenes } from '../story/scenes.js';
import { ScrollGate } from '../story/scroll-gate.js';
import { EXIT_LENGTH, FLIGHT, GALLERY, LANDING } from '../story/timeline.js';
import { PROPS, Topping } from '../story/topping.js';
import { calmHome } from './home-calm.js';
import { storyHtml } from './home-view.js';

const MAX_SPEED = 2.6; // أقصى سرعة للقصة، بالشاشات في الثانية
const FLIP_TIME = 0.72;

export function home(root) {
  if (prefersCalm()) return calmHome(root);

  root.innerHTML = storyHtml();
  const { $, $$ } = queries(root);
  let rig;
  let heroRig;
  try {
    rig = new Rig($('.actor-canvas'));
    heroRig = new Rig($('.hero-canvas'), { dprMax: 1.75 });
  } catch {
    return calmHome(root);
  }

  const deck = $('.deck');
  const cards = $$('.card');
  const cardImage = cards[0].querySelector('img');
  const saved = storyPlace.load();

  // حالة القصة، تتشارك بها المشاهد والخباز
  const s = {
    p: 0, // تقدّم القصة بوحدة "ارتفاع شاشة"
    t: 0, // الوقت بالثواني
    dt: 0,
    speed: 0,
    W: 0,
    H: 0,
    m: {}, // مقاسات الكروت والخباز، تُحسب في layout
    mouse: [0, 0],
    dune: { x: 0, y: 0 },
    deck: saved?.cur ?? 0, // موضع الكروت، وبين رقمين أثناء القلب
    hop: 1, // تقدّم النطة بين كرتين
    dir: 1,
    dip: 0, // غوص الكرت تحت قدميه
    landed: false,
  };

  const hero = new HeroScene(heroRig);
  const flour = new Flour();
  const topping = new Topping(cards);
  const current = () => gate.cur;
  const performer = createPerformer({ s, rig, hero, flour, topping, current });
  const drawScenes = createScenes({ s, $, $$, hero, rig, heroRig, current });

  const gate = new ScrollGate({
    story: $('.story'),
    stage: $('.stage'),
    before: GALLERY,
    after: EXIT_LENGTH,
    count: categories.length,
    start: saved?.cur ?? 0,
    seen: saved?.seen ?? [0],
    canEnter: () => s.p > GALLERY - 0.06,
    onStep(i, dir) {
      gsap.killTweensOf(s, 'deck,hop');
      topping.stop();
      if (dir) {
        s.dir = dir;
        s.hop = 0;
        gsap.to(s, { deck: i, duration: FLIP_TIME, ease: 'power2.inOut' });
        gsap.to(s, { hop: 1, duration: FLIP_TIME, ease: 'none', onComplete: performer.touchDown });
      } else {
        s.deck = i;
        s.hop = 1;
      }
      updateControls();
      savePlace();
    },
  });

  const savePlace = () =>
    storyPlace.save({ cur: gate.cur, seen: [...gate.seen], y: gate.y, zone: gate.zone });

  function updateControls() {
    const i = gate.cur;
    const c = categories[i];
    const done = `${i * 25}%`;
    const open = $('.open');
    $('.fill').style.width = done;
    $('.hat').style.right = done;
    open.textContent = `${site.gallery.open} ${c.world}`;
    open.href = categoryUrl(c);
    $('.hint').textContent = gate.complete ? site.gallery.done : site.gallery.hint;
    $('[data-step="-1"]').disabled = i === 0;
    $('[data-step="1"]').disabled = i === categories.length - 1;
    $$('.track button').forEach((button, k) => {
      button.classList.toggle('seen', gate.seen.has(k));
      button.toggleAttribute('aria-current', k === i);
    });
    cards.forEach((card, k) => {
      card.classList.toggle('on', k === i);
      card.tabIndex = k === i ? 0 : -1;
      card.setAttribute('aria-hidden', String(k !== i));
    });
  }

  // ---------- المقاسات
  function layout() {
    rig.resize();
    heroRig.resize();
    const W = rig.w;
    const H = rig.h;
    const tall = W / H < 0.95;
    const top = H * (tall ? 0.315 : 0.305);
    const ch = tall
      ? Math.min(H * 0.43, W * 1.02)
      : Math.min(H * 0.5, W * 0.36, H - top - (H < 520 ? 84 : 172));
    const cw = tall ? Math.min(W * 0.86, ch * 1.25) : Math.min(ch * 1.42, W * 0.37);
    const dw = tall ? H * 1.25 : Math.max(W * 1.02, H * 1.5);
    s.W = W;
    s.H = H;
    s.m = {
      tall,
      // الكرت: عرضه وارتفاعه وموضع حافته العليا
      cw,
      ch,
      top,
      // حجم الخباز على الكرت، وفي المنطاد، وفي الوداع
      small: tall ? Math.min(H * 0.23, W * 0.46) : H * 0.255,
      fly: tall ? Math.min(H * 0.36, W * 0.62) : Math.min(H * 0.53, W * 0.36),
      end: tall ? H * 0.36 : Math.min(H * 0.6, W * 0.4),
      // منحدر الطحين
      dw,
      dh: (dw * 1100) / 2400,
    };
    deck.style.setProperty('--cw', `${cw}px`);
    deck.style.setProperty('--ch', `${ch}px`);
    deck.style.top = `${top}px`;
    $('.dune').style.width = `${dw}px`;
    $('.dune').style.height = `${s.m.dh}px`;
    layoutTopping();
  }
  const layoutTopping = () => topping.layout(s.m.cw, cardImage.offsetHeight, s.H);

  // ---------- الحلقة
  const pointer = [0, 0];
  let last = performance.now();
  let raf = 0;
  let frames = 0;
  let slowFrames = 0;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const passed = now - last;
    const dt = Math.min(0.05, passed / 1000);
    last = now;
    s.dt = dt;
    s.t += dt;

    // القصة تلحق بالتمرير بنعومة وبسرعة قصوى، فلا تضيع لقطة حتى مع التمرير السريع
    const left = gate.target - s.p;
    const v = clamp((left * (1 - Math.exp(-dt * 7))) / Math.max(dt, 1e-3), -MAX_SPEED, MAX_SPEED);
    if (Math.abs(left) < 0.0004) s.p = gate.target;
    else s.p += v * dt;
    s.speed += (v - s.speed) * Math.min(1, dt * 8);
    for (const i of [0, 1]) s.mouse[i] += (pointer[i] - s.mouse[i]) * dt * 3;

    if (s.p - GALLERY > 0.02 || s.p < LANDING) topping.stop();
    drawScenes(dt);
    flour.step(dt);
    topping.step(dt, { x: (s.W - s.m.cw) / 2, y: s.m.top }, s.H);
    rig.begin();
    performer.draw();
    flour.draw(rig);
    topping.draw(rig);
    watchSpeed(passed);
  }

  // جهاز ضعيف: نخفف الدقة والجزيئات بدل أن تتقطع الحركة
  function watchSpeed(passed) {
    frames++;
    if (passed > 26) slowFrames++;
    if (frames < 90) return;
    if (slowFrames > 45 && rig.dprMax > 1) {
      rig.dprMax = heroRig.dprMax = 1;
      flour.quality = topping.quality = 0.5;
      layout();
    }
    frames = slowFrames = 0;
  }

  // ---------- التنقل المباشر
  const veil = document.querySelector('.veil');
  function teleport(y, place) {
    gsap
      .timeline()
      .to(veil, { opacity: 1, duration: 0.28 })
      .add(() => gate.jump(y, place))
      .add(() => {
        s.speed = 0;
        arrive();
      }, '+=0.06')
      .to(veil, { opacity: 0, duration: 0.45 });
  }

  // القصة عند موضع التمرير فوراً، بلا عبور ما بينهما
  function arrive() {
    s.p = gate.target;
    s.landed = s.p >= GALLERY - 0.01;
    if (gate.zone === 'gallery') topping.start(gate.cur);
  }

  const routes = {
    top: () => teleport(0, { zone: 'before', cur: 0 }),
    fly() {
      if (gate.zone === 'before') gate.to(FLIGHT + 2.35, true);
      else teleport(FLIGHT + 2.35, { zone: 'before', cur: 0 });
    },
    kinds() {
      if (gate.zone !== 'gallery') teleport(gate.center(gate.cur), { zone: 'gallery', cur: gate.cur });
    },
    oven() {
      if (gate.complete) teleport(gate.gEnd + EXIT_LENGTH, { zone: 'exit', cur: categories.length - 1 });
      else routes.kinds();
    },
  };
  const go = (where) => routes[where]?.();

  // ---------- الأحداث
  const ac = new AbortController();
  const on = listener(ac.signal);

  function click(e) {
    const link = e.target.closest('[data-go]');
    const arrow = e.target.closest('[data-step]');
    const stop = e.target.closest('.track button');
    const card = e.target.closest('.card');
    if (link) go(link.dataset.go);
    else if (arrow) gate.move(+arrow.dataset.step);
    else if (stop) gate.walk(+stop.dataset.i);
    else if (card && +card.dataset.i !== gate.cur) {
      e.preventDefault();
      e.stopPropagation();
      gate.walk(+card.dataset.i);
    }
  }
  on(root, 'click', click, { capture: true });
  on(window, 'resize', layout);
  on(
    window,
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer[0] = (e.clientX / s.W - 0.5) * -2;
      pointer[1] = (e.clientY / s.H - 0.5) * -2;
    },
    { passive: true }
  );
  on(document, 'visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  });
  // ارتفاع الصورة يتغير حين يصل الخط، فلا تقع حبة على اسم الصنف
  const cardResize = new ResizeObserver(layoutTopping);
  cardResize.observe(cardImage);

  // ---------- البداية
  layout();
  updateControls();
  if (saved && (saved.zone === 'gallery' || saved.zone === 'exit' || saved.y > 0.05)) {
    // عودة من صفحة صنف: نفس الكرت ونفس الموضع، دون إعادة الهيرو
    const y = saved.zone === 'gallery' ? gate.center(saved.cur) : saved.y;
    gate.jump(y, { zone: saved.zone, cur: saved.cur });
    arrive();
    s.landed = true;
  } else {
    gate.zone = 'before';
    scrollTo(0, 0);
  }

  let dead = false;
  const load = (target, files) =>
    Promise.all(
      files.map(([name, file]) =>
        target.load(name, `/assets/${file}`).catch((error) => {
          if (!dead) console.warn('asset', name, error.message);
        })
      )
    );
  const actorFiles = (...names) => names.map((name) => [name, `actor/${name}.webp`]);

  async function loadAssets() {
    // الصورة الثابتة، وفيها الطاحونة، تبقى ظاهرة حتى تجهز كل طبقات المشهد الأول
    await Promise.all([load(heroRig, HeroScene.assets), load(rig, actorFiles('jump', 'balloon'))]);
    await load(rig, actorFiles('loaf', 'point', 'wave', 'surf', 'peel'));
    await load(
      rig,
      PROPS.map((name) => [name, `props/${name}.webp`])
    );
    if (!dead && rig.has('point', 'wave', ...PROPS)) await topping.warm(rig);
  }
  loadAssets();
  raf = requestAnimationFrame(frame);

  return {
    go,
    destroy() {
      dead = true;
      savePlace();
      cancelAnimationFrame(raf);
      ac.abort();
      cardResize.disconnect();
      gate.destroy();
      gsap.killTweensOf(s);
      rig.destroy();
      heroRig.destroy();
      document.documentElement.classList.remove('on-dark');
    },
  };
}
