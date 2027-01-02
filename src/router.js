// التنقل بين الصفحات دون إعادة تحميل، مع انتقال سينمائي بينها.
import { findCategory, findProduct } from './data/catalog.js';
import { prefersCalm } from './lib/dom.js';
import { motion } from './lib/motion.js';
import { storyPlace } from './lib/story-place.js';
import { category, shelfReady } from './pages/category.js';
import { product } from './pages/product.js';
import { setTitle } from './ui.js';

const app = document.getElementById('main');
const scrolls = new Map(); // موضع التمرير لكل صفحة داخلية

let page = null; // الصفحة المعروضة: { destroy, enter?, settle?, go?, key? }
let route = null;
let visits = 0;
let clicked = null; // الكرت أو المنتج الذي نُقر، ليبدأ الانتقال منه
let homeStop = null; // إلى أين تنزل القصة بعد فتح الصفحة الأولى

const LOST = `
  <section class="lost">
    <h1>هذا الرف فارغ</h1>
    <p>الصفحة التي تبحث عنها غير موجودة.</p>
    <a class="btn" href="/" data-link>كل الأصناف</a>
  </section>`;

function parse(path) {
  const [a, b] = path.split('/').filter(Boolean).map(decodeURIComponent);
  if (!a) return { name: 'home' };
  const c = findCategory(a);
  const p = b && findProduct(c, b);
  if (!c || (b && !p)) return { name: '404' };
  return p ? { name: 'product', c, p } : { name: 'category', c };
}

// ما يجب أن يجهز قبل ترك الصفحة الحالية. يعيد دالة تبني الصفحة الجديدة.
async function prepare({ name, c, p }) {
  if (name === 'home') {
    const { home } = await import('./pages/home.js');
    return () => home(app);
  }
  if (name === 'category') {
    await shelfReady(c);
    return () => category(app, c);
  }
  if (name === 'product') return () => product(app, c, p);
  return () => {
    app.innerHTML = LOST;
    return { destroy() {} };
  };
}

async function render({ pop = false } = {}) {
  const visit = ++visits;
  const next = parse(location.pathname);
  const build = await prepare(next);
  if (visit !== visits) return;

  // الرجوع من المسرح إلى الرف: يعود المنتج إلى مكانه نفسه
  const back = route?.name === 'product' && next.name === 'category' && next.c === route.c ? page?.key : null;
  const from = back ? document.querySelector('.shot') : clicked?.querySelector('.front, img');
  route = next;
  clicked = null;

  const swap = () => {
    page?.destroy();
    document.body.dataset.page = next.name;
    page = build();
    if (next.name === 'home') {
      if (homeStop) page.go(homeStop);
      homeStop = null;
    } else scrollTo(0, pop ? scrolls.get(location.pathname) ?? 0 : 0);
    if (!next.p) setTitle(next.c?.world);
  };

  if (!document.startViewTransition || !page || prefersCalm() || motion.paused) {
    swap();
    page.enter?.();
    return;
  }

  // انتقال سينمائي: الكرت يكبر ليصبح حيط الرفوف، والمنتج يطلع عن الرف ليصبح بطل المسرح
  const target = () => {
    if (back) return document.querySelector(`.item[data-key="${back}"] .front`);
    return from && document.querySelector('.shot, .wall');
  };
  const lead = (node, name) => {
    if (node) node.style.viewTransitionName = name;
  };
  let to = null;
  lead(from, 'lead');
  const transition = document.startViewTransition(async () => {
    lead(from, '');
    swap();
    if (back) page.settle?.();
    to = target();
    lead(to, 'lead');
    await to?.decode?.().catch(() => {});
  });
  transition.finished.finally(() => {
    lead(to, '');
    page?.enter?.();
  });
}

function visit(url, from = null) {
  if (url === location.pathname + location.search) return;
  scrolls.set(location.pathname, scrollY);
  clicked = from;
  history.pushState(null, '', url);
  render();
}

// روابط الهيدر: محطات في قصة الصفحة الأولى
function goToStop(stop) {
  if (page?.go) {
    page.go(stop);
    return;
  }
  if (stop === 'top') storyPlace.forget();
  else homeStop = stop;
  visit('/');
}

export function startRouter() {
  history.scrollRestoration = 'manual';
  document.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      e.preventDefault();
      goToStop(nav.dataset.nav);
      return;
    }
    const link = e.target.closest('a[data-link]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    visit(link.getAttribute('href'), link.closest('.card, .item, .kind'));
  });
  addEventListener('popstate', () => render({ pop: true }));
  render();
}
