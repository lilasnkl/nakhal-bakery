// خط الرحلة المنقّط والطيور: يطلعون من وراء الخباز حين يصل بالمنطاد إلى يسار الشاشة.
import { clamp, ease, lerp, span } from '../lib/math.js';
import { flightAt } from './performer.js';
import { FLIGHT_LENGTH, LANDING_LENGTH } from './timeline.js';

// الرسمة بمقاس شاشة عرضها 1791، والخباز في وقفته الأخيرة عند HOME وحجمه SIZE
const HOME = { x: 520, y: 480 };
const SIZE = 428;
const START = 1.4; // يبدأ الظهور وهو يقترب من مكانه على اليسار
const LINES = [
  'M-500 395C-330 372-130 352 0 328C80 313 135 292 161 262C188 231 185 204 163 204C140 204 138 231 161 262C192 300 250 313 300 312C385 309 430 280 495 254C540 236 580 230 625 238C670 247 695 255 735 254C860 250 955 155 1045 58C1085 14 1120-40 1150-110',
  'M-500 640C-330 595-90 550 0 524C70 500 140 494 203 513C244 526 250 572 227 583C205 590 196 552 205 517C218 478 280 459 342 461C420 464 470 482 530 499C600 514 680 505 735 488C850 448 905 368 995 348C1020 343 1038 343 1055 345',
];
// بُعد كل طير عن الخباز في الوقفة الأخيرة
const BIRDS = [
  { at: [385, -362], size: 32 },
  { at: [446, -400], size: 30 },
  { at: [-407, -47], size: 35 },
];

const birdHtml = ({ size }) => `
  <i class="bird" style="--size:${size}px"><svg viewBox="0 0 34 20"><path d="M2 12C7 7 13 9 18 15C20 8 26 3 32 3"/></svg></i>`;
export const trailHtml = () => `
  <div class="trail" aria-hidden="true">
    ${LINES.map((d) => `<svg class="route"><path d="${d}"/></svg>`).join('')}
    ${BIRDS.map(birdHtml).join('')}
  </div>`;

export function createTrail({ s, $, $$ }) {
  const box = $('.trail');
  const routes = $$('.route');
  const birds = $$('.bird');
  let fitted = '';
  let scale = [1, 1];

  // الرسمة تتبع حجم الخباز ومكان وقفته. على الهاتف تضيق لتبقى العقدة والطيور داخل الشاشة
  function fit() {
    const { W, H, m } = s;
    const key = `${W}x${H}`;
    if (key === fitted) return;
    fitted = key;
    const sy = m.fly / SIZE;
    const sx = m.tall ? (W * 0.5) / HOME.x : sy;
    scale = [sx, sy];
    const x = W * (m.tall ? 0.5 : 0.29) - HOME.x * sx;
    const y = H * (m.tall ? 0.45 : 0.66) - HOME.y * sy;
    routes.forEach((route) => {
      route.firstChild.setAttribute('transform', `translate(${x} ${y}) scale(${sx} ${sy})`);
    });
  }

  // q: ما مضى من الرحلة
  return function draw(q) {
    const leave = ease(span(q, FLIGHT_LENGTH - 0.15, FLIGHT_LENGTH + LANDING_LENGTH * 0.45));
    const on = q > START && leave < 1;
    box.style.visibility = on ? 'inherit' : 'hidden';
    if (!on) return;
    fit();
    const { W, H, m, t } = s;
    box.style.opacity = (1 - leave).toFixed(3);
    box.style.transform = `translate3d(0,${(-leave * H * 0.4).toFixed(1)}px,0)`;

    // الخط يمتد من وراه إلى الجهتين
    const baker = flightAt(s, Math.min(q, FLIGHT_LENGTH));
    const grow = ease(span(q, START, 2.3));
    const left = lerp(baker.x, 0, grow);
    const right = lerp(baker.x, W, grow);
    routes.forEach((route) => {
      route.style.clipPath = `inset(0 ${(W - right).toFixed(1)}px 0 ${left.toFixed(1)}px)`;
    });

    // والطيور تطير من وراه واحداً بعد الآخر، كل طير إلى مكانه
    birds.forEach((bird, i) => {
      const { at, size } = BIRDS[i];
      const out = ease(span(q, START + 0.1 + i * 0.12, 2.1 + i * 0.12));
      const x = baker.x + at[0] * scale[0] * out + Math.sin(t * 0.6 + i * 2) * 7;
      const y = baker.y + at[1] * scale[1] * out + Math.sin(t * 1.1 + i * 1.7) * 6;
      const edge = size * 0.7;
      bird.style.opacity = span(out, 0.05, 0.3).toFixed(2);
      bird.style.transform = `translate3d(${clamp(x, edge, W - edge).toFixed(1)}px,${y.toFixed(1)}px,0)`;
    });
  };
}
