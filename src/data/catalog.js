// بيانات الأصناف والمنتجات: أضف أو عدّل هنا، والصفحات والروابط تتولد وحدها.
// kind: الاسم المفرد الذي يسبق اسم المنتج في صفحته. shelfWidth: أكبر أو أصغر من 1 لمنتج أطول أو أقصر من رفاقه على الرف.
// lying: أرغفة طويلة لها صورة نائمة على الرف في public/assets/lay.
// info: اترك القيمة null حتى تصل بيانات موثوقة من صاحب المشروع.
const info = () => ({ ingredients: null, sizes: null, allergens: null, storage: null });
const img = (n) => `/assets/products/${n}.webp`;

export const categories = [
  {
    slug: 'sandwich',
    name: 'السندويش',
    lying: true,
    world: 'عالم السندويش',
    line: 'سمون يحمل كل ما تحب',
    image: '/assets/categories/sandwich.webp',
    products: [
      { slug: 'soft', name: 'خبز طري', image: img('sandwich-soft'), shelfWidth: 1.05, info: info() },
      {
        slug: 'hard',
        name: 'خبز قاسي',
        image: img('sandwich-hard-sesame'),
        info: info(),
        variants: [
          { slug: 'sesame', name: 'مع سمسم', image: img('sandwich-hard-sesame') },
          { slug: 'plain', name: 'بلا سمسم', image: img('sandwich-hard-plain'), shelfWidth: 0.93 },
        ],
      },
      { slug: 'brioche', name: 'بريوش', image: img('sandwich-brioche'), shelfWidth: 0.84, info: info() },
    ],
  },
  {
    slug: 'croissant',
    name: 'الكروسان',
    kind: 'كروسان',
    world: 'عالم الكروسان',
    line: 'طبقات تتكسر بصوتٍ خفيف',
    image: '/assets/categories/croissant.webp',
    products: [
      { slug: 'chocolate', name: 'شوكولا', image: img('croissant-chocolate'), info: info() },
      { slug: 'cheese', name: 'جبنة', image: img('croissant-cheese'), info: info() },
      { slug: 'zaatar', name: 'زعتر', image: img('croissant-zaatar'), info: info() },
      { slug: 'olive', name: 'زيتون', image: img('croissant-olive'), info: info() },
    ],
  },
  {
    slug: 'cake',
    name: 'الكاتو',
    kind: 'كاتو',
    world: 'عالم الكاتو',
    line: 'لكل مناسبة، وللأيام العادية أيضاً',
    image: '/assets/categories/cake.webp',
    products: [
      { slug: 'milk-fruit', name: 'حليب مع فواكه', image: img('cake-milk-fruit'), info: info() },
      { slug: 'milk-plain', name: 'حليب بلا فواكه', image: img('cake-milk-plain'), info: info() },
      { slug: 'chocolate-fruit', name: 'شوكولا مع فواكه', image: img('cake-chocolate-fruit'), info: info() },
      { slug: 'chocolate-plain', name: 'شوكولا بلا فواكه', image: img('cake-chocolate-plain'), info: info() },
    ],
  },
  {
    slug: 'kaak',
    name: 'الكعك',
    kind: 'كعك',
    world: 'عالم الكعك',
    line: 'رفيق الشاي من أول النهار',
    image: '/assets/categories/kaak.webp',
    products: [
      { slug: 'sesame', name: 'مع سمسم', image: img('kaak-sesame'), info: info() },
      { slug: 'plain', name: 'سادة', image: img('kaak-plain'), info: info() },
      { slug: 'milk', name: 'كعك بحليب', image: img('kaak-milk'), info: info() },
    ],
  },
  {
    slug: 'sweets',
    name: 'الحلويات',
    world: 'عالم الحلويات',
    line: 'خاتمة تستحق الانتظار',
    image: '/assets/categories/sweets.webp',
    products: [
      { slug: 'soiree', name: 'سواريهات', image: img('sweet-soiree'), info: info() },
      { slug: 'layali', name: 'ليالي', image: img('sweet-layali-concept'), info: info(), unconfirmed: true },
      { slug: 'miladi', name: 'ميلادي', image: img('sweet-miladi-concept'), info: info(), unconfirmed: true },
      { slug: 'crepe', name: 'كريب', image: img('sweet-crepe'), info: info() },
      { slug: 'cinnamon-roll', name: 'سينابون', image: img('sweet-cinnamon-roll'), info: info() },
    ],
  },
];

export const infoLabels = {
  ingredients: 'المكونات',
  sizes: 'الأحجام والأوزان',
  allergens: 'مسببات الحساسية',
  storage: 'الحفظ والتخزين',
};

export const findCategory = (slug) => categories.find((c) => c.slug === slug);
export const findProduct = (cat, slug) => cat?.products.find((p) => p.slug === slug);
export const categoryUrl = (c) => `/${c.slug}/`;
export const productUrl = (c, p, v) => `/${c.slug}/${p.slug}/${v ? `?type=${v.slug}` : ''}`;

// كل ما يوقف على الرف: المنتج، أو كل نوع منه على حدة
export const shelfItems = (c) =>
  c.products.flatMap((p) =>
    (p.variants ?? [null]).map((v) => {
      const name = v ? `${p.name} ${v.name}` : p.name;
      const key = (v?.image ?? p.image).match(/([^/]+)\.webp$/)[1];
      return {
        c,
        p,
        v,
        key,
        name,
        label: [p.name, v?.name],
        title: c.kind && !name.startsWith(c.kind) ? `${c.kind} ${name}` : name,
        shelfWidth: v?.shelfWidth ?? p.shelfWidth,
        url: productUrl(c, p, v),
      };
    })
  );
export const allItems = () => categories.flatMap(shelfItems);
export const cutUrl = (key) => `/assets/cut/${key}.webp`;
export const shelfImage = ({ c, key }) => (c.lying ? `/assets/lay/${key}.webp` : cutUrl(key));
