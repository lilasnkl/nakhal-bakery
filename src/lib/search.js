// بحث عربي متسامح: أ إ آ مثل ا، والتاء المربوطة مثل الهاء، وبلا تشكيل ولا "ال" التعريف.
const plain = (text) =>
  text
    .normalize('NFKD')
    .replace(/[\u064b-\u065f\u0670\u0640\u0653-\u0655]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();

const words = (text) =>
  plain(text)
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => (word.length > 3 ? word.replace(/^ال/, '') : word));

// كل كلمة في البحث يجب أن تظهر في أحد النصوص
export function matches(query, ...texts) {
  const text = texts.map(plain).join(' ');
  return words(query).every((word) => text.includes(word));
}
