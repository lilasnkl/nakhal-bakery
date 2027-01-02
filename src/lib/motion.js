// زر الإيقاف في الهيدر: يجمّد حركة صفحات الرفوف والانتقال بينها.
export const motion = {
  paused: false,
  toggle() {
    motion.paused = !motion.paused;
    document.documentElement.classList.toggle('paused', motion.paused);
  },
};
