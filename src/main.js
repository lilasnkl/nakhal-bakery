import '@fontsource/marhey/arabic-700.css';
import '@fontsource/baloo-bhaijaan-2/arabic-500.css';
import '@fontsource/baloo-bhaijaan-2/arabic-700.css';
import '@fontsource/baloo-bhaijaan-2/latin-500.css';
import './styles/base.css';
import './styles/home.css';
import './styles/calm.css';
import './styles/parts.css';
import './styles/header.css';
import './styles/panel.css';
import './styles/category.css';
import './styles/product.css';
import { categories } from './data/catalog.js';
import { shelfReady } from './pages/category.js';
import { startHeader } from './header.js';
import { startRouter } from './router.js';
import { brand } from './ui.js';

document.querySelector('.bar .brand').innerHTML = brand();
startHeader();
startRouter();

// بعد أن تهدأ الصفحة الأولى تُحمّل صور الرفوف صنفاً صنفاً، فيفتح الصنف فوراً
setTimeout(async () => {
  for (const c of categories) await shelfReady(c);
}, 5000);
