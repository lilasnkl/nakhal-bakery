// المنتجات المفضلة: تُحفظ على جهاز الزائر فقط، بلا حساب ولا إرسال.
const KEY = 'nakhal-favorites';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? [];
  } catch {
    return [];
  }
}
const keys = new Set(load());

export const favorites = {
  has: (key) => keys.has(key),
  list: () => [...keys],
  toggle(key) {
    if (!keys.delete(key)) keys.add(key);
    try {
      localStorage.setItem(KEY, JSON.stringify([...keys]));
    } catch {
      // المتصفح يمنع التخزين: تبقى المفضلة حتى إغلاق الصفحة
    }
  },
};
