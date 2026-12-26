/* 展示功能（預設關閉）：生長演化、圖層透視、立體空間名稱、空間導覽、平行投影、自動環繞與純淨模式。
   只改變立體的觀看方式，不會改動圖面資料；總開關關閉時，這個檔案不影響任何畫面。 */
const Show = {
  KEY: 'zhutu.show', on: false, open: true, names: true, dims: false, para: false, speed: 1, L: {}, // L：圖層狀態，'' 顯示、'g' 透視、'h' 隱藏
  spin: false, pure: false, q: 1, playing: false, fly: null, keep: null, rec: [], steps: [], rooms: [], hold: 0,
  LAYERS: { floor: '地坪', ext: '外牆與欄杆', int: '隔間牆', open: '門窗', fix: '固定設備', furn: '家具與植栽', roof: '屋頂' },
  STEP: ['基地與地坪', '外牆', '隔間牆', '門窗', '固定設備與樓梯', '家具與植栽', '屋頂'],
  FIX: /^(sink|stove|counter|fridge|island|upper|wc|basin|shower|tub|washer|stair|stairU|col|ac)$/,

  /* ---------- 開關與設定（只記在這台裝置） ---------- */
  read() {
    try { const s = JSON.parse(localStorage.getItem(Show.KEY)) || {}; Show.on = s.on === true; Show.open = s.open !== false; Show.names = s.names !== false; Show.para = s.para === true; Show.dims = s.dims === true; if ([.5, 1, 2].includes(s.speed)) Show.speed = s.speed; for (const k in Show.LAYERS) if (s.L && (s.L[k] === 'g' || s.L[k] === 'h')) Show.L[k] = s.L[k]; } catch (e) { }
    V3.para = Show.on && Show.para;
  },
  write() { const { on, open, names, dims, para, speed, L } = Show; try { localStorage.setItem(Show.KEY, JSON.stringify({ on, open, names, dims, para, speed, L })); } catch (e) { } },
  set(v) {
    Show.stop(); Bot.clear(); Show.setPure(false); Show.on = v; if (v) Show.open = true; V3.para = v && Show.para;
    const moved = !v && Show.back(); Show.write(); if (v && V3.mode !== 'orbit' || v && document.querySelector('#v3').hidden) zhutu.setMode('orbit'); else zhutu.redraw(); if (moved) V3.home();
    if (!v) { Show.rec = []; Show.steps = []; Show.rooms = []; for (const q of ['#names3', '#dims3']) { const e = document.querySelector(q); if (e) e.remove(); } }
    zhutu.ui.toast(v ? '已開啟展示功能' : '已關閉展示功能，恢復原本畫面');
  },
  stop() { Show.spin = Show.playing = false; Show.fly = null; if (Show.q < 1) { Show.q = 1; Show.pose(); } },
  back() { const k = Show.keep; Show.keep = null; if (k) { V3.all = k.all; V3.noRoof = k.noRoof; } return !!k; }, // 還原導覽前的樓層與屋頂

  /* ---------- 圖層：房子每次重建後套用 ---------- */
  ghost(m) { const s = Array.isArray(m) ? m[0] : m, c = s.map ? '#d9cdb8' : '#' + s.color.getHexString(); return (Show.gm ||= {})[c] ||= new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: .13, depthWrite: false, side: 2 }); },
  apply(o, k) {
    const st = Show.L[k]; if (!st) return; if (st === 'h') o.visible = false;
    o.traverse(m => { m.raycast = () => { }; if (st === 'g' && m.isMesh) { m.material = Show.ghost(m.material); m.castShadow = false; } else if (st === 'g' && m.isLine) m.visible = false; });
  },
  after() {
    Show.rec = []; Show.steps = []; Bot.after(); if (V3.mode !== 'orbit') { if (Bot.g) Bot.g.visible = false; return; } const S = new Map(), floors = V3.doc.floors, many = floors.length > 1 && V3.all;
    const add = (o, f, st, kind) => { const k = f * 10 + st; if (!S.has(k)) S.set(k, { t: (many && st < 6 ? floors[f].name + '・' : '') + Show.STEP[st], a: [] }); S.get(k).a.push({ o, kind, v: o.visible, y: o.position.y, s: o.scale.clone(), m: o.matrixAutoUpdate ? null : o.matrix.elements[13] }); };
    for (const F of V3.G.children) {
      if (!F.isGroup) { Show.apply(F, 'roof'); add(F, 99, 6, 'drop'); continue; }
      const i = F.userData.fi;
      for (const o of F.children) {
        const w = o.userData.wall;
        if (w) { // 牆群組：牆身與門窗分開處理
          const k = w === 'i' || w === 'g' ? 'int' : 'ext'; for (const c of o.children) { const own = w === 'r' || c.userData.slab || c.isLine; Show.apply(c, own ? k : 'open'); if (!own) add(c, i, 3, 'grow'); } add(o, i, k === 'ext' ? 1 : 2, 'rise');
        } else if (o.isGroup) { const it = o.userData.id && floors[i].items.find(t => t.id === o.userData.id), fx = !it || Show.FIX.test(CATALOG[it.type].fam); Show.apply(o, fx ? 'fix' : 'furn'); add(o, i, fx ? 4 : 5, 'grow'); }
        else { Show.apply(o, 'floor'); add(o, i, 0, 'drop'); }
      }
    }
    Show.steps = [...S.keys()].sort((a, b) => a - b).map(k => S.get(k)); const g = V3.sel && V3.items.get(V3.sel); if (g && !g.visible) V3.ring.visible = false;
    Show.rooms = G.faces(floors[V3.fi]).map(r => ({ n: r.name, x: r.c[0] / 100, z: r.c[1] / 100, a: r.area })).sort((a, b) => b.a - a.a); if (Show.q < 1) Show.pose();
  },

  /* ---------- 生長演化：q 為 0 到 1 的進度 ---------- */
  pose() {
    const n = Show.steps.length, at = Show.q * n;
    Show.steps.forEach((st, k) => {
      const lp = Math.max(0, Math.min(1, at - k)), last = Math.max(1, st.a.length - 1);
      st.a.forEach((r, j) => {
        const p = Show.q >= 1 ? 1 : Math.max(0, Math.min(1, (lp - .55 * j / last) / .45)), e = 1 - Math.pow(1 - p, 3), o = r.o, up = r.kind === 'drop' ? (1 - e) * (r.m == null && !o.isGroup ? 1.4 : 3) : 0; o.visible = r.v && p > 0;
        if (r.m != null) { o.matrix.elements[13] = r.m + up; o.matrixWorldNeedsUpdate = true; } else o.position.y = r.y + up;
        if (r.kind === 'rise') o.scale.y = r.s.y * Math.max(.001, e); else if (r.kind === 'grow') o.scale.copy(r.s).multiplyScalar(Math.max(.001, e));
      });
    });
    if (Bot.R) Bot.put(0); V3.R.shadowMap.needsUpdate = true; V3.dirty = true; const c = document.querySelector('#showcap'), b = document.querySelector('#showq'); if (c) c.textContent = Show.cap(); if (b) b.value = Show.q * 1000;
  },
  cap() { const n = Show.steps.length; if (Show.q >= 1 || !n) return '完整模型'; const k = Math.min(n - 1, Math.floor(Show.q * n)); return `${k + 1}／${n}　${Show.steps[k].t}`; },
  play() { if (Show.playing) Show.playing = false; else { if (Show.q >= 1) Show.q = 0; Show.playing = true; Show.pose(); } Show.draw(); },

  /* ---------- 每一格畫面 ---------- */
  tick(dt) {
    if (V3.mode !== 'orbit') return; Bot.tick(dt);
    if (Show.playing && Show.steps.length) { const n = Show.steps.length, sec = n * Math.max(.6, Math.min(1.3, 18 / n)); Show.q = Math.min(1, Show.q + dt * Show.speed / sec); if (Show.q >= 1) Show.playing = false; Show.pose(); if (!Show.playing) Show.draw(); }
    if (Show.fly) { const f = Show.fly; f.t = Math.min(1, f.t + dt / 1.1); const e = f.t < .5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2; for (const k in f.b) V3[k] = f.a[k] + (f.b[k] - f.a[k]) * e; if (f.t >= 1) Show.fly = null; V3.dirty = true; }
    else if (Show.spin && !Show.down && performance.now() > Show.hold) { V3.th += dt * .16; V3.dirty = true; }
  },
  done() { Show.playing = false; if (Show.q < 1) { Show.q = 1; Show.pose(); } }, // 演化停在完整模型
  cam: () => ({ tx: V3.tx, ty: V3.ty, tz: V3.tz, r: V3.r, th: V3.th, ph: V3.ph }),
  goTo(a, b) { const d = b.th - a.th; b.th = a.th + Math.atan2(Math.sin(d), Math.cos(d)); Object.assign(V3, a); Show.fly = { a, b, t: 0 }; V3.dirty = true; },
  visit(i, x, z, area) { // 飛到某個空間：多樓層改看那一層，並先拿掉屋頂
    Show.done(); if (Show.small()) { Show.open = false; Show.draw(); } const a = Show.cam(); Show.keep ||= { all: V3.all, noRoof: V3.noRoof }; V3.noRoof = true; if (V3.doc.floors.length > 1) document.querySelector(`#floors [data-floor="${i}"]`).click(); else zhutu.redraw();
    const asp = Math.min(1, V3.cam.aspect || 1); Show.goTo(a, { tx: x, ty: V3.y + .6, tz: z, r: Math.max(5, Math.min(16, 3.2 + Math.sqrt(area) * 1.5)) / Math.max(.55, asp), th: a.th, ph: .62 }); Show.draw();
  },
  whole() { Show.done(); const a = Show.cam(); if (Show.back()) zhutu.redraw(); V3.home(); Show.goTo(a, Show.cam()); },

  /* ---------- 立體空間名稱 ---------- */
  place() { // 計算名稱位置，重疊時保留較大的空間
    if (!Show.on || !Show.names || V3.mode !== 'orbit' || Show.q < 1) return []; const w = V3.el.clientWidth, h = V3.el.clientHeight, out = [], v = new THREE.Vector3(); V3.cam.updateMatrixWorld(); const tg = Bot.spots();
    for (const r of Show.rooms) { v.set(r.x, V3.y + .9, r.z).project(V3.cam); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue; const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h, W = r.n.length * 13 + 14; if ([...tg, ...out].some(o => Math.abs(o.x - x) < (o.W + W) / 2 + 2 && Math.abs(o.y - y) < 24)) continue; out.push({ n: r.n, x, y, W }); }
    return out;
  },
  labels() {
    let e = document.querySelector('#names3'); if (!e) { e = document.createElement('div'); e.id = 'names3'; V3.R.domElement.after(e); Show.bind(); } const P = Show.place(); while (e.children.length < P.length) e.append(document.createElement('span'));
    [...e.children].forEach((s, i) => { const p = P[i]; s.hidden = !p; if (!p) return; if (s.textContent !== p.n) s.textContent = p.n; s.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; }); Dim3.draw();
  },
  stamp(cv) { // 存 3D 圖片時把名稱一起畫上去
    const P = Show.place(); if (!P.length && !Dim3.busy()) return cv; const c = document.createElement('canvas'), k = cv.width / V3.el.clientWidth; c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.drawImage(cv, 0, 0); x.scale(k, k); Dim3.paint(x); x.font = '500 13px "Noto Sans TC","Microsoft JhengHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const p of P) { const W = x.measureText(p.n).width + 14; x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.roundRect(p.x - W / 2, p.y - 11, W, 22, 5); x.fill(); x.fillStyle = '#1b2a27'; x.fillText(p.n, p.x, p.y + .5); } return c;
  },

  /* ---------- 純淨模式與操作 ---------- */
  setPure(v) {
    if (Show.pure === v) return; Show.pure = v; document.documentElement.classList.toggle('pure', v); let b = document.querySelector('#unpure');
    if (v && !b) { b = document.createElement('button'); b.id = 'unpure'; b.textContent = '離開純淨模式'; b.dataset.show = 'pure'; document.querySelector('#stage').append(b); } if (!v && b) b.remove();
  },
  bind() {
    if (Show.bound) return; Show.bound = true; const c = V3.R.domElement; c.addEventListener('pointerdown', () => { Show.down = true; Show.fly = null; }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { Show.down = false; Show.hold = performance.now() + 1500; });
    c.addEventListener('wheel', () => { Show.fly = null; Show.hold = performance.now() + 1500; }, { passive: true });
  },
  small: () => document.documentElement.matches('.slim,.land'),

  /* ---------- 面板 ---------- */
  bar: () => Show.on ? `<button class="b ${Show.open ? 'on' : ''}" data-show="open">展示</button>` : '',
  box: () => `<h3>展示功能</h3><div class="btns"><button class="b ${Show.on ? '' : 'pri'}" data-show="master">${Show.on ? '關閉展示功能' : '開啟展示功能'}</button></div><p class="note">立體畫面的生長演化、圖層透視、空間名稱與導覽、尺寸標註、機器人動線、平行投影、自動環繞和純淨模式。只改變觀看方式，不會動到圖面；關閉後恢復原本畫面。</p>`,
  draw() {
    let e = document.querySelector('#showp'); const vis = Show.on && Show.open && V3.mode === 'orbit' && !document.querySelector('#v3').hidden; if (V3.mode !== 'orbit' || document.querySelector('#v3').hidden) Show.setPure(false);
    Show.dock(vis); if (!vis) { if (e) e.remove(); return; } if (!e) { e = document.createElement('section'); e.id = 'showp'; e.setAttribute('aria-label', '展示功能'); document.querySelector('#stage').append(e); }
    const sw = (k, n) => `<button class="b ${Show[k] ? 'on' : ''}" data-show="${k}" aria-pressed="${!!Show[k]}">${n}</button>`, lay = (k, n) => `<div class="sl"><span>${n}</span>${[['', '顯示'], ['g', '透視'], ['h', '隱藏']].map(([v, t]) => `<button class="${(Show.L[k] || '') === v ? 'on' : ''}" data-show="lay" data-k="${k}" data-v="${v}" aria-label="${n}${t}">${t}</button>`).join('')}</div>`;
    const top = e.querySelector('.sb') ? e.querySelector('.sb').scrollTop : 0;
    e.innerHTML = `<div class="sh"><b>展示功能</b><button data-show="open" aria-label="收合展示面板">✕</button></div><div class="sb"><h3>生長演化</h3><div class="btns"><button class="b pri" data-show="play">${Show.playing ? '暫停' : Show.q < 1 ? '繼續播放' : '播放'}</button><select id="showsp" aria-label="播放速度">${[[.5, '慢'], [1, '標準'], [2, '快']].map(([v, n]) => `<option value="${v}" ${Show.speed === v ? 'selected' : ''}>${n}</option>`).join('')}</select>${Show.q < 1 ? '<button class="b" data-show="full">完整模型</button>' : ''}</div><input type="range" id="showq" min="0" max="1000" value="${Show.q * 1000}" aria-label="演化進度"><p class="note" id="showcap">${esc(Show.cap())}</p>
<h3>觀看方式</h3><div class="btns">${sw('names', '空間名稱')}${sw('dims', '尺寸標註')}${sw('para', '平行投影')}${sw('spin', '自動環繞')}<button class="b" data-show="pure">純淨模式</button></div>${Show.dims ? '<p class="note">單位 cm。選取家具時會標出它的寬、深、高。</p>' : ''}
${Bot.box()}
<h3>圖層</h3><div class="btns"><button class="b" data-show="xray">牆體透視</button><button class="b" data-show="solid">全部顯示</button></div>${Object.entries(Show.LAYERS).filter(([k]) => k !== 'roof' || V3.doc.roof.type !== 'none').map(([k, n]) => lay(k, n)).join('')}
<h3>空間導覽</h3><div class="btns"><button class="b" data-show="whole">全景</button>${V3.doc.floors.map((f, i) => G.faces(f).map(r => `<button class="b" data-show="go" data-i="${i}" data-x="${r.c[0] / 100}" data-z="${r.c[1] / 100}" data-a="${r.area}">${V3.doc.floors.length > 1 ? esc(f.name) + ' ' : ''}${esc(r.name)}</button>`).join('')).join('')}</div>
<h3>總開關</h3><div class="btns"><button class="b del" data-show="master">關閉展示功能</button></div></div>`; e.querySelector('.sb').scrollTop = top;
  },
  dock(v) { // 面板開啟時把立體畫面讓到旁邊，並調整遠近讓房子維持完整
    const s = document.querySelector('#stage'); if (s.classList.contains('showing') === v) return; const f = () => Math.min(1.3, V3.cam.aspect), a = V3.ready && f(); s.classList.toggle('showing', v); if (a && V3.el.clientWidth) { V3.size(); V3.r = Math.min(90, V3.r * a / f()); }
  },
  act(k, d) {
    if (k === 'master') { const dl = document.querySelector('#dlg'); if (dl.open) dl.close(); return Show.set(!Show.on); }
    if (!Show.on) return;
    if (k === 'open') { Show.open = !Show.open; Show.write(); zhutu.panels(); }
    else if (k === 'play') Show.play(); else if (k === 'full') { Show.done(); Show.draw(); }
    else if (k === 'names') { Show.names = !Show.names; Show.write(); V3.dirty = true; Show.draw(); }
    else if (k === 'dims') { Show.dims = !Show.dims; V3.r = Math.min(90, V3.r * (Show.dims ? 1.2 : 1 / 1.2)); Show.write(); V3.dirty = true; Show.draw(); }
    else if (k === 'bot') Bot.start(d.k); else if (k === 'botgo') Bot.toggle(); else if (k === 'botskip') Bot.skip(); else if (k === 'botend') Bot.end();
    else if (k === 'para') { Show.para = V3.para = !Show.para; Show.write(); V3.dirty = true; Show.draw(); }
    else if (k === 'spin') { Show.spin = !Show.spin; Show.hold = 0; Show.draw(); }
    else if (k === 'pure') { Show.setPure(!Show.pure); V3.size(); }
    else if (k === 'lay' || k === 'xray' || k === 'solid') { if (k === 'lay') Show.L[d.k] = d.v; else if (k === 'solid') Show.L = {}; else Object.assign(Show.L, { ext: 'g', int: 'g' }); Show.write(); zhutu.redraw(); }
    else if (k === 'go') Show.visit(+d.i, +d.x, +d.z, +d.a); else if (k === 'whole') Show.whole();
  }
};
Show.read();
document.addEventListener('click', e => { const b = e.target.closest('[data-show]'); if (b) Show.act(b.dataset.show, b.dataset); });
document.addEventListener('input', e => { if (e.target.id === 'showq') { Show.playing = false; Show.q = e.target.value / 1000; Show.pose(); } });
document.addEventListener('change', e => { if (e.target.id === 'showsp') { Show.speed = +e.target.value; Show.write(); } else if (e.target.id === 'showq') Show.draw(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && Show.pure) { e.stopImmediatePropagation(); Show.setPure(false); } }, true);
