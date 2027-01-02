// ممثل القصة: مكان واحد يقرر أين الخباز وماذا يفعل، فلا يظهر خبازان أبداً.
import { gsap } from 'gsap';
import { clamp, ease, lerp, span } from '../lib/math.js';
import { transform } from '../lib/matrix.js';
import { drawLoaf, drawPeel, drawPose, FEET, handAt } from './actor.js';
import { HERO_BAKER } from './hero-scene.js';
import { FLIGHT, FLIGHT_LENGTH, GALLERY, LANDING, LANDING_LENGTH } from './timeline.js';

// فتات كل كرت لحظة الهبوط عليه
const CRUMBS = ['sesame', 'choco', 'cream', 'sesame', 'pista'];

// مسار التزلج فوق منحدر الطحين، بإحداثيات صورة المنحدر (0..1)
const SLOPE = gsap.utils.interpolate(
  [
    [0.95, 0.195],
    [0.86, 0.252],
    [0.78, 0.345],
    [0.7, 0.482],
    [0.61, 0.592],
    [0.48, 0.636],
    [0.33, 0.632],
    [0.2, 0.645],
  ].map(([x, y]) => ({ x, y }))
);

const hopArc = (s) => {
  const air = span(s.hop, 0.1, 0.9);
  return 4 * air * (1 - air);
};
// أثناء النطة تنزل الكاميرا مع الكروت قليلاً، فيبقى الخباز كاملاً داخل الشاشة
export const hopDrop = (s) => hopArc(s) * s.H * 0.085;

// نقطة التقاط المنطاد: يمين الشاشة وفوق، ومنها يبدأ النزول
const catchPoint = (s) => ({
  x: s.W * (s.m.tall ? 0.63 : 0.79),
  y: s.H * (s.m.tall ? 0.37 : 0.49),
  size: s.m.fly * 0.78,
});

// مكان الخباز وحجمه في الرحلة. q: ما مضى منها
export function flightAt(s, q) {
  const from = catchPoint(s);
  const k = ease(span(q, 0, 2));
  const drift = span(q, 0, 0.5);
  return {
    x: lerp(from.x, s.W * (s.m.tall ? 0.5 : 0.29), k) + Math.sin(s.t * 0.7) * s.W * 0.008 * drift,
    y: lerp(from.y, s.H * (s.m.tall ? 0.45 : 0.66), k) + Math.sin(s.t * 1.1) * s.H * 0.012 * drift,
    size: lerp(from.size, s.m.fly, k),
  };
}

// s: حالة القصة المشتركة، current: رقم الكرت الحالي
export function createPerformer({ s, rig, hero, flour, topping, current }) {
  let leapt = false;

  const cardTop = () => ({ x: s.W / 2, y: s.m.top });

  // ---------- من الطاولة إلى المنطاد
  function leap() {
    const k = span(s.p, 0.8, FLIGHT - 0.02);
    if (k <= 0) {
      leapt = false;
      return;
    }
    const [fromX, fromY] = hero.toScreen(HERO_BAKER.x, HERO_BAKER.y);
    const fromSize = HERO_BAKER.size * hero.cam.k;
    if (!leapt) {
      leapt = true;
      flour.burst(fromX, fromY + fromSize * 0.1, {
        n: 90,
        speed: 420,
        size: [30, 110],
        spread: fromSize * 0.5,
        life: [0.8, 1.9],
        a: 0.5,
        g: -20,
      });
    }
    // ينط عن الطاولة وتنزل الكاميرا معه، وتهبط السمونة فوقه فيمسك حبالها دون أن يغيب عن الشاشة
    const to = catchPoint(s);
    const a = ease(k);
    const x = lerp(fromX, to.x, a);
    const y = lerp(fromY, to.y, a) - Math.sin(k * Math.PI) * s.H * (s.m.tall ? 0.12 : 0.22);
    const size = lerp(fromSize, to.size, ease(span(k, 0, 0.8)));
    const loaf = span(k, 0.5, 1);
    if (loaf > 0) {
      const above = (1 - ease(loaf)) * s.H * 0.95;
      drawLoaf(rig, { x, y: y - above, size: to.size, rot: 0.3 * (1 - loaf) - 0.05 });
    }
    drawPose(rig, 'jump', {
      x,
      y,
      size,
      rot: lerp(-0.1, 0.12, k),
      alpha: span(k, 0, 0.1),
      t: s.t,
      anim: { flail: 1 },
    });
  }

  // ---------- الطيران. q: ما مضى من الرحلة
  const swing = (q) => {
    const wide = 0.3 - 0.1 * span(q, 0.6, 2.2);
    return [wide * Math.sin(s.t * 1.55) + s.speed * 0.05, wide * 1.55 * Math.cos(s.t * 1.55)];
  };

  function fly(q) {
    const [angle, velocity] = swing(q);
    const grip = span(q, 0, 0.35);
    drawPose(rig, 'balloon', {
      ...flightAt(s, q),
      rot: -angle * grip * 0.28 - 0.05 * (1 - span(q, 0, 1.6)),
      t: s.t,
      anim: { swing: angle * grip, swingV: velocity * grip },
    });
  }

  // ---------- الهبوط على أول كرت
  function land(k) {
    const { W, H, m, t } = s;
    const from = flightAt(s, FLIGHT_LENGTH);
    const to = cardTop();
    const [angle] = swing(3);
    const go = span(k, 0.06, 0.8);
    // السمونة تطفو للأعلى خفيفةً بعد أن يتركها
    if (k < 0.9) {
      drawLoaf(rig, {
        x: from.x - W * 0.16 * ease(k),
        y: from.y - H * 1.5 * k ** 1.5,
        size: m.fly,
        rot: -angle * 0.28 - 0.25 * k,
      });
    }
    if (go <= 0) {
      drawPose(rig, 'jump', { ...from, size: m.fly, rot: 0.05, t, anim: { flail: 0.5 } });
    } else if (go < 1) {
      const arc = Math.sin(go * Math.PI);
      s.landed = false;
      drawPose(rig, 'jump', {
        x: lerp(from.x, to.x, ease(go)),
        y: lerp(from.y, to.y - m.small * FEET, go * go) - arc * H * 0.17 * (m.tall ? 0.6 : 1),
        size: lerp(m.fly, m.small, ease(go)),
        rot: lerp(0.05, 0, go) + arc * 0.35,
        t,
        squash: -0.05 * arc,
        anim: { flail: 1 },
      });
    } else {
      if (!s.landed) {
        s.landed = true;
        touchDown();
      }
      perch();
    }
  }

  // لمس الكرت: يغوص الكرت قليلاً، يتطاير الطحين، ويبدأ شغل هذا الكرت
  function touchDown() {
    const { x, y } = cardTop();
    gsap.fromTo(s, { dip: 1 }, { dip: 0, duration: 0.7, ease: 'elastic.out(1,0.42)' });
    flour.burst(x, y, { n: 16, speed: 120, size: [4, 16], spread: 70, a: 0.55 });
    flour.burst(x, y, {
      n: 14,
      speed: 150,
      size: [3, 7],
      spread: 60,
      g: 620,
      a: 1,
      drag: 0.8,
      kind: CRUMBS[current()],
    });
    topping.start(current());
  }

  // ---------- واقفاً على الكرت
  function perch() {
    if (s.hop < 1) hop();
    else if (topping.busy && topping.ready) work();
    else rest();
  }

  // قفزة نحو الكرت التالي ثم العودة معه إلى الوسط
  function hop() {
    const { m, t } = s;
    const h = s.hop;
    const { x, y } = cardTop();
    const feet = y - m.small * FEET;
    const side = -s.dir;
    const flip = side < 0;
    if (h < 0.1 || h > 0.93) {
      const crouch = h < 0.1 ? h / 0.1 : 0;
      const squash = 0.16 * (crouch || 1 - span(h, 0.93, 1) * 0.4);
      drawPose(rig, 'point', { x, y: feet, size: m.small, flip, squash, t });
      return;
    }
    const air = span(h, 0.1, 0.9);
    const arc = hopArc(s);
    const reach = Math.min(m.cw * 0.42, s.W / 2 - m.small * 0.5);
    drawPose(rig, 'jump', {
      x: x + side * reach * Math.sin(air * Math.PI),
      y: feet + hopDrop(s) - arc * m.small * 0.5,
      size: m.small,
      flip,
      rot: -side * 0.16 * Math.cos(air * Math.PI),
      squash: -0.06 * arc,
      t,
      anim: { flail: 1 },
    });
  }

  function rest() {
    const { m, t } = s;
    const { x, y } = cardTop();
    const dip = s.dip * m.ch * 0.035;
    rig.shadow(x, y + dip + 3, m.small * 0.26, m.small * 0.035, 0.45);
    drawPose(rig, topping.idle.pose, {
      x,
      y: y - m.small * FEET + dip,
      size: m.small,
      flip: topping.idle.flip,
      squash: s.dip * 0.13,
      t,
      anim: { wave: 0.8 },
    });
  }

  // على كل كرت شغلته: يرش سمسم، يشرّ شوكولا، يرش فستق أو سكر
  function work() {
    const { m, t } = s;
    const { toss, pour } = topping.act;
    const P = topping.pose();
    const top = cardTop();
    const box = { x: top.x - m.cw / 2, y: top.y };
    const dip = s.dip * m.ch * 0.035;
    const x = top.x + P.x * m.cw;
    const shake = P.on && !pour ? 0.012 * Math.sin(t * 38) : 0;
    const throwing = toss ? 0.12 + 0.5 * Math.sin(P.r * 13 + 0.8) * (P.on ? 1 : 0.15) : 0;
    let spout = null; // من أين تخرج الحبات أو الشوكولا

    rig.shadow(x, top.y + dip + 3, m.small * 0.26, m.small * 0.035, 0.45 - 0.2 * P.hop);
    drawPose(rig, toss ? 'wave' : 'point', {
      x,
      y: top.y - m.small * FEET + dip - P.hop * m.small * 0.09,
      size: m.small,
      flip: P.face < 0,
      squash: s.dip * 0.13 + shake - P.hop * 0.05,
      t,
      rot: P.face * (pour ? 0.05 : 0.03) * P.up,
      anim: toss ? { toss: throwing } : { gesture: 0, arm: P.arm * P.up },
      before: (M) => {
        spout = toss ? transform(M, handAt('wave', throwing)) : topping.tool(rig, M, P);
      },
    });
    topping.emit(s.dt, spout, P, box);
    topping.pour(rig, s.dt, spout, P, box);
  }

  // ---------- النزول على منحدر الطحين إلى الفرن. e: ما مضى بعد الكروت
  function slopeAt(v) {
    const { dw, dh } = s.m;
    const at = SLOPE(v);
    const next = SLOPE(clamp(v + 0.02));
    const prev = SLOPE(clamp(v - 0.02));
    return {
      x: s.dune.x + at.x * dw,
      y: s.dune.y + at.y * dh,
      angle: Math.atan2(next.y * dh - prev.y * dh, next.x * dw - prev.x * dw),
    };
  }

  function slide(e) {
    const { m } = s;
    const size = lerp(m.small, m.end, ease(span(e, 0.1, 1.25)));
    if (e < 0.32) {
      grabPeel(span(e, 0.03, 0.32), size);
      return;
    }
    const k = span(e, 0.32, 1.32);
    const at = slopeAt(1 - (1 - k) ** 1.8);
    const stop = span(e, 1.34, 1.62);
    if (stop <= 0) surf(at, k, size);
    else sayGoodbye(e, at, stop, size);
  }

  // يقفز عن آخر كرت ويلتقط المجرفة في الهواء
  function grabPeel(k, size) {
    const from = cardTop();
    const to = slopeAt(0);
    const x = lerp(from.x, to.x, ease(k));
    const y =
      lerp(from.y - s.m.small * FEET, to.y - size * 0.235, k * k) - Math.sin(k * Math.PI) * s.H * 0.07;
    if (k < 0.5) drawPose(rig, 'jump', { x, y, size, rot: 0.2 * k, t: s.t, anim: { flail: 1 } });
    else drawPose(rig, 'surf', { x, y, size, rot: -0.35 + 0.3 * k, t: s.t, anim: { wobble: 1.5 } });
  }

  function surf({ x, y, angle }, k, size) {
    const steep = Math.PI - Math.abs(angle);
    const rot = -Math.min(0.62, steep) + 0.2;
    rig.shadow(x, y + size * 0.015, size * 0.42, size * 0.05, 0.34);
    drawPose(rig, 'surf', { x, y: y - size * 0.235, size, rot, t: s.t, anim: { wobble: 1.4 - k } });
    const speed = Math.min(1.4, Math.abs(s.speed));
    if (speed > 0.06 && Math.random() < 0.9) {
      flour.burst(x + size * 0.3, y, {
        n: 2 + Math.round(speed * 5),
        speed: 260 * speed + 60,
        dir: -0.55,
        size: [8, 34],
        spread: 40,
        life: [0.4, 1.1],
        a: 0.55,
      });
    }
  }

  // ينزل عن المجرفة، تكمل هي انزلاقها، ويقف ملوّحاً
  function sayGoodbye(e, at, stop, size) {
    const { W, H, t } = s;
    const gone = span(e, 1.36, 1.8);
    if (gone < 1) {
      drawPeel(rig, {
        x: at.x - W * 0.5 * gone * gone - W * 0.06 * gone,
        y: at.y - size * 0.235 + H * 0.03 * gone,
        size,
        rot: 0.2,
        alpha: 1 - span(gone, 0.7, 1),
      });
    }
    const x = at.x + size * 0.2 * ease(stop);
    const y = at.y - size * FEET - Math.sin(stop * Math.PI) * size * 0.16;
    rig.shadow(x, at.y + size * 0.015, size * 0.25, size * 0.034, 0.45 * span(stop, 0.4, 1));
    if (stop < 0.62) {
      drawPose(rig, 'jump', { x, y, size, flip: true, rot: -0.1, t, anim: { flail: 0.8 } });
    } else {
      const squash = 0.12 * Math.sin(span(stop, 0.62, 1) * Math.PI);
      drawPose(rig, 'wave', { x, y, size, squash, t, anim: { wave: 1 } });
    }
  }

  function draw() {
    const after = s.p - GALLERY;
    if (s.p < FLIGHT) leap();
    else if (s.p < LANDING) fly(s.p - FLIGHT);
    else if (s.p < GALLERY) land((s.p - LANDING) / LANDING_LENGTH);
    else if (after <= 0.001) perch();
    else slide(after);
  }

  return { draw, touchDown };
}
