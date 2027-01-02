// قائمة «مخبوزات نخال»: بحث، وثلاثة تبويبات، وروابط صفحات الموقع.
import { allItems, categories, categoryUrl, shelfItems } from './data/catalog.js';
import { favorites } from './lib/favorites.js';
import { matches } from './lib/search.js';
import { cut, favButton, icon, WHEAT } from './ui.js';

const TABS = { kinds: 'الأصناف', items: 'كل القطع', favorites: 'المفضلة' };
const PAGES = { top: 'البداية', fly: 'رحلة المنطاد', kinds: 'الأصناف', oven: 'الفرن' };

const shellHtml = () => `
  <header>
    <h2 id="panel-title">${WHEAT}مخبوزات نخال</h2>
    <button type="button" class="shut" data-close aria-label="إغلاق">${icon('close')}</button>
  </header>
  <label class="search">
    ${icon('search')}
    <input type="search" placeholder="ابحث عن خبز، كروسان، كاتو…" aria-label="ابحث في المخبوزات"
      autocomplete="off" enterkeyhint="search">
    <kbd aria-hidden="true">/</kbd>
  </label>
  <div class="tabs" role="tablist" aria-label="عرض المخبوزات">
    ${Object.entries(TABS)
      .map(
        ([tab, name]) =>
          `<button type="button" role="tab" id="tab-${tab}" data-tab="${tab}" aria-controls="panel-list">${name}</button>`
      )
      .join('')}
  </div>
  <div class="list" id="panel-list" role="tabpanel"></div>
  <nav class="pages" aria-label="صفحات الموقع">
    ${Object.entries(PAGES)
      .map(([stop, name]) => `<a href="/" data-nav="${stop}">${name}</a>`)
      .join('')}
  </nav>`;

// الصنف يفتح صفحته نفسها التي تفتح من خارج القائمة
const kindHtml = (c) => {
  const here = location.pathname === categoryUrl(c) ? 'aria-current="page"' : '';
  return `
  <li><a href="${categoryUrl(c)}" data-link ${here}>
    ${cut(shelfItems(c)[0].key, '')}
    <span><strong>${c.name}</strong><small>${c.line}</small></span>
    <i>${icon('next')}</i>
  </a></li>`;
};
const itemHtml = (item) => `
  <li><a href="${item.url}" data-link>${cut(item.key, '')}<span>${item.title}</span></a>${favButton(
  item
)}</li>`;

const kindsHtml = (list) => (list.length ? `<ul class="kinds">${list.map(kindHtml).join('')}</ul>` : '');
const itemsHtml = (list) => (list.length ? `<ul class="items">${list.map(itemHtml).join('')}</ul>` : '');

const views = {
  kinds: () => kindsHtml(categories),
  items: () => itemsHtml(allItems()),
  favorites: () =>
    itemsHtml(allItems().filter((item) => favorites.has(item.key))) ||
    '<p>لا شيء هنا بعد. اضغط القلب على أي منتج ليبقى في هذه القائمة على جهازك.</p>',
};

function foundHtml(query) {
  const kinds = categories.filter((c) => matches(query, c.name, c.world));
  const items = allItems().filter((item) => matches(query, item.title, item.c.name));
  return kindsHtml(kinds) + itemsHtml(items) || '<p>لا يوجد منتج بهذا الاسم. جرّب كلمة أقصر.</p>';
}

export function createPanel(panel) {
  panel.innerHTML = shellHtml();
  const input = panel.querySelector('input');
  const list = panel.querySelector('.list');
  const tabs = [...panel.querySelectorAll('[data-tab]')];
  let tab = 'kinds';

  function fill() {
    const query = input.value.trim();
    list.innerHTML = query ? foundHtml(query) : views[tab]();
    list.setAttribute('aria-labelledby', `tab-${tab}`);
    tabs.forEach((button) => {
      const on = button.dataset.tab === tab;
      button.setAttribute('aria-selected', on && !query);
      button.tabIndex = on ? 0 : -1;
    });
  }
  function show(next) {
    tab = next;
    input.value = '';
    fill();
    list.scrollTop = 0;
  }

  input.addEventListener('input', () => {
    fill();
    list.scrollTop = 0;
  });
  panel.addEventListener('click', (e) => {
    const button = e.target.closest('[data-tab]');
    if (button) show(button.dataset.tab);
    // النقر خارج القائمة، أو على رابط فيها، يغلقها
    else if (e.target === panel || e.target.closest('a, [data-close]')) panel.close();
  });
  panel.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    const at = tabs.indexOf(e.target);
    if (!step || at < 0) return;
    e.preventDefault();
    const next = tabs[(at + step + tabs.length) % tabs.length];
    show(next.dataset.tab);
    next.focus();
  });

  return {
    open(next) {
      show(next);
      if (!panel.open) panel.showModal();
      tabs.find((button) => button.dataset.tab === next).focus({ focusVisible: false });
    },
    search() {
      if (!panel.open) this.open('kinds');
      input.focus();
      input.select();
    },
    // أزيل منتج من المفضلة وهي مفتوحة: يختفي من القائمة ويبقى التركيز فيها
    refresh() {
      if (!panel.open || tab !== 'favorites' || input.value.trim()) return;
      fill();
      (list.querySelector('.fav') ?? tabs[2]).focus();
    },
  };
}
