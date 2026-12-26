/* 手機翻轉：手機直拿時把整個畫面轉 90 度變成橫式，不需要系統的自動旋轉（iPhone 也能用）。
   翻轉後觸控座標仍是螢幕座標，所以讀取位置一律透過 Flip.x、Flip.y、Flip.rect。 */
const Flip = (() => {
  const root = document.documentElement, KEY = 'zhutu.flip'; let want = false, on = false;
  try { want = localStorage.getItem(KEY) === '1'; } catch (e) { }
  const upright = () => { const t = screen.orientation && screen.orientation.type; return t && matchMedia('(pointer:coarse)').matches ? t.startsWith('portrait') : innerWidth < innerHeight; };
  const keep = v => { want = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { } };
  function apply() {
    const up = upright(); if (!up && want) keep(false); // 手機已真的轉橫，改用一般橫式
    on = up && want; const w = on ? innerHeight : innerWidth, h = on ? innerWidth : innerHeight;
    root.classList.toggle('flip', on); root.classList.toggle('upright', up); root.classList.toggle('land', h <= 500 && w <= 1080); root.classList.toggle('slim', w <= 700);
  }
  addEventListener('resize', apply); addEventListener('orientationchange', () => setTimeout(apply, 60)); apply();
  return {
    get on() { return on; }, set(v) { keep(v); apply(); },
    x: e => on ? e.clientY : e.clientX, y: e => on ? innerWidth - e.clientX : e.clientY,
    rect(el) { const r = el.getBoundingClientRect(); return on ? { left: r.top, right: r.bottom, top: innerWidth - r.right, bottom: innerWidth - r.left, width: r.height, height: r.width } : r; }
  };
})();
/* 防誤觸：連點兩下才選取。slop 是手指或滑鼠點擊時允許的晃動距離（像素） */
const Tap = {
  t: 0, x: 0, y: 0, slop: e => e.pointerType === 'touch' ? 12 : 5,
  two(e) { const n = performance.now(), x = Flip.x(e), y = Flip.y(e), ok = n - Tap.t < 500 && Math.hypot(x - Tap.x, y - Tap.y) < (e.pointerType === 'touch' ? 32 : 10); Tap.t = ok ? 0 : n; Tap.x = x; Tap.y = y; return ok; }
};
