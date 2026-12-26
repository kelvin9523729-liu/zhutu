/* 介面與操作 */
{
const $ = s => document.querySelector(s), KEY = 'zhutu.v1', plan = $('#plan'), world = $('#world'), over = $('#over'), stage = $('#stage');
let doc, fi = 0, tool = 'select', sel = [], face = null, mode = 'plan', view = { x: -200, y: -200, s: .6 }, rooms = [], hist = [], hi = -1, clip = [], draft = null, typed = '', cur = [0, 0], ghost = null, space = false;
let zoneMode = 'block', calcTab = 'area', wallK = 'i', openT = 'door', cat = CATS[0], q = '', lib = 'furn', side = 'prop', snapOn = true, grid = 5;
const layers = { dims: true, names: true, area: true, items: true, mat: true, tags: true, shade: true, grid: true, ghost: true, under: true };
const F = () => doc.floors[fi], clone = o => JSON.parse(JSON.stringify(o)), round = v => Math.round(v * 10) / 10;
const LISTS = ['items', 'walls', 'opens', 'labels', 'dims', 'texts'];
const find = id => { for (const k of LISTS) { const o = F()[k].find(o => o.id === id); if (o) return { k, o }; } };
const picked = () => sel.map(find).filter(Boolean);
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2200); };

/* ---------- 歷程與儲存 ---------- */
try { zoneMode = localStorage.getItem('zhutu.zone') || 'block'; } catch (e) { }
/* 比對上一步：新放或移動過的家具若落在不合理的空間，依設定擋下或提醒 */
function guard() {
  if (hi < 0 || zoneMode === 'off') return true; const old = JSON.parse(hist[hi]).floors.find(f => f.id === F().id); if (!old) return true;
  const was = new Map(old.items.map(i => [i.id, i])), ch = F().items.filter(i => { const p = was.get(i.id); return !p || p.x !== i.x || p.y !== i.y; }); if (!ch.length || ch.length > 60) return true;
  for (const o of ch) { const I = Zone.infer(F(), o); if (I) toast(`已自動辨識這個空間為「${I.name}」`); }
  const R = G.faces(F()), R0 = G.faces(old);
  for (const o of ch) { const z = Zone.check(R, o); if (z.ok || !z.hard) continue; const p = was.get(o.id); if (p && !Zone.check(R0, p).ok) continue; toast(`${CATALOG[o.type].name}不能放在「${z.r.name}」，請放到：${Zone.allow(o.type)}`); return zoneMode !== 'block'; }
  return true;
}
function commit(free) {
  if (free !== true && !guard()) { doc = JSON.parse(hist[hi]); sel = sel.filter(find); render(); panels(); return false; }
  const s = JSON.stringify(doc); if (s !== hist[hi]) { hist = hist.slice(Math.max(0, hi - 80), hi + 1); hist.push(s); hi = hist.length - 1; }
  try { localStorage.setItem(KEY, s); } catch (e) { if (!commit.w) { commit.w = 1; toast('瀏覽器空間不足，請用「檔案」下載專案檔保存'); } }
  keep(); render(); panels(); return true;
}
function travel(d) { if (!hist[hi + d]) return; hi += d; doc = JSON.parse(hist[hi]); fi = Math.min(fi, doc.floors.length - 1); sel = []; face = null; try { localStorage.setItem(KEY, hist[hi]); } catch (e) { } keep(); render(); panels(); }
/* 復原紀錄寫進本機資料庫，重新整理後接續使用 */
let booted = false, keepT = 0;
const keepNow = () => { clearTimeout(keepT); keepT = 0; return Store.putHist(hist, hi).catch(e => console.warn('復原紀錄無法保存', e)); };
function keep() { if (booted) { clearTimeout(keepT); keepT = setTimeout(keepNow, 400); } }
document.addEventListener('visibilitychange', () => { if (document.hidden && keepT) keepNow(); }); addEventListener('pagehide', () => { if (keepT) keepNow(); });
const cleanStr = s => { try { return JSON.stringify(sanitize(JSON.parse(s))); } catch (e) { return null; } };
async function boot(raw, bad) {
  let old = null, was = null; try { was = localStorage.getItem('zhutu.ver'); old = await Store.getHist(); } catch (e) { }
  const changed = was !== VERSION;
  if (raw && (changed || bad)) try { // 換版後先保留更新前的原始資料，再做其他事
    let name = '未命名設計'; try { name = String(JSON.parse(raw).name || name); } catch (e) { }
    await Store.addBackup({ v: was || '1.3.2 或更早', name, doc: raw, hist: old && old.hist, hi: old && old.hi, why: 'update' });
    toast(bad ? '圖面無法讀取，原始資料已保留在版本紀錄' : `已更新到 v${VERSION}，更新前的圖面已備份`);
  } catch (e) { console.warn(e); toast('更新前備份失敗，請先用「檔案」下載專案檔'); }
  if (old && old.hist && old.hist.length) {
    const same = old.hist[old.hi] === raw, fix = a => changed ? a.map(cleanStr).filter(Boolean) : a, head = fix(old.hist.slice(0, same ? old.hi : old.hi + 1)), tail = same && hist.length === 1 ? fix(old.hist.slice(old.hi + 1)) : [];
    hist = [...head, ...hist, ...tail]; hi += head.length;
  }
  booted = true; try { localStorage.setItem('zhutu.ver', VERSION); } catch (e) { } await keepNow(); panels();
}
async function restore(b) {
  const cur = JSON.stringify(doc), d = cleanStr(b.doc); if (!d) throw new Error('備份內容無法讀取');
  await Store.addBackup({ v: VERSION, name: doc.name, doc: cur, hist, hi, why: 'restore' });
  const has = b.hist && b.hist.length, same = has && b.hist[b.hi] === b.doc, head = has ? b.hist.slice(0, same ? b.hi : b.hi + 1).map(cleanStr).filter(Boolean) : [], tail = same ? b.hist.slice(b.hi + 1).map(cleanStr).filter(Boolean) : [];
  hist = [...head, d, ...tail]; hi = head.length; doc = JSON.parse(d); fi = 0; sel = []; face = null; draft = null; try { localStorage.setItem(KEY, d); } catch (e) { }
  await keepNow(); render(); fit(); if (mode !== 'plan') { V3.home(); if (mode === 'walk') V3.enter(); } panels();
}
function load(d) { V3.noRoof = false; if (mode !== 'plan') Cine.roll(); doc = d; fi = 0; sel = []; face = null; draft = null; commit(true); fit(); if (mode !== 'plan') { V3.home(); if (mode === 'walk') V3.enter(); } }

/* ---------- 繪製 ---------- */
let raf = 0; const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
function render() {
  rooms = G.faces(F());
  if (mode === 'plan') { world.innerHTML = Plan.svg(doc, fi, { layers, rooms, edit: true, s: view.s, min: 11.5 / view.s }); place.k = lodKey(); place(); }
  else V3.build(doc, fi, sel[0]);
  overlay();
}
/* 縮放跨過級距才重算字級與細節，平移只改位移 */
const lodKey = () => Math.round(Math.log(view.s) / Math.log(1.08));
function place() {
  if (place.k !== lodKey() && world.firstChild) { place.k = lodKey(); draw(); }
  world.style.setProperty('--k', Math.max(.8, Math.min(2.2, .72 + view.s * .5)).toFixed(2));
  const { x, y, s } = view; world.setAttribute('transform', `scale(${s}) translate(${-x} ${-y})`);
  for (const [id, step, r] of [['#gs', 50, '#g1'], ['#gb', 100, '#g2']]) { const p = $(id), w = step * s; p.setAttribute('width', w); p.setAttribute('height', w); p.setAttribute('x', -x * s); p.setAttribute('y', -y * s); p.firstChild.setAttribute('d', `M0 .5H${w}M.5 0V${w}`); $(r).style.display = layers.grid && w > 13 ? '' : 'none'; }
  overlay();
}
const scr = (x, y) => [(x - view.x) * view.s, (y - view.y) * view.s];
const pt = e => { const r = Flip.rect(plan); return [(Flip.x(e) - r.left) / view.s + view.x, (Flip.y(e) - r.top) / view.s + view.y]; };
function overlay() {
  let g = ''; const A = '#d2562b', P = picked(), one = P.length === 1 ? P[0] : null, qb = $('#qbar'); let anchor = null;
  if (mode === 'plan') {
    const poly = p => 'M' + p.map(v => scr(...v).map(r2).join(' ')).join('L') + 'Z', hd = (p, id, c = 'move', r = 6) => { const [x, y] = scr(...p); return `<circle class="h" data-h="${id}" cx="${r2(x)}" cy="${r2(y)}" r="${r}" fill="#fff" stroke="${A}" stroke-width="2" style="cursor:${c}"/>`; };
    const act = ghost && CATALOG[ghost.type] ? ghost : down && down.t === 'move' && down.m >= 4 && one && one.k === 'items' ? one.o : null;
    if (act && zoneMode !== 'off' && ZONES[act.type]) {
      for (const r of rooms) { const z = Zone.check([r], { type: act.type, x: r.c[0], y: r.c[1] }); if (z.infer) continue; g += `<path d="${poly(r.poly)}" fill="${z.ok ? '#1f9d63' : '#c23a1c'}" fill-opacity="${z.ok ? .2 : .13}" stroke="${z.ok ? '#1f7a4f' : '#c23a1c'}" stroke-width="${z.ok ? 2 : 1}"/>`; }
      const z = Zone.check(rooms, act); if (!z.ok) { const [x, y] = scr(act.x, act.y); g += tag(x, y - 34, z.hard ? `${CATALOG[act.type].name}不能放在${z.r.name}` : '目前在室外'); }
    }
    if (face) { const r = G.faceAt(rooms, ...face); if (r) g += `<path d="${poly(r.net)}" fill="${A}" fill-opacity=".08" stroke="${A}" stroke-width="2"/>`; }
    for (const { k, o } of P) {
      if (k === 'items') { const c = G.corners(o); g += `<path d="${poly(c)}" fill="none" stroke="${A}" stroke-width="2"/>`; if (one) { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t = m(c[0], c[1]), a = o.rot * Math.PI / 180, z = 26 / view.s, r = [t[0] + Math.sin(a) * z, t[1] - Math.cos(a) * z]; g += `<path d="M${scr(...t).join(' ')}L${scr(...r).join(' ')}" stroke="${A}" stroke-width="2"/>` + hd(r, 'rot', 'grab', 8) + c.map((p, i) => hd(p, 'c' + i, 'nwse-resize')).join('') + [t, m(c[1], c[2]), m(c[2], c[3]), m(c[3], c[0])].map((p, i) => i ? hd(p, 'm' + i, 'pointer', 4.5) : '').join(''); anchor = c; } }
      else if (k === 'walls') { const [ux, uy] = G.dir(o), L = G.len(o); g += `<path d="${poly(G.corners({ x: (o.x1 + o.x2) / 2, y: (o.y1 + o.y2) / 2, w: L, d: o.t + 4, rot: Math.atan2(uy, ux) * 180 / Math.PI }))}" fill="${A}" fill-opacity=".25" stroke="${A}" stroke-width="2"/>`; if (one) { g += hd([o.x1, o.y1], 'p1') + hd([o.x2, o.y2], 'p2'); const [x, y] = scr((o.x1 + o.x2) / 2, (o.y1 + o.y2) / 2); g += tag(x, y - 18, lenTxt(L)); anchor = [[o.x1, o.y1], [o.x2, o.y2]]; } }
      else if (k === 'opens') { const p = G.op(F(), o); if (p) { g += `<path d="${poly(G.corners({ x: p.cx, y: p.cy, w: o.w, d: p.w.t + 6, rot: Math.atan2(p.uy, p.ux) * 180 / Math.PI }))}" fill="${A}" fill-opacity=".25" stroke="${A}" stroke-width="2"/>`; if (one) { g += hd([p.ax, p.ay], 'o1', 'ew-resize') + hd([p.bx, p.by], 'o2', 'ew-resize'); anchor = [[p.ax, p.ay], [p.bx, p.by]]; } } }
      else if (k === 'dims') { if (doc.fmt !== 'cm') g += band([o.x1, o.y1], [o.x2, o.y2]); g += hd([o.x1, o.y1], 'p1') + hd([o.x2, o.y2], 'p2'); anchor = [[o.x1, o.y1], [o.x2, o.y2]]; }
      else { const [x, y] = scr(o.x, o.y); g += `<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="${A}" stroke-width="2" stroke-dasharray="4 3"/>`; anchor = [[o.x, o.y]]; }
    }
    if (!one && P.length > 1) anchor = P.filter(p => p.k === 'items').flatMap(p => G.corners(p.o));
    if (ghost) { if (ghost.type && CATALOG[ghost.type]) g += `<g transform="translate(${scr(ghost.x, ghost.y).join(' ')}) scale(${view.s}) rotate(${ghost.rot})" opacity=".75" fill="#f8f5ef" stroke="${A}">${sym(ghost)}</g>`; else if (ghost.wall) { const t = clone(ghost); g += `<g transform="scale(${view.s}) translate(${-view.x} ${-view.y})" stroke="${A}" stroke-width="1.4">${Plan.opening(F(), t)}</g>`; const w = F().walls.find(w => w.id === ghost.wall), a = Math.round(t.p - t.w / 2), b = Math.round(G.len(w) - t.p - t.w / 2), [x, y] = scr(...G.at(w, t.p)); g += tag(x, y - 30, `${a} ｜ ${t.w}${doc.fmt === 'cm' ? '' : ' ' + Feng.read(t.w, doc.fmt).ch} ｜ ${b}`); } }
    if (draft) {
      const c = draft.end || cur, [x1, y1] = scr(...draft.a), [x2, y2] = scr(...c);
      if (draft.t === 'room') { g += `<rect x="${Math.min(x1, x2)}" y="${Math.min(y1, y2)}" width="${Math.abs(x2 - x1)}" height="${Math.abs(y2 - y1)}" fill="${A}" fill-opacity=".1" stroke="${A}" stroke-width="2"/>` + tag((x1 + x2) / 2, (y1 + y2) / 2, `${Math.round(Math.abs(c[0] - draft.a[0]))} × ${Math.round(Math.abs(c[1] - draft.a[1]))}　${(Math.abs((c[0] - draft.a[0]) * (c[1] - draft.a[1])) / 1e4 / PING).toFixed(1)} 坪`); }
      else if (draft.t === 'box') g += `<rect x="${Math.min(x1, x2)}" y="${Math.min(y1, y2)}" width="${Math.abs(x2 - x1)}" height="${Math.abs(y2 - y1)}" fill="#176b5c22" stroke="#176b5c" stroke-dasharray="5 4"/>`;
      else if (draft.b) { const o = { ...draft, off: offOf(draft, cur) }; g += `<g transform="scale(${view.s}) translate(${-view.x} ${-view.y})" stroke="${A}">${Plan.dim(...draft.a, ...draft.b, o.off, Plan.fs)}</g>`; }
      else g += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${A}" stroke-width="${draft.t === 'wall' ? Math.max(2, WALLS[wallK].t * view.s) : 2}" stroke-opacity=".6"/>` + tag((x1 + x2) / 2, (y1 + y2) / 2 - 18, typed ? typed + ' cm ⏎' : lenTxt(Math.hypot(c[0] - draft.a[0], c[1] - draft.a[1])));
      if (doc.fmt !== 'cm' && draft.t !== 'room' && draft.t !== 'box') g += band(draft.a, draft.b || c);
    }
    if (snap.pt && tool !== 'select' && tool !== 'pan') { const [x, y] = scr(...snap.pt); g += `<path d="M${x - 7} ${y - 7}h14v14h-14z" fill="none" stroke="${snap.hard ? A : '#176b5c'}" stroke-width="2"/>`; }
  } else if (one && one.k === 'items' && mode === 'orbit') anchor = 'mid';
  over.innerHTML = g;
  const show = anchor && anchor.length && !down; qb.hidden = !show; if (!show) return;
  const it = P.some(p => p.k === 'items'), op = one && one.k === 'opens';
  qb.innerHTML = (it ? '<button data-act="rl" title="逆時針">↺ 90°</button><button data-act="rr" title="R 鍵">↻ 90°</button><button data-act="flip">鏡像</button>' : '') + (op && /door|slide/.test(one.o.type) ? '<button data-act="hinge">換鉸鏈</button><button data-act="oside">換開向</button>' : '') + (it || op ? '<button data-act="dup">複製</button>' : '') + '<button data-act="del">刪除</button>';
  if (anchor === 'mid') { qb.hidden = true; return; } // 立體改用移動面板
  const b = G.bbox(anchor), [x, y] = scr((b.x0 + b.x1) / 2, b.y1), H = stage.clientHeight, W = stage.clientWidth, hw = qb.offsetWidth / 2 + 6; qb.style.bottom = 'auto'; qb.style.left = Math.max(hw, Math.min(W - hw, x)) + 'px'; qb.style.top = Math.max(8, Math.min(H - 48, y + 20)) + 'px';
}
const tag = (x, y, t, w = [...t].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 13.2 : 7.6), 18)) => `<g transform="translate(${r2(x)} ${r2(y)})"><rect x="${r2(-w / 2)}" y="-12" width="${r2(w)}" height="23" rx="5" fill="#12302b"/><text y="4.5" font-size="13" fill="#fff" text-anchor="middle">${esc(t)}</text></g>`;
const lenTxt = L => Math.round(L) + ' cm' + (doc.fmt === 'cm' ? '' : (r => `　${r.ch}・${r.sub}${r.ok ? ' 吉' : ' 凶'}`)(Feng.read(Math.round(L), doc.fmt)));
function band(a, b) { // 風水尺刻度帶
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) return ''; const [x, y] = scr(...a), an = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, s = view.s, flip = Math.abs(an) > 90.1;
  return `<g transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(an)})">` + Feng.strip(L, doc.fmt).map(t => { const w = (t.b - t.a) * s, m = (t.a + t.b) / 2 * s; return `<rect x="${r2(t.a * s)}" y="7" width="${r2(w)}" height="17" fill="${t.ok ? '#c0201a' : '#fff'}" stroke="#22302d" stroke-width=".6"/>` + (w > 11 ? `<text transform="translate(${r2(m)} 15.5)${flip ? ' rotate(180)' : ''}" y="4" font-size="${w > 14 ? 12 : 9}" text-anchor="middle" fill="${t.ok ? '#fff' : '#22302d'}">${t.ch}</text>` : ''); }).join('') + '</g>';
}
function fit() { const w = stage.clientWidth || 800, h = stage.clientHeight || 600; let b, s = 1; for (let i = 0; i < 4; i++) { b = Plan.extent(F(), layers.dims, 11.5 / s); s = Math.min(w / (b.x1 - b.x0), h / (b.y1 - b.y0)) * .97; } view = { s, x: (b.x0 + b.x1) / 2 - w / 2 / s, y: (b.y0 + b.y1) / 2 - h / 2 / s }; fit.moved = 0; place(); status(); }
function zoomAt(k, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) { fit.moved = 1; const s = Math.max(.08, Math.min(6, view.s * k)), x = cx / view.s + view.x, y = cy / view.s + view.y; view = { s, x: x - cx / s, y: y - cy / s }; place(); status(); }

/* ---------- 鎖點 ---------- */
function snap(x, y, from, skip) { // 端點 > 牆線 > 正交 > 格點
  snap.pt = null; snap.hard = false; if (!snapOn) return [x, y]; const R = 13 / view.s; let b = null;
  for (const w of F().walls) if (!skip || !skip.has(w.id)) for (const p of [[w.x1, w.y1], [w.x2, w.y2]]) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < R && (!b || d < b.d)) b = { p, d }; }
  if (b) { snap.pt = b.p; snap.hard = true; return [...b.p]; }
  let X = Math.round(x / grid) * grid, Y = Math.round(y / grid) * grid, lx = 0, ly = 0;
  if (from) { const dx = Math.abs(x - from[0]), dy = Math.abs(y - from[1]); if (dy < dx * .14 || dy < R) { Y = from[1]; ly = 1; } else if (dx < dy * .14 || dx < R) { X = from[0]; lx = 1; } }
  for (const w of F().walls) if (!skip || !skip.has(w.id)) for (const p of [[w.x1, w.y1], [w.x2, w.y2]]) { if (!lx && Math.abs(p[0] - x) < R * .7) { X = p[0]; lx = 1; } if (!ly && Math.abs(p[1] - y) < R * .7) { Y = p[1]; ly = 1; } }
  const n = G.near(F(), X, Y, R, w => !skip || !skip.has(w.id)); if (n) { const [ux, uy] = G.dir(n.w); if (Math.abs(ux) > .99) { Y = n.w.y1; } else if (Math.abs(uy) > .99) { X = n.w.x1; } else if (!from) [X, Y] = [n.p.x, n.p.y]; snap.hard = true; }
  snap.pt = [X, Y]; return [X, Y];
}
function wallSnap(o, turn) { // 家具背面貼牆
  if (!snapOn || CATALOG[o.type].low) return;
  for (let pass = 0; pass < 2; pass++) {
    let best = null;
    for (const w of F().walls) if (G.solid(w)) { const p = G.proj(w, o.x, o.y); if (p.t < -5 || p.t > p.L + 5) continue; const D = Math.abs(p.s); if (!best || D - w.t / 2 < best.g) { if (pass && Math.abs(G.dir(w)[0] * pass.ux) > .5) continue; best = { w, p, g: D - w.t / 2 }; } }
    if (!best) return; const { w, p } = best, [ux, uy] = G.dir(w), sg = Math.sign(p.s) || 1, nx = -uy * sg, ny = ux * sg;
    if (turn && CATALOG[o.type].wall && !pass && best.g < o.d / 2 + 60) o.rot = (Math.round(Math.atan2(nx, -ny) * 180 / Math.PI) + 180 + 360) % 360;
    const rel = ((o.rot - Math.atan2(uy, ux) * 180 / Math.PI) % 180 + 180) % 180, e = rel < 1 || rel > 179 ? o.d / 2 : Math.abs(rel - 90) < 1 ? o.w / 2 : null; if (e == null) return;
    const gap = best.g - e; if (Math.abs(gap) < (turn && !pass ? 60 : 14)) { o.x -= nx * gap; o.y -= ny * gap; }
    // 第二輪：貼齊相鄰的垂直牆
    if (!pass) { for (const v of F().walls) if (G.solid(v) && Math.abs(G.dir(v)[0] * ux + G.dir(v)[1] * uy) < .02) { const r = G.proj(v, o.x, o.y); if (r.t < -5 || r.t > r.L + 5) continue; const s2 = Math.sign(r.s) || 1, [vx, vy] = G.dir(v), e2 = e === o.d / 2 ? o.w / 2 : o.d / 2, g2 = Math.abs(r.s) - v.t / 2 - e2; if (Math.abs(g2) < 14) { o.x -= -vy * s2 * g2; o.y -= vx * s2 * g2; break; } } return; }
  }
}
/* 移動牆時保持相連的牆與開口 */
function keepOpens(fn) { const f = F(), abs = f.opens.map(o => { const p = G.op(f, o); return p && [o, p.cx, p.cy]; }).filter(Boolean); fn(); for (const [o, x, y] of abs) { const w = f.walls.find(w => w.id === o.wall); if (!w) continue; const L = G.len(w); o.p = Math.max(o.w / 2, Math.min(L - o.w / 2, G.proj(w, x, y).t)); } }
function movePoint(from, to) { keepOpens(() => { for (const w of F().walls) for (const k of [1, 2]) if (Math.hypot(w['x' + k] - from[0], w['y' + k] - from[1]) < 1.5) { w['x' + k] = to[0]; w['y' + k] = to[1]; } }); }

/* ---------- 指標操作 ---------- */
let down = null; const ptrs = new Map(); let pin = null;
const offOf = (d, c) => { const L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) || 1; return round((c[0] - d.a[0]) * -(d.b[1] - d.a[1]) / L + (c[1] - d.a[1]) * (d.b[0] - d.a[0]) / L); };
function ghostOpen(p) { const T = OPENS[openT], n = G.near(F(), p[0], p[1], 40, w => w.k !== 'l' && w.k !== 'r' && G.len(w) >= T.w); if (!n) return null; const L = n.p.L; let t = Math.round(n.p.t / 5) * 5; if (Math.abs(n.p.t - L / 2) < 12) t = L / 2; return { id: 'g', type: openT, wall: n.w.id, p: Math.max(T.w / 2, Math.min(L - T.w / 2, t)), w: T.w, h: Math.min(T.h, F().h), sill: T.sill, side: n.p.s >= 0 ? 1 : -1, hinge: 0 }; }
function select(id, add) { face = null; sel = !id ? [] : add ? (sel.includes(id) ? sel.filter(s => s !== id) : [...sel, id]) : sel.includes(id) ? sel : [id]; if (id) side = 'prop'; overlay(); panels(); }

plan.addEventListener('pointerdown', e => {
  plan.focus({ preventScroll: true }); plan.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [Flip.x(e), Flip.y(e)]);
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pin = Math.hypot(a[0] - b[0], a[1] - b[1]); if (down && down.t !== 'pan') { doc = JSON.parse(hist[hi]); render(); } down = null; draft = null; return; }
  const p = pt(e); cur = p; const pan = () => down = { t: 'pan', x: Flip.x(e), y: Flip.y(e), v: { ...view }, m: 0 };
  if (e.button === 1 || space || tool === 'pan') { e.preventDefault(); return pan(); } if (e.button === 2) { cancel(); return; }
  if (tool === 'select') {
    const h = e.target.closest('[data-h]'), t = e.target.closest('[data-id]');
    const on = held(p, e), tiny = on && h && h.dataset.h !== 'rot' && e.pointerType === 'touch' && Math.min(on.w, on.d) * view.s < 40;
    if (h && !tiny) { const { k, o } = picked()[0]; down = { t: 'h', h: h.dataset.h, k, o, s: clone(o), p }; return; }
    if (t || on) { const id = t && t.dataset.id; if (id && e.shiftKey) { select(id, true); return; } if (!on && !sel.includes(id)) { pan(); down.tap = { id }; return; } const P = picked(); down = { t: 'move', p, m: 0, P: P.map(x => ({ ...x, s: clone(x.o) })), join: P.length === 1 && P[0].k === 'walls' ? joined(P[0].o) : null, tap: id && !sel.includes(id) ? { id } : null }; return; }
    if (e.shiftKey) { draft = { t: 'box', a: p }; down = { t: 'box' }; return; } pan(); down.tap = { p }; return;
  }
  if (tool === 'wall') { const s = snap(...p, draft && draft.a); if (draft) addWall(draft.a, s); else draft = { t: 'wall', a: s }; typed = ''; overlay(); return; }
  if (tool === 'room') { draft = { t: 'room', a: snap(...p) }; down = { t: 'room' }; return; }
  if (tool === 'open') { const g = ghostOpen(p); if (!g) return toast('請把滑鼠移到牆上再點一下'); g.id = uid(); F().opens.push(g); ghost = null; sel = [g.id]; side = 'prop'; commit(); return; }
  if (tool === 'dim') { const s = snap(...p); if (!draft) draft = { t: 'dim', a: s }; else if (!draft.b) { if (Math.hypot(s[0] - draft.a[0], s[1] - draft.a[1]) > 1) draft.b = s; } else { F().dims.push({ id: uid(), x1: draft.a[0], y1: draft.a[1], x2: draft.b[0], y2: draft.b[1], off: offOf(draft, p) }); draft = null; commit(); } overlay(); return; }
  if (tool === 'text') { const t = { id: uid(), x: Math.round(p[0]), y: Math.round(p[1]), text: '文字註記', size: 20 }; F().texts.push(t); setTool('select'); sel = [t.id]; side = 'prop'; commit(); const i = $('[data-f=text]'); if (i) { i.focus(); i.select(); } }
});
function joined(w) { const r = []; for (const o of F().walls) if (o !== w) for (const k of [1, 2]) if (G.proj(w, o['x' + k], o['y' + k]).d < 1.5) r.push([o, k, o['x' + k], o['y' + k]]); return r; }
plan.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [Flip.x(e), Flip.y(e)]);
  if (ptrs.size === 2 && pin) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = Flip.rect(plan); zoomAt(d / pin, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pin = d; return; }
  const p = pt(e); cur = p; $('#pos').textContent = `X ${Math.round(p[0])}　Y ${Math.round(p[1])} cm`;
  if (!down) { if (tool === 'wall' || tool === 'dim') { const s = snap(...p, draft && !draft.b && draft.a); if (draft && !draft.b) draft.end = s; overlay(); } else if (tool === 'room') { snap(...p); overlay(); } else if (tool === 'open') { ghost = ghostOpen(p); overlay(); } return; }
  if (down.t === 'pan') { const dx = Flip.x(e) - down.x, dy = Flip.y(e) - down.y; down.m = Math.max(down.m, Math.hypot(dx, dy)); if (down.tap && down.m < Tap.slop(e)) return; fit.moved = 1; view.x = down.v.x - dx / view.s; view.y = down.v.y - dy / view.s; place(); return; }
  if (down.t === 'box') { draft.end = p; overlay(); return; } if (down.t === 'room') { draft.end = snap(...p); overlay(); return; }
  const dx = p[0] - (down.p || p)[0], dy = p[1] - (down.p || p)[1];
  if (down.t === 'move') {
    down.m = Math.max(down.m, Math.hypot(dx, dy) * view.s); if (down.m < (down.lim = Tap.slop(e))) return; const g = v => snapOn ? Math.round(v / grid) * grid : round(v), many = down.P.length > 1;
    if (many && down.P.some(x => x.k === 'walls')) { const mx = g(dx), my = g(dy); for (const { k, o, s } of down.P) if (k === 'walls' || k === 'dims') { o.x1 = s.x1 + mx; o.x2 = s.x2 + mx; o.y1 = s.y1 + my; o.y2 = s.y2 + my; } else if (k !== 'opens') { o.x = s.x + mx; o.y = s.y + my; } return draw(); }
    for (const { k, o, s } of down.P) {
      if (k === 'items') { o.x = many ? s.x + g(dx) : g(s.x + dx); o.y = many ? s.y + g(dy) : g(s.y + dy); if (!many) wallSnap(o); }
      else if (k === 'labels' || k === 'texts') { o.x = Math.round(s.x + dx); o.y = Math.round(s.y + dy); }
      else if (k === 'dims') { o.off = round(s.off + (dx * -(s.y2 - s.y1) + dy * (s.x2 - s.x1)) / (Math.hypot(s.x2 - s.x1, s.y2 - s.y1) || 1)); }
      else if (k === 'opens') { const n = G.near(F(), p[0], p[1], 60 / view.s + 20, w => w.k !== 'l' && w.k !== 'r' && G.len(w) >= o.w), w = n ? n.w : F().walls.find(w => w.id === o.wall), t = G.proj(w, ...p), L = t.L; o.wall = w.id; o.p = Math.max(o.w / 2, Math.min(L - o.w / 2, g(t.t))); }
      else if (k === 'walls') { const [ux, uy] = G.dir(s); let d = g(dx * -uy + dy * ux); const mx = -uy * d, my = ux * d; const op = F().opens.map(a => { const q = G.op(F(), a); return [a, q.cx, q.cy]; }); down.op ||= op; o.x1 = s.x1 + mx; o.y1 = s.y1 + my; o.x2 = s.x2 + mx; o.y2 = s.y2 + my; for (const [w, i, x, y] of down.join) { w['x' + i] = x + mx; w['y' + i] = y + my; } for (const [a, x, y] of down.op) { const w = F().walls.find(w => w.id === a.wall); if (w === o) continue; a.p = Math.max(a.w / 2, Math.min(G.len(w) - a.w / 2, G.proj(w, x, y).t)); } }
    }
    return draw();
  }
  if (down.t === 'h') { handle(p, e.shiftKey); draw(); }
});
function handle(p, free) {
  const { h, k, o, s } = down;
  if (h === 'rot') { let a = Math.atan2(p[0] - o.x, -(p[1] - o.y)) * 180 / Math.PI; a = free ? Math.round(a) : Math.round(a / 15) * 15; o.rot = (a + 360) % 360; }
  else if (k === 'items') { // 對側固定，拖曳改尺寸
    const a = s.rot * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), lx = (p[0] - s.x) * c + (p[1] - s.y) * n, ly = -(p[0] - s.x) * n + (p[1] - s.y) * c;
    const [sx, sy] = { c0: [-1, -1], c1: [1, -1], c2: [1, 1], c3: [-1, 1], m1: [1, 0], m2: [0, 1], m3: [-1, 0] }[h], st = free ? 1 : 5; let w = s.w, d = s.d;
    if (sx) w = Math.max(10, Math.round((s.w / 2 + sx * lx) / st) * st); if (sy) d = Math.max(10, Math.round((s.d / 2 + sy * ly) / st) * st); o.w = w; o.d = d; const mx = sx * (w - s.w) / 2, my = sy * (d - s.d) / 2; o.x = round(s.x + mx * c - my * n); o.y = round(s.y + mx * n + my * c);
  } else if (k === 'walls') { const a = h === 'p1' ? [o.x1, o.y1] : [o.x2, o.y2], b = h === 'p1' ? [o.x2, o.y2] : [o.x1, o.y1], sk = new Set(F().walls.filter(w => w === o || [[w.x1, w.y1], [w.x2, w.y2]].some(q => Math.hypot(q[0] - a[0], q[1] - a[1]) < 1.5)).map(w => w.id)), t = snap(...p, b, sk); if (Math.hypot(t[0] - b[0], t[1] - b[1]) > 10) movePoint(a, t); }
  else if (k === 'dims') { const t = snap(...p), i = h[1]; o['x' + i] = t[0]; o['y' + i] = t[1]; }
  else { const w = F().walls.find(w => w.id === o.wall), L = G.len(w), t = Math.max(0, Math.min(L, Math.round(G.proj(w, ...p).t / 5) * 5)); let a = s.p - s.w / 2, b = s.p + s.w / 2; if (h === 'o1') a = Math.min(t, b - 40); else b = Math.max(t, a + 40); o.w = b - a; o.p = (a + b) / 2; }
}
/* 按在已選取的家具範圍內就算抓住它，不會被疊在上面或旁邊的物件搶走 */
const held = (p, e) => { const m = (e.pointerType === 'touch' ? 10 : 0) / view.s; const h = picked().find(({ k, o }) => { if (k !== 'items') return false; const a = o.rot * Math.PI / 180, x = p[0] - o.x, y = p[1] - o.y; return Math.abs(x * Math.cos(a) + y * Math.sin(a)) <= o.w / 2 + m && Math.abs(y * Math.cos(a) - x * Math.sin(a)) <= o.d / 2 + m; }); return h && h.o; };
let tips = 0; const tapTip = () => { if (tips > 2) return; const at = Tap.t; setTimeout(() => { if (Tap.t === at) { tips++; toast('連點兩下才會選取'); } }, 520); };
function up(e) {
  ptrs.delete(e.pointerId); if (ptrs.size < 2) pin = null; const d = down; down = null; if (!d) return;
  if (d.tap && d.m < Tap.slop(e) && e.type === 'pointerup') { // 點一下只取消選取，連點兩下才選取
    if (!Tap.two(e)) { if (sel.length || face) { sel = []; face = null; panels(); } if (d.tap.id) tapTip(); }
    else if (d.tap.id) select(d.tap.id);
    else { sel = []; face = null; const r = G.faceAt(rooms, ...d.tap.p); if (r) { if (r.label) sel = [r.label.id]; else face = d.tap.p; side = 'prop'; } panels(); }
  }
  if (d.t === 'pan') { overlay(); return; }
  if (d.t === 'box') { const b = G.bbox([draft.a, draft.end || draft.a]), f = F(), inb = (x, y) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1; draft = null; sel = [...f.items.filter(o => inb(o.x, o.y)), ...f.walls.filter(w => inb(w.x1, w.y1) && inb(w.x2, w.y2)), ...f.labels.filter(o => inb(o.x, o.y)), ...f.texts.filter(o => inb(o.x, o.y))].map(o => o.id); overlay(); panels(); return; }
  if (d.t === 'room') { const [x1, y1] = draft.a, [x2, y2] = draft.end || draft.a; draft = null; if (Math.abs(x2 - x1) > 40 && Math.abs(y2 - y1) > 40) { const n = [[x1, y1, x2, y1], [x2, y1, x2, y2], [x2, y2, x1, y2], [x1, y2, x1, y1]]; n.forEach(c => pushWall(...c)); if (wallK === 'e') { wallK = 'i'; toast('外牆完成，接下來會畫隔間牆'); } commit(); } else overlay(); return; }
  if (d.t === 'move' && d.m < (d.lim || 5)) { overlay(); return; } commit();
}
plan.addEventListener('pointerup', up); plan.addEventListener('pointercancel', up); plan.addEventListener('contextmenu', e => e.preventDefault());
plan.addEventListener('dblclick', e => { if (tool === 'wall') cancel(); });
plan.addEventListener('wheel', e => { e.preventDefault(); const r = Flip.rect(plan); zoomAt(Math.exp(-e.deltaY * .0014), Flip.x(e) - r.left, Flip.y(e) - r.top); }, { passive: false });
function pushWall(x1, y1, x2, y2) { // 已有同線牆時不重複
  if (F().walls.some(w => { const a = G.proj(w, x1, y1), b = G.proj(w, x2, y2); return a.d < 1.5 && b.d < 1.5; })) return;
  F().walls.push({ id: uid(), x1, y1, x2, y2, k: wallK, t: WALLS[wallK].t });
}
function addWall(a, b) { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 8) return; const closed = F().walls.some(w => [[w.x1, w.y1], [w.x2, w.y2]].some(p => Math.hypot(p[0] - b[0], p[1] - b[1]) < 1.5)); pushWall(...a, ...b); draft = closed ? null : { t: 'wall', a: b }; typed = ''; commit(); }
function cancel() { draft = null; typed = ''; ghost = null; snap.pt = null; if (tool !== 'select') setTool('select'); else { sel = []; face = null; panels(); } overlay(); }

/* ---------- 指令 ---------- */
const rotate = d => { const P = picked().filter(p => p.k === 'items'); if (!P.length) return; const b = G.bbox(P.flatMap(p => G.corners(p.o))), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, a = d * Math.PI / 180; for (const { o } of P) { if (P.length > 1) { const x = o.x - cx, y = o.y - cy; o.x = round(cx + x * Math.cos(a) - y * Math.sin(a)); o.y = round(cy + x * Math.sin(a) + y * Math.cos(a)); } o.rot = (o.rot + d + 360) % 360; } commit(); };
function del() { const s = new Set(sel); if (!s.size) return; const f = F(); for (const k of LISTS) f[k] = f[k].filter(o => !s.has(o.id)); const w = new Set(f.walls.map(w => w.id)); f.opens = f.opens.filter(o => w.has(o.wall)); sel = []; commit(); }
function paste(list, off = 30) { const ids = []; for (const { k, o } of list) { if (k === 'walls' || k === 'labels') continue; const n = clone(o); n.id = uid(); if (k === 'opens') { const w = F().walls.find(w => w.id === n.wall); if (!w) continue; const L = G.len(w), t = n.p + n.w + 20; n.p = t + n.w / 2 <= L ? t : Math.max(n.w / 2, n.p - n.w - 20); } else if (k === 'dims') n.off += 30; else { n.x += off; n.y += off; } F()[k].push(n); ids.push(n.id); } if (ids.length) { sel = ids; commit(); } }
function transform(kind) { // 整層旋轉或鏡像
  const f = F(), b = G.wallBox(f); if (!b) return; const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, T = kind === 'rot' ? (x, y) => [round(cx - (y - cy)), round(cy + (x - cx))] : (x, y) => [round(2 * cx - x), y];
  for (const w of [...f.walls, ...f.dims]) { [w.x1, w.y1] = T(w.x1, w.y1); [w.x2, w.y2] = T(w.x2, w.y2); if (kind !== 'rot' && 'off' in w) w.off = -w.off; } for (const o of [...f.items, ...f.labels, ...f.texts]) [o.x, o.y] = T(o.x, o.y);
  if (kind === 'rot') f.items.forEach(i => i.rot = (i.rot + 90) % 360); else { f.items.forEach(i => { i.rot = (360 - i.rot) % 360; i.flip = !i.flip; }); f.opens.forEach(o => o.side = -(o.side || 1)); } commit(); fit();
}
const TOUCH = matchMedia('(pointer:coarse)').matches, AREA = 16e6; // 手機瀏覽器的畫布約以 1600 萬像素為上限
const save = (name, data, type) => {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (TOUCH && navigator.canShare) { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') download(name, blob); }); return; } }
  download(name, blob);
};
const download = (name, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('已匯出 ' + name); };
const fname = x => doc.name.replace(/[\\/:*?"<>|]/g, '_') + x;
function png(svg, w, h, name, k = Math.min(4, 6000 / Math.max(w, h))) { if (TOUCH) k = Math.min(k, Math.sqrt(AREA / w / h)); const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); c.toBlob(b => save(name, b)); }; i.onerror = () => toast('圖片產生失敗，請改用 SVG 匯出'); i.src = URL.createObjectURL(new Blob([svg.replace('<svg ', `<svg data-k="${r2(k)}" `).replace(/(<svg [^>]*?) width="[\d.]+(?:mm)?" height="[\d.]+(?:mm)?"/, `$1 width="${w * k}" height="${h * k}"`)], { type: 'image/svg+xml' })); }
const ACT = {
  calc() { const e = $('#calc'); e.hidden = !e.hidden; if (!e.hidden) drawCalc(); drawBar(); },
  autozone() { const p = picked()[0]; if (p && p.k === 'items') relocate([p.o]); },
  fixzones() { relocate(F().items.filter(o => !Zone.check(rooms, o).ok)); },
  undo: () => travel(-1), redo: () => travel(1), rl: () => rotate(-90), rr: () => rotate(90), del, dup: () => paste(picked()),
  flip() { picked().forEach(p => p.k === 'items' && (p.o.flip = !p.o.flip)); commit(); }, hinge() { const o = picked()[0].o; o.hinge = o.hinge ? 0 : 1; commit(); }, oside() { const o = picked()[0].o; o.side = -(o.side || 1); commit(); },
  zin: () => mode === 'plan' ? zoomAt(1.25) : V3.zoom(.8), zout: () => mode === 'plan' ? zoomAt(.8) : V3.zoom(1.25), fit: () => mode === 'plan' ? fit() : V3.home(),
  templates: tplDialog, file: fileDialog, sheet: sheetDialog, close: () => $('#dlg').close(),
  addfloor() { const s = F(), n = newFloor(doc.floors.length + 1 + 'F', s.h), m = {}; n.walls = clone(s.walls.filter(w => w.k === 'e' || w.k === 'c')).map(w => (m[w.id] = uid(), w.id = m[w.id], w)); doc.floors.push(n); fi = doc.floors.length - 1; sel = []; commit(); fit(); toast('已新增 ' + n.name + '，並帶入下層外牆'); },
  delfloor() { if (doc.floors.length < 2) return toast('至少要保留一層'); doc.floors.splice(fi, 1); fi = Math.max(0, fi - 1); sel = []; commit(); toast('已刪除樓層，可按復原救回'); },
  rotall: () => transform('rot'), mirall: () => transform('mir'),
  new() { load(newDoc()); $('#dlg').close(); setTool('room'); wallK = 'e'; libTab('open'); toast('用「矩形」拉出外牆開始畫'); },
  json: () => save(fname('.json'), JSON.stringify(doc), 'application/json'), open: () => $('#fjson').click(), under: () => $('#fimg').click(), nounder() { doc.under = null; commit(); $('#dlg').close(); },
  svg: () => save(fname(`-${F().name}.svg`), Plan.file(doc, fi, layers).s, 'image/svg+xml'), png() { const f = Plan.file(doc, fi, layers); png(f.s, f.w, f.h, fname(`-${F().name}.png`)); }, dxf: () => save(fname(`-${F().name}.dxf`), Plan.dxf(doc, fi), 'application/dxf'),
  shot() { toast('正在輸出 3D 圖片，請稍候'); setTimeout(() => fetch(V3.shot(TOUCH ? Math.min(3840, Math.sqrt(AREA * V3.el.clientWidth / V3.el.clientHeight)) : 3840)).then(r => r.blob()).then(b => save(fname('-3D.png'), b)), 80); }, csv, home: () => V3.home(), walkhome() { V3.enter(); mini(); }, walklevel() { V3.wp = 0; V3.dirty = true; }, reroll() { Cine.roll(); V3.light(); panels(); }, roofoff() { V3.noRoof = !V3.noRoof; render(); panels(); }, allf() { V3.all = true; sel = []; render(); V3.frame(); panels(); }, topv: () => V3.home('top'), front: () => V3.home('front'),
  print() { const P = Plan.PAPER[paper]; $('#printbox').innerHTML = `<style>@media print{@page{size:${paper} landscape;margin:0}#printbox svg{width:${P.W}mm;height:${P.H - 1}mm}}</style>` + sheet(); $('#dlg').close(); setTimeout(() => window.print(), 80); }, sheetsvg: () => save(fname(`-${paper}.svg`), sheet(), 'image/svg+xml'), sheetpng() { const P = Plan.PAPER[paper], px = v => Math.floor(v * 96 / 25.4); png(sheet(), px(P.W), px(P.H), fname(`-${paper}.png`), 3.125); },
  lib: () => { $('#side').classList.remove('open'); $('#lib').classList.toggle('open'); }, side: () => { $('#lib').classList.remove('open'); $('#side').classList.toggle('open'); }
};
function csv() { const R = [['空間', 'm²', '坪'], ...doc.floors.flatMap(f => G.faces(f).map(r => [f.name + ' ' + r.name, r.area.toFixed(2), (r.area / PING).toFixed(2)])), [], ['編號', '門窗', '寬', '高', '窗台高', '數量'], ...G.schedule(doc).map(s => [s.code, OPENS[s.o.type].name, s.o.w, s.o.h, s.o.sill, s.n]), [], ['家具設備', '寬', '深', '高', '數量'], ...furn().map(x => [x.n, x.o.w, x.o.d, x.o.h, x.c])]; save(fname('-數量表.csv'), '\ufeff' + R.map(r => r.map(c => { c = String(c); if (/^[=+@-]/.test(c)) c = "'" + c; return '"' + c.replace(/"/g, '""') + '"'; }).join()).join('\r\n'), 'text/csv'); }
const furn = () => { const m = new Map(); doc.floors.forEach(f => f.items.forEach(o => { const k = [o.type, o.w, o.d].join(); m.has(k) ? m.get(k).c++ : m.set(k, { n: CATALOG[o.type].name, o, c: 1 }); })); return [...m.values()]; };

/* ---------- 對話框 ---------- */
const dlg = (t, h) => { const d = $('#dlg'); d.innerHTML = `<div class="dh"><h2>${t}</h2><button data-act="close" class="b">關閉</button></div><div class="db">${h}</div>`; if (!d.open) d.showModal(); };
function relocate(L) { const miss = []; let n = 0; for (const o of L) { const s = Zone.spot(F(), o.type, { id: o.id, w: o.w, d: o.d, h: o.h, elev: o.elev || 0 }); if (s) { o.x = s.o.x; o.y = s.o.y; o.rot = s.o.rot; n++; } else miss.push(CATALOG[o.type].name); } if (n) commit(); toast(miss.length ? `${miss.join('、')}找不到放得下的合適空間` : `已把 ${n} 件家具移到合適空間`); }
let thumbs; function tplDialog() {
  thumbs ||= TEMPLATES.map(t => { const d = fromTemplate(t.id), b = G.wallBox(d.floors[0]); return `<svg viewBox="${b.x0 - 30} ${b.y0 - 30} ${b.x1 - b.x0 + 60} ${b.y1 - b.y0 + 60}">${Plan.svg(d, 0, { layers: { dims: false, names: false, tags: false } })}</svg>`; });
  dlg('選擇範本', `<p class="note" style="margin-top:0">套用後會取代目前圖面，按「復原」可以回到原本的設計。</p><div class="tg">${TEMPLATES.map((t, i) => `<button data-tpl="${t.id}">${thumbs[i]}<div><b>${t.name}</b><span>${t.size}・${t.who}</span></div></button>`).join('')}<button data-act="new"><svg viewBox="0 0 200 150"><path d="M50 40H150V110H50Z" fill="none" stroke="#8d9b96" stroke-width="2" stroke-dasharray="7 5"/><path d="M100 62v26M87 75h26" stroke="#d2562b" stroke-width="3"/></svg><div><b>空白圖面</b><span>從外牆開始自己畫</span></div></button></div>
<h3>格局與尺寸的參考依據</h3><p class="note">範本由本軟體依下列公開資料重新配置，屬示範用的假資料，並非任何設計師的原圖。實際興建請由建築師與結構技師簽證。</p><p class="note"><a href="https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0070115" target="_blank" rel="noopener">建築技術規則建築設計施工編</a>（採光、通風、淨高、樓梯、欄杆）｜<a href="https://kb.nkba.org/uploads/2022/05/Kitchen-Planning-Guidelines.pdf" target="_blank" rel="noopener">NKBA 廚房規劃指引</a>（工作三角）｜<a href="https://www.pro360.com.tw/guide/living_room_size" target="_blank" rel="noopener">PRO360 客廳尺寸</a>（沙發、茶几、走道）｜<a href="https://www.housefeel.com.tw/article/21%e6%88%bf-%e5%b0%8f%e4%b8%89%e6%88%bf-%e4%b8%89%e6%88%bf-3%e6%88%bf2%e5%bb%b31%e8%a1%9b-3%e6%88%bf1%e5%bb%b32%e8%a1%9b/" target="_blank" rel="noopener">好房網 三房格局比較</a>（房間坪數）｜<a href="https://cedreo.com/blog/40-ft-container-house/" target="_blank" rel="noopener">Cedreo 40 呎貨櫃屋</a>（貨櫃配置）</p>`);
}
function fileDialog() { dlg('檔案', `<h3>專案</h3><div class="btns"><button class="b pri" data-act="json">下載專案檔</button><button class="b" data-act="open">開啟專案檔</button><button class="b" data-act="new">新的空白圖面</button></div><p class="note">圖面會自動存在這台裝置裡，不會同步到其他裝置。換裝置或清除瀏覽資料前，請先下載專案檔。</p><h3>匯出 ${esc(F().name)} 平面圖</h3><div class="btns"><button class="b" data-act="png">PNG 圖片</button><button class="b" data-act="svg">SVG 向量</button><button class="b" data-act="dxf">DXF（AutoCAD）</button><button class="b" data-act="csv">數量表 CSV</button></div><h3>描圖底圖</h3><div class="btns"><button class="b" data-act="under">匯入平面圖照片</button>${doc.under ? '<button class="b del" data-act="nounder">移除底圖</button>' : ''}</div><p class="note">匯入後在「屬性」面板輸入圖片的實際寬度，就能照著描牆。</p>${Show.box()}${PWA.box()}<h3>版本</h3><div class="btns"><button class="b" data-act="version">v${VERSION} 版本紀錄</button></div>`); }
let sheetScale = 100, paper = 'A3'; try { if (localStorage.getItem('zhutu.paper') === 'A4') paper = 'A4'; } catch (e) { }
const sheet = () => Plan.sheet(doc, fi, sheetScale, layers, paper); function sheetDialog() { sheetScale = Plan.fit(doc, fi, layers, paper); sheetDraw(); }
function sheetDraw() { const m = Plan.fit(doc, fi, layers, paper); dlg('出圖', `<div class="btns" style="margin-top:0"><label class="row" style="margin:0;grid-template-columns:auto 104px"><span>紙張</span><select class="f" id="paper">${Object.keys(Plan.PAPER).map(k => `<option value="${k}" ${k === paper ? 'selected' : ''}>${k} 橫式</option>`).join('')}</select></label><label class="row" style="margin:0;grid-template-columns:auto 110px"><span>比例</span><select class="f" id="scale">${[30, 50, 75, 100, 125, 150, 200, 250, 300, 500].map(s => `<option value="${s}" ${s === sheetScale ? 'selected' : ''}>1 : ${s}</option>`).join('')}</select></label><button class="b pri" data-act="print">列印／存成 PDF</button><button class="b" data-act="sheetpng">PNG</button><button class="b" data-act="sheetsvg">SVG</button></div>${sheetScale < m ? '<p class="note">這個比例放不下整張圖，建議 1 : ' + m + ' 以上。</p>' : ''}<div id="sheetview">${sheet()}</div>`); }

/* ---------- 左側資料庫 ---------- */
const I = { select: 'M5 3l14 8-6 2-3 6z', pan: 'M12 3v18M3 12h18M12 3l-3 3m3-3l3 3M12 21l-3-3m3 3l3-3M3 12l3-3m-3 3l3 3M21 12l-3-3m3 3l-3 3', wall: 'M3 7h18v10H3zM3 12h18M9 7v5M15 12v5', room: 'M4 5h16v14H4z', open: 'M5 20V5h2M7 20h12M7 5a13 13 0 0 1 12 15', dim: 'M4 7v10M20 7v10M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3', text: 'M5 6h14M12 6v13', calc: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01', lib: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', side: 'M4 6h16M4 12h16M4 18h10' };
const TOOLS = [['select', '選取', 'V'], ['pan', '移動', 'H'], ['wall', '畫牆', 'W'], ['room', '矩形', 'B'], ['open', '門窗', 'O'], ['dim', '標尺寸', 'D'], ['text', '文字', 'T']];
const HINT = { select: '連點兩下選取物件，選取後可移動、旋轉、縮放；拖曳可平移畫面，Shift＋拖曳框選', pan: '拖曳移動畫面，滾輪縮放', wall: '點一下起點、再點終點；畫線時直接輸入數字＋Enter 指定長度，Esc 結束', room: '拖曳拉出一個矩形空間', open: '在左側選門窗款式，移到牆上點一下放置', dim: '依序點兩個點，再點一下決定標註線位置', text: '點一下放置文字' };
function setTool(t) {
  if (mode === 'orbit' && (t === 'select' || t === 'pan')) { V3.tool = t; if (t === 'pan') { sel = []; face = null; } panels(); overlay(); return; }
  tool = t; draft = null; ghost = null; typed = ''; snap.pt = null; if (t !== 'select') { sel = []; face = null; } if (mode !== 'plan' && t !== 'select') setMode('plan'); if (t === 'wall' || t === 'room' || t === 'open') lib = 'open'; panels(); overlay(); }
function libTab(t) { lib = t; panels(); }
const thumb = c => { const o = { type: c.id, w: c.w, d: c.d, h: c.h }, m = Math.max(c.w, c.d * 1.6) * .62; return `<svg viewBox="${-m} ${-m * .63} ${m * 2} ${m * 1.26}"><g fill="#f8f5ef" stroke="#3a4a45" stroke-width="${r2(m / 60)}">${sym(o)}</g></svg>`; };
function drawLib() {
  document.querySelectorAll('#libtabs button').forEach(b => b.classList.toggle('on', b.dataset.lib === lib)); const el = $('#libbody');
  if (lib === 'furn') { const key = 'furn' + cat + q; if (el.dataset.k === key) return; el.dataset.k = key; const L = Object.values(CATALOG).filter(c => q ? c.name.includes(q) || c.cat.includes(q) : c.cat === cat); el.innerHTML = `<input class="f" id="q" type="search" placeholder="搜尋家具設備" value="${esc(q)}"><div class="chips">${CATS.map(c => `<button data-cat="${c}" class="${!q && c === cat ? 'on' : ''}">${c}</button>`).join('')}</div><div class="grid">${L.map(c => `<button class="card" data-item="${c.id}">${thumb(c)}<span>${c.name}</span><small>${c.w}×${c.d}×${c.h}</small></button>`).join('') || '<p class="note">找不到符合的項目</p>'}</div><p class="note">拖曳到圖面，靠近牆會自動轉向並貼齊；點一下會自動放到合適的空間。</p>`; return; }
  el.dataset.k = '';
  if (lib === 'open') { el.innerHTML = `<h3>牆的種類</h3><div class="btns">${Object.entries(WALLS).map(([k, w]) => `<button class="b ${wallK === k ? 'on' : ''}" data-wall="${k}">${w.name}${w.t ? ' ' + w.t : ''}</button>`).join('')}</div><p class="note">「開放分界線」只切分面積，不會長出實體牆，適合客餐廳。</p><h3>門窗</h3><div class="grid">${Object.entries(OPENS).map(([k, o]) => { const f = { walls: [{ id: 'w', x1: -150, y1: 0, x2: 150 + o.w, y2: 0, t: 14 }], opens: [] }, p = { type: k, wall: 'w', p: 150 + o.w / 2, w: o.w, side: 1, hinge: 0 }, m = o.w * .75 + 25; return `<button class="card ${tool === 'open' && openT === k ? 'on' : ''}" data-open="${k}"><svg viewBox="${o.w / 2 - m} ${-m * .3} ${m * 2} ${m * 1.26}"><path d="M-900 0H1200" stroke="#4d5c58" stroke-width="14"/><g stroke="${INK}" stroke-width="${r2(m / 60)}">${Plan.opening(f, p)}</g></svg><span>${o.name}</span><small>${o.w}×${o.h}</small></button>`; }).join('')}</div>`; return; }
  const r = doc.roof; el.innerHTML = `<h3>室內風格</h3><div class="grid">${Object.entries(STYLES).map(([k, s]) => `<button class="card ${doc.style === k ? 'on' : ''}" data-style="${k}"><span style="display:flex;height:34px;border-radius:4px;overflow:hidden">${[s.wall, s.floor, s.main, s.wood, s.acc].map(c => `<i style="flex:1;background:${c}"></i>`).join('')}</span><span>${s.name}</span></button>`).join('')}</div>
<h3>屋頂</h3><div class="btns">${Object.entries(ROOFS).map(([k, n]) => `<button class="b ${r.type === k ? 'on' : ''}" data-roof="${k}">${n}</button>`).join('')}</div>${r.type === 'none' ? '<p class="note">選一種屋頂後，切到「立體」就看得到。</p>' : `${r.type === 'flat' ? '' : `<div class="row"><span>斜度 ${r.pitch}°</span><input type="range" min="4" max="45" value="${r.pitch}" data-r="pitch" aria-label="斜度"></div>`}<div class="row"><span>出簷 ${r.over} cm</span><input type="range" min="0" max="150" step="5" value="${r.over}" data-r="over" aria-label="出簷"></div><div class="row"><span>範圍</span><label><input type="checkbox" data-r="cover" ${r.cover ? 'checked' : ''}>連露臺一起蓋</label></div><h3>屋頂顏色</h3><div class="sw">${['#3b4145', '#4b5558', '#8a4a35', '#b5532f', '#5a4a3f', '#2f5d50', '#28598a', '#c8c6bd'].map(c => `<button style="background:${c}" class="${r.color === c ? 'on' : ''}" data-rcol="${c}" aria-label="屋頂顏色 ${c}"></button>`).join('')}</div>`}`;
}

/* ---------- 右側面板 ---------- */
const num = (l, f, v, u = 'cm', step = 1) => `<div class="row"><span>${l}</span><input class="f" type="number" step="${step}" data-f="${f}" value="${round(v)}" aria-label="${l}（${u}）"></div>`;
const fengRow = (f, l, v) => { const k = doc.fmt === 'ding' ? 'ding' : 'lu', r = Feng.read(v, k), [a, b] = Feng.near(v, k); return `<div class="luck"><span>${l} ${round(v)}</span><b class="${r.ok ? 'red' : ''}">${r.ch}・${r.sub}${r.edge ? '（近交界）' : ''}</b><div>${[a, b].filter(Boolean).map(n => `<button class="b" data-luck="${f},${n}" title="改成 ${n} cm，${Feng.read(n, k).ch}">${n}</button>`).join('')}</div></div>`; };
const fengBox = L => `<h3>${RULERS[doc.fmt === 'ding' ? 'ding' : 'lu'].name}</h3>${L.map(a => fengRow(...a)).join('')}<p class="note">紅字為吉。右側是最近的吉數，點一下直接套用。</p>`;
const fmtBox = () => `<h3>標尺寸格式</h3><div class="btns">${Object.entries(FMTS).map(([k, n]) => `<button class="b ${doc.fmt === k ? 'on' : ''}" data-fmt="${k}">${n}</button>`).join('')}</div>${doc.fmt === 'cm' ? '' : '<p class="note">紅字為吉、黑字為凶。圖面、出圖與匯出檔都會一起標示。</p>'}`;
const LAY = { dims: '自動尺寸與軸線', names: '空間名稱', area: '面積', items: '家具設備', mat: '地坪材質', tags: '門窗編號', shade: '牆體陰影', grid: '格線', ghost: '下層牆線' };
function drawSide() {
  document.querySelectorAll('#sidetabs button').forEach(b => b.classList.toggle('on', b.dataset.side === side)); const el = $('#sidebody'), P = picked(); let h = '';
  if (side === 'check') { const A = audit(doc), n = { bad: 0, warn: 0, ok: 0 }; A.forEach(a => n[a.lv]++); const mis = F().items.filter(o => !Zone.check(rooms, o).ok).length; h = (mis ? `<div class="btns"><button class="b pri" data-act="fixzones">把 ${mis} 件放錯的家具移到合適空間</button></div>` : '') + `<h3>${n.bad ? n.bad + ' 項需要修正' : '沒有必須修正的項目'}</h3><p class="note">${n.warn} 項建議、${n.ok} 項合格。點項目可跳到位置。</p>${A.map(a => `<button class="chk ${a.lv}" data-go="${a.fi},${a.id || ''}"><i>${{ bad: '×', warn: '!', ok: '✓' }[a.lv]}</i><b>${esc(a.t)}</b><span>${esc(a.msg)}<br>${a.ref}</span></button>`).join('')}<p class="note">僅為規劃階段的初步檢查，不能取代建築師簽證。</p>`; }
  else if (side === 'qty') { const t = doc.floors.flatMap(f => G.faces(f).map(r => ({ ...r, f: f.name }))), inn = t.filter(r => r.use !== 'out').reduce((s, r) => s + r.area, 0), wl = doc.floors.reduce((s, f) => s + f.walls.filter(G.solid).reduce((q, w) => q + G.len(w) * f.h - f.opens.filter(o => o.wall === w.id).reduce((k, o) => k + o.w * o.h, 0), 0), 0) / 1e4; h = `<h3>空間面積（淨面積）</h3><table><tr><th>空間</th><th class="n">m²</th><th class="n">坪</th></tr>${t.map(r => `<tr><td>${doc.floors.length > 1 ? r.f + ' ' : ''}${esc(r.name)}</td><td class="n">${r.area.toFixed(2)}</td><td class="n">${(r.area / PING).toFixed(2)}</td></tr>`).join('')}<tfoot><tr><td>室內合計</td><td class="n">${inn.toFixed(2)}</td><td class="n">${(inn / PING).toFixed(2)}</td></tr></tfoot></table><p class="note">牆面單面面積約 ${wl.toFixed(1)} m²（已扣門窗）</p><h3>門窗表</h3><table><tr><th>編號</th><th>種類</th><th class="n">寬×高</th><th class="n">數量</th></tr>${G.schedule(doc).map(s => `<tr><td>${s.code}</td><td>${OPENS[s.o.type].name}</td><td class="n">${s.o.w}×${s.o.h}</td><td class="n">${s.n}</td></tr>`).join('')}</table><h3>家具設備</h3><table><tr><th>品項</th><th class="n">寬×深</th><th class="n">數量</th></tr>${furn().map(x => `<tr><td>${x.n}</td><td class="n">${x.o.w}×${x.o.d}</td><td class="n">${x.c}</td></tr>`).join('')}</table><div class="btns"><button class="b" data-act="csv">匯出 CSV</button></div>`; }
  else if (P.length > 1) h = `<h3>已選 ${P.length} 個物件</h3><div class="btns"><button class="b" data-act="rr">旋轉 90°</button><button class="b" data-act="dup">複製</button><button class="b del" data-act="del">刪除</button></div>`;
  else if (P.length || face) {
    const { k, o } = P[0] || {}, r = k === 'labels' ? rooms.find(r => r.label === o) : face && G.faceAt(rooms, ...face);
    if (k === 'items') h = `<h3>${CATALOG[o.type].name}</h3>${zoneNote(o)}${num('寬', 'w', o.w)}${num('深', 'd', o.d)}${num('高', 'h', o.h)}${num('離地', 'elev', o.elev || 0)}${num('角度', 'rot', o.rot, '度')}<div class="row"><span>縮放</span><div class="btns" style="margin:0"><button class="b" data-sc=".9">−10%</button><button class="b" data-sc="1.1">＋10%</button><button class="b" data-sc="0">原尺寸</button></div></div>${num('X', 'x', o.x)}${num('Y', 'y', o.y)}<h3>顏色</h3><div class="sw">${['', '#d8cbb8', '#a9bcc4', '#7f9c78', '#c2643c', '#6c7378', '#e0a83e', '#7b4b52', '#f4f4f1', '#33424a'].map(c => `<button data-col="${c}" class="${(o.color || '') === c ? 'on' : ''}" style="background:${c || 'linear-gradient(135deg,#fff 46%,#c33 48%,#c33 52%,#fff 54%)'}" aria-label="${c || '跟隨風格'}"></button>`).join('')}</div><div class="btns"><button class="b" data-act="rr">旋轉 90°</button><button class="b" data-act="flip">鏡像</button><button class="b" data-act="dup">複製</button><button class="b del" data-act="del">刪除</button></div>${fengBox([['w', '寬', o.w], ['d', '深', o.d], ['h', '高', o.h]])}`;
    else if (k === 'walls') h = `<h3>${WALLS[o.k].name}</h3><div class="row"><span>種類</span><select class="f" data-f="k">${Object.entries(WALLS).map(([a, w]) => `<option value="${a}" ${a === o.k ? 'selected' : ''}>${w.name}</option>`).join('')}</select></div>${num('長度', 'len', G.len(o))}${o.k === 'l' ? '' : num('厚度', 't', o.t)}${o.k === 'r' ? num('欄杆高', 'h', o.h || 110) : ''}${G.solid(o) && o.k !== 'g' ? `<div class="row"><span>牆面顏色</span><input type="color" data-f="color" value="${o.color || STYLES[doc.style].wall}"></div>` : ''}<p class="note">拖曳牆身會連同相接的牆一起移動。</p><div class="btns"><button class="b del" data-act="del">刪除</button></div>`;
    else if (k === 'opens') h = `<h3>${o._c || ''} ${OPENS[o.type].name}</h3><div class="row"><span>款式</span><select class="f" data-f="type">${Object.entries(OPENS).map(([a, w]) => `<option value="${a}" ${a === o.type ? 'selected' : ''}>${w.name}</option>`).join('')}</select></div>${num('寬', 'w', o.w)}${num('高', 'h', o.h)}${num('窗台高', 'sill', o.sill)}${num('距牆端', 'edge', o.p - o.w / 2)}<div class="btns"><button class="b" data-act="hinge">換鉸鏈側</button><button class="b" data-act="oside">換開向</button><button class="b del" data-act="del">刪除</button></div>${fengBox([['w', '淨寬', o.w], ['h', '淨高', o.h]])}<p class="note">請以門窗框內側的淨寬、淨高為準。</p>`;
    else if (k === 'texts') h = `<h3>文字註記</h3><input class="f" data-f="text" value="${esc(o.text)}" aria-label="文字">${num('字高', 'size', o.size)}<div class="btns"><button class="b del" data-act="del">刪除</button></div>`;
    else if (k === 'dims') h = `<h3>尺寸標註</h3>${num('偏移', 'off', o.off)}<p class="note">長度 ${lenTxt(G.len(o))}</p>${fmtBox()}<div class="btns"><button class="b del" data-act="del">刪除</button></div>`;
    else if (r) h = `<h3>空間</h3><input class="f" data-f="name" value="${esc(r.name)}" aria-label="空間名稱" maxlength="20"><div class="row"><span>用途</span><select class="f" data-f="use">${Object.entries(USES).map(([a, u]) => `<option value="${a}" ${a === r.use ? 'selected' : ''}>${u[0]}</option>`).join('')}</select></div><div class="row"><span>地坪</span><select class="f" data-f="mat">${Object.entries(MATS2).map(([a, n]) => `<option value="${a}" ${a === r.mat ? 'selected' : ''}>${n}</option>`).join('')}</select></div><table><tr><td>淨面積</td><td class="n">${r.area.toFixed(2)} m²</td></tr><tr><td>坪數</td><td class="n">${(r.area / PING).toFixed(2)} 坪</td></tr><tr><td>牆中心線面積</td><td class="n">${(r.gross / 1e4).toFixed(2)} m²</td></tr></table>`;
    else h = '<p class="note">這個標籤不在封閉空間內。</p><div class="btns"><button class="b del" data-act="del">刪除標籤</button></div>';
  } else h = (tool === 'dim' ? fmtBox() : '') + `<h3>${esc(F().name)} 樓層</h3>${num('樓層高', 'fh', F().h)}<div class="btns"><button class="b" data-act="rotall">整層轉 90°</button><button class="b" data-act="mirall">左右鏡像</button><button class="b" data-act="addfloor">新增樓層</button>${doc.floors.length > 1 ? '<button class="b del" data-act="delfloor">刪除此層</button>' : ''}</div>${doc.under ? `<h3>描圖底圖</h3>${num('實際寬度', 'uw', doc.under.w)}${num('X', 'ux', doc.under.x)}${num('Y', 'uy', doc.under.y)}<div class="row"><span>透明度</span><input type="range" min=".1" max="1" step=".05" data-f="uop" value="${doc.under.op}" aria-label="底圖透明度"></div>` : ''}${tool === 'dim' ? '' : fmtBox()}<h3>家具合理區</h3><div class="btns">${[['block', '放錯就擋下'], ['warn', '只提醒'], ['off', '關閉']].map(([k, n]) => `<button class="b ${zoneMode === k ? 'on' : ''}" data-zone="${k}">${n}</button>`).join('')}</div><p class="note">拖曳家具時，綠色是可放的空間，紅色是不合理的空間。未命名的空間會依家具自動辨識用途。</p><h3>鎖點</h3><div class="row"><span>自動鎖點</span><label><input type="checkbox" data-snap ${snapOn ? 'checked' : ''}>開啟</label></div><div class="row"><span>移動間距</span><select class="f" data-grid>${[1, 5, 10, 30].map(g => `<option ${g === grid ? 'selected' : ''} value="${g}">${g} cm</option>`).join('')}</select></div><h3>顯示圖層</h3>${Object.entries(LAY).map(([k, n]) => `<div class="row" style="grid-template-columns:1fr"><label><input type="checkbox" data-lay="${k}" ${layers[k] ? 'checked' : ''}>${n}</label></div>`).join('')}<h3>快速鍵</h3><p class="note">R 旋轉、Del 刪除、Ctrl+D 複製、方向鍵微調（Shift 為 10 cm）、W 畫牆、O 門窗、空白鍵平移</p>`;
  if (el.contains(document.activeElement) && document.activeElement.type === 'range') return; const y = el.scrollTop, key = side + sel.join() + face; el.innerHTML = h; el.scrollTop = drawSide.k === key ? y : 0; drawSide.k = key;
}
function drawBar() {
  $('#tools').innerHTML = TOOLS.map(([k, n, s]) => `<button data-tool="${k}" class="${(mode === 'plan' ? tool : mode === 'orbit' ? V3.tool || 'select' : '') === k ? 'on' : ''}" title="${n}（${s}）"><svg viewBox="0 0 24 24"><path d="${I[k]}"/></svg>${n}</button>`).join('') + `<button data-act="calc" class="${$('#calc').hidden ? '' : 'on'}" title="坪數換算與風水尺"><svg viewBox="0 0 24 24"><path d="${I.calc}"/></svg>換算</button><button class="mob" data-act="lib"><svg viewBox="0 0 24 24"><path d="${I.lib}"/></svg>物件庫</button><button class="mob" data-act="side"><svg viewBox="0 0 24 24"><path d="${I.side}"/></svg>屬性</button><button class="spin" data-act="spin" title="切換橫幅或直立畫面"><svg viewBox="0 0 24 24"><rect x="8.5" y="6.5" width="7" height="11" rx="1.5"/><path d="M4 14a8.5 8.5 0 0 0 5.5 6.5M4 14l-1.8 2.4M4 14l2.6 1.4M20 10a8.5 8.5 0 0 0-5.5-6.5M20 10l1.8-2.4M20 10l-2.6-1.4"/></svg>${Flip.on ? '直立' : '橫幅'}</button>`;
  document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  $('#floors').innerHTML = doc.floors.map((f, i) => `<button data-floor="${i}" class="${i === fi && !(mode === 'orbit' && V3.all && doc.floors.length > 1) ? 'on' : ''}">${esc(f.name)}</button>`).join('') + '<button data-act="addfloor" title="新增樓層" aria-label="新增樓層">＋</button>';
  $('[data-act=undo]').disabled = hi < 1; $('[data-act=redo]').disabled = hi >= hist.length - 1; if (document.activeElement !== $('#docname')) $('#docname').value = doc.name;
  plan.setAttribute('class', tool === 'select' ? 'sel' : tool === 'pan' ? 'pan' : 'draw');
  const bar = $('#v3bar'); if (mode === 'orbit') bar.innerHTML = `<div class="sg" role="group" aria-label="拖曳方式"><button class="b ${V3.tool === 'pan' ? '' : 'on'}" data-tool="select">旋轉視角</button><button class="b ${V3.tool === 'pan' ? 'on' : ''}" data-tool="pan">移動視角</button></div>${doc.floors.length > 1 ? `<div class="sg" role="group" aria-label="觀看樓層"><button class="b ${V3.all ? 'on' : ''}" data-act="allf">全屋</button>${doc.floors.map((f, i) => `<button class="b ${!V3.all && i === fi ? 'on' : ''}" data-floor="${i}" title="只看 ${esc(f.name)}">${esc(f.name)}</button>`).join('')}</div>` : ''}<button class="b" data-act="home">重設視角</button><button class="b opt" data-act="topv">俯視</button><button class="b opt" data-act="front">正面</button><label>屋頂<select id="v3roof">${Object.entries(ROOFS).map(([k, n]) => `<option value="${k}" ${doc.roof.type === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>風格<select id="v3style">${Object.entries(STYLES).map(([k, s]) => `<option value="${k}" ${doc.style === k ? 'selected' : ''}>${s.name}</option>`).join('')}</select></label>${doc.roof.type !== 'none' && (V3.all || doc.floors.length < 2) ? `<button class="b ${V3.noRoof ? 'on' : ''}" data-act="roofoff" title="只改變觀看方式，不會刪除屋頂設定">${V3.noRoof ? '裝回屋頂' : '拿掉屋頂'}</button>` : ''}${doc.roof.type === 'none' || V3.noRoof || !V3.all && doc.floors.length > 1 ? `<label class="opt">牆高<input type="range" id="v3cut" min="15" max="100" value="${V3.cut}"></label>` : ''}<label class="opt">日照 <span id="hr">${V3.hour}:00</span><input type="range" id="v3sun" min="7" max="17" value="${V3.hour}"></label>${Cine.on ? `<label>風景<select id="v3scene"><option value="" ${Cine.pick ? '' : 'selected'}>隨機${Cine.pick ? '' : '：' + Cine.sc.n}</option>${Object.entries(SCENES).map(([k, s]) => `<option value="${k}" ${Cine.pick === k ? 'selected' : ''}>${s.n}</option>`).join('')}</select></label>${Cine.pick ? '' : '<button class="b" data-act="reroll" title="隨機換一種屋外風景">換風景</button>'}` : ''}<label>畫質<select id="v3cine"><option value="1" ${Cine.on ? 'selected' : ''}>電影級</option><option value="" ${Cine.on ? '' : 'selected'}>標準</option></select></label><button class="b" data-act="shot">存 3D 圖片</button>${Show.bar()}`;
  else if (mode === 'walk') bar.innerHTML = `<label>面板透明度 <span id="padpc">${padT}%</span><input type="range" id="v3pad" min="0" max="90" step="5" value="${padT}" aria-label="操控面板透明度"></label><label>W A S D 或方向鍵走動，拖曳轉頭，點小地圖換位置</label>${Cine.on ? `<label>風景<select id="v3scene"><option value="" ${Cine.pick ? '' : 'selected'}>隨機${Cine.pick ? '' : '：' + Cine.sc.n}</option>${Object.entries(SCENES).map(([k, s]) => `<option value="${k}" ${Cine.pick === k ? 'selected' : ''}>${s.n}</option>`).join('')}</select></label>${Cine.pick ? '' : '<button class="b" data-act="reroll" title="隨機換一種屋外風景">換風景</button>'}` : ''}<button class="b" data-act="shot">存圖片</button>`;
}
/* ---------- 立體：選取與方向鍵移動 ---------- */
const sel3 = () => mode === 'orbit' ? picked().filter(p => p.k === 'items').map(p => p.o) : [];
function drawSel3() { // 選取外框的顏色跟著擺放檢查
  $('#v3').classList.toggle('panning', mode === 'orbit' && V3.tool === 'pan'); if (mode !== 'orbit' || !V3.ready || V3.sel === sel[0]) return;
  V3.sel = sel[0]; const o = sel3()[0]; V3.ring.material.color.set(!o || zoneMode === 'off' || Zone.check(rooms, o).ok ? '#1f9d63' : '#e02a10'); V3.mark(); V3.dirty = true;
}
function nudge3(sx, sy, step) { // 依目前視角換算方向；放開時才寫入紀錄
  const S = sel3(); if (!S.length) return V3.pan(-sx * 40, -sy * 40); const [ax, ay] = V3.axis(sx, sy);
  for (const o of S) { o.x += ax * step; o.y += ay * step; show3(o); }
}
function show3(o) { V3.ring.material.color.set(zoneMode === 'off' || Zone.check(rooms, o).ok ? '#1f9d63' : '#e02a10'); const g = V3.items.get(o.id); if (g) { g.position.x = o.x / 100; g.position.z = o.y / 100; } V3.R.shadowMap.needsUpdate = true; V3.mark(); }
function status() { const inn = rooms.filter(r => r.use !== 'out').reduce((s, r) => s + r.area, 0); $('#hint').textContent = mode === 'plan' ? HINT[tool] : mode === 'orbit' ? (sel3().length ? '拖曳家具或按方向鍵移動（Shift 一次 10 cm），R 旋轉，Esc 取消選取' : V3.tool === 'pan' ? '拖曳或按方向鍵移動視角，滾輪縮放；連點兩下選取家具' : '拖曳旋轉、滾輪縮放，按 H 或右鍵拖曳可移動視角；連點兩下選取家具後可拖曳移動') : '按住 Shift 走快一點'; $('#sum').textContent = `${F().name} 室內 ${(inn / PING).toFixed(1)} 坪（${inn.toFixed(1)} m²）　${mode === 'plan' ? Math.round(view.s * 100) + '%' : ''}`; }
function panels() { drawBar(); drawLib(); drawSide(); drawSel3(); status(); Show.draw(); }

const zoneNote = o => { const z = Zone.check(rooms, o); return ZONES[o.type] ? `<p class="note ${z.ok ? '' : 'wrong'}">${z.ok ? (z.r ? `位於「${esc(z.r.name)}」，擺放合理。` : '') : `${z.hard ? `不適合放在「${esc(z.r.name)}」` : '目前在室外'}，可放：${Zone.allow(o.type)}。`}</p>${z.ok ? '' : '<div class="btns"><button class="b pri" data-act="autozone">自動移到合適空間</button></div>'}` : ''; };
/* ---------- 換算計算機 ---------- */
const cv = { m2: '100', ping: '', w: '360', d: '420', len: '90', last: 'm2' };
function drawCalc() {
  const e = $('#calc'), R = doc.floors.flatMap(f => G.faces(f).map(r => [(doc.floors.length > 1 ? f.name + ' ' : '') + r.name, r.area])), tb = (k, n) => `<button data-ctab="${k}" class="${calcTab === k ? 'on' : ''}">${n}</button>`;
  e.innerHTML = `<div class="tabs">${tb('area', '坪數換算')}${tb('feng', '風水尺')}<button data-act="calc" class="x" aria-label="關閉">✕</button></div><div class="cb">${calcTab === 'area' ? `<label for="c-m2">平方公尺（m²）</label><input class="f big" id="c-m2" inputmode="decimal" autocomplete="off"><label for="c-ping">坪</label><input class="f big" id="c-ping" inputmode="decimal" autocomplete="off"><p class="note">兩格都能輸入，也能直接打算式，例如 3.6*4.2+5。1 坪 ＝ 3.3058 m²。</p><h3>用長寬計算（公分）</h3><div class="wh"><input class="f" id="c-w" inputmode="decimal" aria-label="長，公分" autocomplete="off"><span>×</span><input class="f" id="c-d" inputmode="decimal" aria-label="寬，公分" autocomplete="off"></div><p class="res" id="c-wh"></p><h3>加總這張圖的空間</h3><div class="rm">${R.map(([n, a], i) => `<label><input type="checkbox" data-area="${a}">${esc(n)}<span>${(a / PING).toFixed(2)} 坪</span></label>`).join('') || '<p class="note">圖面還沒有封閉空間。</p>'}</div>`
    : `<label for="c-len">長度（公分）</label><input class="f big" id="c-len" inputmode="decimal" autocomplete="off"><div id="c-feng"></div><h3>本圖門窗淨尺寸（魯班尺）</h3><table><tr><th>門窗</th><th>淨寬</th><th>淨高</th></tr>${G.schedule(doc).map(s => { const c = v => { const r = Feng.read(v); return `<td>${v} <b class="${r.ok ? 'red' : ''}">${r.ch}</b></td>`; }; return `<tr><td>${s.code} ${OPENS[s.o.type].name}</td>${c(s.o.w)}${c(s.o.h)}</tr>`; }).join('')}</table><p class="note">門窗量框內側。靠近吉凶交界 1 公分內，各家尺讀法可能不同，請以實尺為準。風水尺屬民俗參考。</p>`}</div>`;
  for (const k of ['w', 'd', 'len']) if ($('#c-' + k)) $('#c-' + k).value = cv[k]; if ($('#c-m2')) $('#c-' + cv.last).value = cv[cv.last]; calcRun();
}
function calcRun() {
  if ($('#c-m2')) { const a = cv.last, b = a === 'm2' ? 'ping' : 'm2', v = Calc.eval(cv[a]), o = $('#c-' + b); o.value = Number.isNaN(v) ? '' : Calc.fmt(a === 'm2' ? v / PING : v * PING); cv[b] = o.value; const m = Calc.eval(cv.w) * Calc.eval(cv.d) / 1e4; $('#c-wh').textContent = Number.isNaN(m) ? '請輸入數字' : `${m.toFixed(2)} m² ＝ ${(m / PING).toFixed(2)} 坪`; }
  if ($('#c-len')) { const v = Calc.eval(cv.len); $('#c-feng').innerHTML = !(v > 0) ? '<p class="note">請輸入大於 0 的數字</p>' : Object.entries(RULERS).map(([k, R]) => { const r = Feng.read(v, k), [a, b] = Feng.near(v, k); return `<div class="fr"><span>${R.name}<br><small>${R.use}</small></span><b class="${r.ok ? 'red' : ''}">${r.ch}・${r.sub}<small>${r.ok ? '吉' : '凶'}${r.edge ? '，近交界' : ''}</small></b><div class="bar">${R.g.map(g => `<i class="${g[1] ? 'red' : ''} ${g[0] === r.ch ? 'now' : ''}">${g[0]}</i>`).join('')}</div><small>最近的吉數：${[a, b].filter(Boolean).join('、')} cm</small></div>`; }).join(''); }
}

/* ---------- 檢視切換 ---------- */
function setMode(m) {
  if (m !== 'plan' && !V3.init(($('#v3').hidden = false, $('#v3')), { select: id => select(id), has: id => sel.includes(id), tip: tapTip, drag(id, x, y) { const o = F().items.find(i => i.id === id); if (!o) return; o.x = Math.round(x / grid) * grid; o.y = Math.round(y / grid) * grid; wallSnap(o); show3(o); }, drop: commit, walk: mini })) { $('#v3').hidden = true; toast('這個瀏覽器不支援 WebGL，無法顯示立體'); return; }
  const was = mode; if (was === 'plan' && m !== 'plan') Cine.roll(); mode = m; draft = null; ghost = null; V3.keys = {}; if (m === 'walk') sel = []; if (tool !== 'select') tool = 'select'; plan.style.display = m === 'plan' ? '' : 'none'; $('#v3').hidden = m === 'plan'; $('#pad').hidden = $('#mini').hidden = m !== 'walk'; $('#zoom').hidden = m === 'walk'; $('#pos').hidden = m !== 'plan';
  if (m !== 'plan') { V3.mode = m; V3.size(); } render(); if (m === 'orbit' && (was === 'plan' && !V3.seen || V3.seen !== doc.name)) { V3.home(); V3.seen = doc.name; } if (m === 'walk') { V3.enter(); mini(); } if (m === 'plan' && was !== 'plan' && !fit.moved) fit(); panels(); overlay();
}
function mini() { // 走動時的小地圖
  const c = $('#mini'), x = c.getContext('2d'); if (c.width !== 540) { c.width = 540; c.height = 420; } x.setTransform(3, 0, 0, 3, 0, 0); x.lineCap = 'round'; const b = G.wallBox(F()); if (!b || mode !== 'walk') return; const at = G.faceAt(rooms, V3.wx, V3.wy); $('#padt').textContent = at ? at.name : '室外'; const s = Math.min(164 / (b.x1 - b.x0), 124 / (b.y1 - b.y0)), X = v => 90 + (v - (b.x0 + b.x1) / 2) * s, Y = v => 70 + (v - (b.y0 + b.y1) / 2) * s; mini.inv = (px, py) => [(px - 90) / s + (b.x0 + b.x1) / 2, (py - 70) / s + (b.y0 + b.y1) / 2];
  x.clearRect(0, 0, 180, 140); x.strokeStyle = '#33423e'; for (const w of F().walls) if (w.k !== 'l') { x.lineWidth = w.k === 'r' ? 1 : 2.5; x.beginPath(); x.moveTo(X(w.x1), Y(w.y1)); x.lineTo(X(w.x2), Y(w.y2)); x.stroke(); } for (const o of F().opens) { const p = G.op(F(), o); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(X(p.ax), Y(p.ay)); x.lineTo(X(p.bx), Y(p.by)); x.stroke(); }
  x.fillStyle = '#d2562b55'; x.beginPath(); x.moveTo(X(V3.wx), Y(V3.wy)); const a = -V3.wa - Math.PI / 2; x.arc(X(V3.wx), Y(V3.wy), 24, a - .55, a + .55); x.fill(); x.fillStyle = '#d2562b'; x.beginPath(); x.arc(X(V3.wx), Y(V3.wy), 4, 0, 7); x.fill();
}
$('#v3').addEventListener('pointermove', () => mode === 'walk' && mini());
$('#mini').addEventListener('click', e => { const r = Flip.rect(e.target), p = mini.inv((Flip.x(e) - r.left) * 180 / r.width, (Flip.y(e) - r.top) * 140 / r.height); V3.enter(...p); mini(); });
/* 操控面板透明度（0 到 90%），記在這台裝置 */
let padT = 0; try { padT = Math.max(0, Math.min(90, Math.round(+localStorage.getItem('zhutu.pad')) || 0)); } catch (e) { }
const padFade = () => { $('#pad').style.opacity = 1 - padT / 100; }; padFade();
/* 走進去看的九宮格操控面板：data-k 按住移動，其餘按一下 */
$('#pad').innerHTML = `<b id="padt"></b><div>${[['data-k="q"', '<svg viewBox="0 0 24 24"><path d="M8 4 4 8l4 4M4 8h9a6 6 0 0 1 0 12H9"/></svg>', '向左轉'], ['data-k="w"', '前', '前進'], ['data-k="e"', '<svg viewBox="0 0 24 24"><path d="m16 4 4 4-4 4M20 8h-9a6 6 0 0 0 0 12h4"/></svg>', '向右轉'], ['data-k="a"', '左', '向左走'], ['data-act="walklevel"', '平視', '視線轉回水平'], ['data-k="d"', '右', '向右走'], ['data-act="walkhome"', '<svg viewBox="0 0 24 24"><path d="M4 11l8-6 8 6M6.5 9.5V19h11V9.5"/></svg>', '回到起點'], ['data-k="s"', '後', '後退'], ['data-mode="orbit" class="iso"', 'ISO', '回到立體']].map(([a, t, n]) => `<button ${a} title="${n}" aria-label="${n}">${t}</button>`).join('')}</div>`;
for (const [ev, v] of [['pointerdown', 1], ['pointerup', 0], ['pointerleave', 0], ['pointercancel', 0]]) $('#pad').querySelectorAll('[data-k]').forEach(b => b.addEventListener(ev, e => { V3.keys[b.dataset.k] = v; e.preventDefault(); }));

/* ---------- 事件 ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.act) ACT[d.act](); else if (d.ctab) { calcTab = d.ctab; drawCalc(); } else if (d.fmt) { doc.fmt = d.fmt; commit(true); } else if (d.zone) { zoneMode = d.zone; try { localStorage.setItem('zhutu.zone', zoneMode); } catch (e) { } panels(); } else if (d.luck) { const [f, v] = d.luck.split(','); field(f, { type: 'number', value: v }); }
  else if (d.tool) setTool(d.tool); else if (d.mode) setMode(d.mode); else if (d.lib) libTab(d.lib); else if (d.side) { side = d.side; panels(); } else if (d.cat) { cat = d.cat; q = ''; panels(); }
  else if (d.floor) { fi = +d.floor; sel = []; face = null; if (mode === 'orbit') V3.all = false; render(); if (mode === 'orbit') V3.frame(); if (mode === 'walk') { V3.enter(); mini(); } panels(); }
  else if (d.wall) { wallK = d.wall; if (tool !== 'room') setTool('wall'); else panels(); } else if (d.open) { openT = d.open; setTool('open'); $('#lib').classList.remove('open'); }
  else if (d.tpl) { const n = fromTemplate(d.tpl); $('#dlg').close(); V3.seen = n.name; setTool('select'); load(n); toast('已套用「' + n.name + '」'); }
  else if (d.style) { doc.style = d.style; commit(); } else if (d.roof) { doc.roof.type = d.roof; V3.noRoof = false; commit(); if (mode === 'plan' && d.roof !== 'none') toast('切到「立體」查看屋頂'); } else if (d.rcol) { doc.roof.color = d.rcol; commit(); }
  else if ('col' in d) { const o = picked()[0].o; if (d.col) o.color = d.col; else delete o.color; commit(); }
  else if (d.sc) { const o = picked()[0].o, k = +d.sc, c = CATALOG[o.type]; for (const a of ['w', 'd', 'h']) o[a] = k ? Math.max(5, Math.round(o[a] * k)) : c[a]; commit(); }
  else if (d.go) { const [f, id] = d.go.split(','); if (+f !== fi) { fi = +f; render(); } sel = id ? [id] : []; face = null; if (mode === 'plan' && id) { const t = find(id); if (t) { const o = t.o, p = t.k === 'walls' ? G.at(o, G.len(o) / 2) : t.k === 'opens' ? (p => [p.cx, p.cy])(G.op(F(), o)) : [o.x, o.y], s = Math.max(view.s, .8); view = { s, x: p[0] - stage.clientWidth / 2 / s, y: p[1] - stage.clientHeight / 2 / s }; place(); } } else render(); panels(); }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset; if (/^c-/.test(t.id)) { const k = t.id.slice(2); cv[k] = t.value; if (k === 'm2' || k === 'ping') cv.last = k; calcRun(); } else if (t.id === 'q') { q = t.value.trim(); if (e.isComposing) return; drawLib(); const i = $('#q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  else if (t.id === 'v3pad') { padT = +t.value; $('#padpc').textContent = padT + '%'; padFade(); try { localStorage.setItem('zhutu.pad', padT); } catch (e) { } }
  else if (t.id === 'v3cut') { V3.cut = +t.value; V3.build(doc, fi, sel[0]); } else if (t.id === 'v3sun') { V3.hour = +t.value; $('#hr').textContent = t.value + ':00'; V3.light(); }
  else if (d.r && t.type === 'range') { doc.roof[d.r] = +t.value; t.previousElementSibling.textContent = d.r === 'pitch' ? `斜度 ${t.value}°` : `出簷 ${t.value} cm`; if (mode !== 'plan') V3.build(doc, fi, sel[0]); } else if (d.f === 'uop') { doc.under.op = +t.value; render(); }
});
document.addEventListener('compositionend', e => { if (e.target.id === 'q') { q = e.target.value.trim(); drawLib(); $('#q').focus(); } });
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset; if (d.area) { const s = [...document.querySelectorAll('#calc [data-area]:checked')].reduce((a, i) => a + +i.dataset.area, 0); cv.m2 = Calc.fmt(s); cv.last = 'm2'; $('#c-m2').value = cv.m2; calcRun(); } else if (t.id === 'docname') { doc.name = t.value.trim() || '未命名設計'; V3.seen = doc.name; commit(); } else if (t.id === 'scale') { sheetScale = +t.value; sheetDraw(); } else if (t.id === 'paper') { paper = t.value; try { localStorage.setItem('zhutu.paper', paper); } catch (e) { } sheetDialog(); }
  else if (t.id === 'v3roof') { doc.roof.type = t.value; V3.all = true; V3.noRoof = false; commit(); } else if (t.id === 'v3scene') { Cine.setPick(t.value); V3.light(); panels(); } else if (t.id === 'v3cine') { const v = !!t.value; if (!V3.setCine(v)) toast('這台裝置不支援電影級畫質'); try { localStorage.setItem('zhutu.cine', v ? '1' : '0'); } catch (e) { } render(); panels(); } else if (t.id === 'v3style') { doc.style = t.value; commit(); }
  else if (d.r) { if (d.r === 'cover') doc.roof.cover = t.checked ? 1 : 0; t.blur(); commit(); } else if (d.lay) { layers[d.lay] = t.checked; render(); } else if ('snap' in d) snapOn = t.checked; else if ('grid' in d) grid = +t.value;
  else if (t.id === 'fjson' && t.files[0]) { t.files[0].text().then(s => { const n = sanitize(JSON.parse(s)); $('#dlg').close(); V3.seen = n.name; load(n); toast('已開啟 ' + n.name); }).catch(() => toast('這不是有效的築圖專案檔')); t.value = ''; }
  else if (t.id === 'fimg' && t.files[0]) { const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => { const k = Math.min(1, 1600 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); doc.under = { src: c.toDataURL('image/jpeg', .8), x: 0, y: 0, w: 1200, h: Math.round(1200 * i.height / i.width), op: .5 }; $('#dlg').close(); setMode('plan'); sel = []; face = null; side = 'prop'; commit(); view = { x: -60, y: -60, s: Math.min(stage.clientWidth, stage.clientHeight) / 1400 }; place(); toast('請在右側輸入底圖的實際寬度'); }; i.onerror = () => toast('無法讀取這張圖片'); i.src = r.result; }; r.readAsDataURL(t.files[0]); t.value = ''; }
  else if (d.f) field(d.f, t);
});
/* 外部檔案只取已知欄位與型別 */
function sanitize(j) {
  if (!j || !Array.isArray(j.floors) || !j.floors.length) throw 0; const D = newDoc(String(j.name || '未命名設計').slice(0, 40)), n = (v, d = 0, lo = -1e5, hi = 1e5) => Number.isFinite(+v) && v !== null && v !== '' ? Math.max(lo, Math.min(hi, +v)) : d, col = c => /^#[0-9a-f]{6}$/i.test(c) ? c : undefined, A = a => Array.isArray(a) ? a : [], own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  if (own(FMTS, j.fmt)) D.fmt = j.fmt; if (own(STYLES, j.style)) D.style = j.style; const r = j.roof || {}; if (own(ROOFS, r.type)) D.roof = { type: r.type, pitch: n(r.pitch, 25, 4, 45), over: n(r.over, 50, 0, 150), color: col(r.color) || '#4b5558', cover: r.cover ? 1 : 0 };
  if (j.under && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(j.under.src)) D.under = { src: j.under.src, x: n(j.under.x), y: n(j.under.y), w: n(j.under.w, 1200, 10), h: n(j.under.h, 900, 10), op: n(j.under.op, .5, 0, 1) };
  D.floors = j.floors.slice(0, 20).map((f, i) => { const o = newFloor(String(f.name || i + 1 + 'F').slice(0, 12), n(f.h, 300, 180, 1000)), m = {};
    o.walls = A(f.walls).filter(w => own(WALLS, w.k)).map(w => ({ id: m[w.id] = uid(), x1: n(w.x1), y1: n(w.y1), x2: n(w.x2), y2: n(w.y2), k: w.k, t: n(w.t, WALLS[w.k].t, 0, 100), ...(w.h && { h: n(w.h, 110, 10, 1000) }), ...(col(w.color) && { color: w.color }) }));
    o.opens = A(f.opens).filter(w => own(OPENS, w.type) && m[w.wall]).map(w => ({ id: uid(), type: w.type, wall: m[w.wall], p: n(w.p), w: n(w.w, 90, 10), h: n(w.h, 210, 10), sill: n(w.sill), side: w.side < 0 ? -1 : 1, hinge: w.hinge ? 1 : 0 }));
    o.labels = A(f.labels).map(l => ({ id: uid(), x: n(l.x), y: n(l.y), name: String(l.name).slice(0, 20), use: !(j.v >= 2) && l.use === 'living' && /廚|起居室/.test(l.name) ? useFromName(l.name) || 'living' : own(USES, l.use) ? l.use : 'living', ...(l.auto && { auto: 1 }), mat: own(MATS2, l.mat) ? l.mat : 'wood' }));
    o.items = A(f.items).filter(t => own(CATALOG, t.type)).map(t => ({ ...newItem(t.type, n(t.x), n(t.y), n(t.rot)), w: n(t.w, 50, 5, 5000), d: n(t.d, 50, 5, 5000), h: n(t.h, 50, 1, 2000), elev: n(t.elev, 0, 0, 2000), flip: !!t.flip, ...(col(t.color) && { color: t.color }) }));
    o.dims = A(f.dims).map(d => ({ id: uid(), x1: n(d.x1), y1: n(d.y1), x2: n(d.x2), y2: n(d.y2), off: n(d.off) })); o.texts = A(f.texts).map(t => ({ id: uid(), x: n(t.x), y: n(t.y), text: String(t.text).slice(0, 200), size: n(t.size, 20, 4, 300) })); return o; });
  return D;
}
function field(f, t) {
  const v = t.type === 'number' ? parseFloat(t.value) : t.value; if (t.type === 'number' && !Number.isFinite(v)) return drawSide(); const u = doc.under;
  if (f === 'fh') F().h = Math.max(180, Math.min(1000, v)); else if (f === 'uw') { u.h = Math.round(u.h * Math.max(10, v) / u.w); u.w = Math.max(10, v); } else if (f === 'ux') u.x = v; else if (f === 'uy') u.y = v; else if (f === 'uop') { t.blur(); }
  else if (face) { const r = G.faceAt(rooms, ...face), l = { id: uid(), x: Math.round(r.c[0]), y: Math.round(r.c[1]), name: r.name, use: r.use, mat: r.mat }; l[f] = v; if (f === 'name' && useFromName(v)) l.use = useFromName(v); F().labels.push(l); sel = [l.id]; face = null; }
  else {
    const P = picked()[0]; if (!P) return; const { k, o } = P;
    if (k === 'walls') { if (f === 'len') { const [ux, uy] = G.dir(o), L = Math.max(10, v); movePoint([o.x2, o.y2], [round(o.x1 + ux * L), round(o.y1 + uy * L)]); } else if (f === 'k') { o.k = v; o.t = WALLS[v].t; if (v === 'l' || v === 'r') F().opens = F().opens.filter(p => p.wall !== o.id); } else o[f] = f === 't' ? Math.max(2, Math.min(100, v)) : v; }
    else if (k === 'opens') { const L = G.len(F().walls.find(w => w.id === o.wall)); if (f === 'edge') o.p = v + o.w / 2; else if (f === 'type') { const T = OPENS[v]; Object.assign(o, { type: v, w: Math.min(L, T.w), h: T.h, sill: T.sill }); } else o[f] = Math.max(f === 'sill' ? 0 : 20, v); o.w = Math.min(o.w, L); o.p = Math.max(o.w / 2, Math.min(L - o.w / 2, o.p)); }
    else if (k === 'items') o[f] = f === 'rot' ? (v % 360 + 360) % 360 : f === 'x' || f === 'y' ? v : f === 'elev' ? Math.max(0, v) : Math.max(5, Math.min(5000, v));
    else if (k === 'texts' && f === 'size') o.size = Math.max(4, v); else { o[f] = v; if (k === 'labels') { if (f !== 'mat') delete o.auto; const u = f === 'name' && useFromName(v); if (u && u !== o.use) { o.use = u; toast(`已依名稱辨識用途為「${useName(u)}」`); } } }
  }
  commit();
}
/* 從家具庫拖曳 */
document.addEventListener('pointerdown', e => {
  const c = e.target.closest('[data-item]'); if (!c || e.button) return; e.preventDefault(); const id = c.dataset.item, x0 = Flip.x(e), y0 = Flip.y(e); let far = false, o = null;
  const inside = ev => { const r = Flip.rect(stage); return Flip.x(ev) > r.left && Flip.x(ev) < r.right && Flip.y(ev) > r.top && Flip.y(ev) < r.bottom; };
  const mv = ev => { const mx = Math.abs(Flip.x(ev) - x0), my = Math.abs(Flip.y(ev) - y0); if (Math.hypot(mx, my) > 8 && (ev.pointerType !== 'touch' || mx > my)) far = true; if (!far) return; /* 手指上下滑是捲動清單，橫向拖才是拿出家具 */ $('#lib').classList.remove('open'); if (mode !== 'plan') setMode('plan'); if (tool !== 'select') setTool('select'); if (!inside(ev)) { ghost = o = null; overlay(); return; } const p = pt(ev); o = newItem(id, Math.round(p[0] / grid) * grid, Math.round(p[1] / grid) * grid); wallSnap(o, true); ghost = o; overlay(); };
  const end = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); ghost = null; if (ev.type === 'pointercancel') return overlay(); if (!far) { const mid = [view.x + stage.clientWidth / 2 / view.s, view.y + stage.clientHeight / 2 / view.s], sp = zoneMode !== 'off' && Zone.spot(F(), id, {}, mode === 'plan' ? mid : [V3.tx * 100, V3.tz * 100]); let p = [view.x + stage.clientWidth / 2 / view.s, view.y + stage.clientHeight / 2 / view.s]; if (mode !== 'plan') p = [V3.tx * 100, V3.tz * 100]; o = sp ? sp.o : newItem(id, Math.round(p[0]), Math.round(p[1])); if (sp) toast(`${CATALOG[id].name}已放到「${sp.r.name}」`); if (mode === 'walk') setMode('orbit'); $('#lib').classList.remove('open'); } if (o) { F().items.push(o); tool = 'select'; sel = [o.id]; face = null; side = 'prop'; commit(); } else overlay(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});
addEventListener('keydown', e => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && !/range|checkbox/.test(e.target.type)) { if (e.key === 'Enter') e.target.blur(); return; } if ($('#dlg').open) return;
  const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey, arrow = k.startsWith('arrow');
  if (c) { if (k === 'z') { e.preventDefault(); travel(e.shiftKey ? 1 : -1); } else if (k === 'y') { e.preventDefault(); travel(1); } else if (k === 'd') { e.preventDefault(); paste(picked()); } else if (k === 'c') clip = clone(picked()); else if (k === 'v') paste(clip); else if (k === 's') { e.preventDefault(); ACT.json(); } else if (k === 'a' && mode === 'plan') { e.preventDefault(); sel = F().items.map(i => i.id); overlay(); panels(); } return; }
  if (mode === 'walk') { V3.keys[k] = 1; if (arrow || k === ' ') e.preventDefault(); if (k === 'escape') setMode('orbit'); return; }
  if (draft && draft.t === 'wall' && /^[\d.]$/.test(e.key)) { typed += e.key; return overlay(); } if (typed && k === 'backspace') { typed = typed.slice(0, -1); return overlay(); }
  if (k === 'enter' && typed && draft) { const v = parseFloat(typed), t = draft.end || cur, L = Math.hypot(t[0] - draft.a[0], t[1] - draft.a[1]); if (v > 0 && L) addWall(draft.a, [round(draft.a[0] + (t[0] - draft.a[0]) / L * v), round(draft.a[1] + (t[1] - draft.a[1]) / L * v)]); typed = ''; return; }
  if (k === ' ' && e.target.tagName !== 'BUTTON') { space = true; e.preventDefault(); } else if (k === 'escape') cancel(); else if (k === 'delete' || k === 'backspace') del(); else if (k === 'r') rotate(e.shiftKey ? -15 : 90);
  else if (arrow && mode === 'orbit') { e.preventDefault(); const d = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }[k]; nudge3(...d, e.shiftKey ? 10 : 1); if (sel3().length) commit(); }
  else if (arrow && sel.length) { e.preventDefault(); const s = e.shiftKey ? 10 : 1, dx = k === 'arrowleft' ? -s : k === 'arrowright' ? s : 0, dy = k === 'arrowup' ? -s : k === 'arrowdown' ? s : 0; for (const { k, o } of picked()) if ('x' in o) { o.x += dx; o.y += dy; } else if (k === 'opens') { const w = F().walls.find(w => w.id === o.wall), [ux, uy] = G.dir(w); o.p = Math.max(o.w / 2, Math.min(G.len(w) - o.w / 2, o.p + ux * dx + uy * dy)); } commit(); }
  else { const t = TOOLS.find(t => t[2].toLowerCase() === k); if (t) setTool(t[0]); }
});
addEventListener('keyup', e => { V3.keys[e.key.toLowerCase()] = 0; if (e.key === ' ') space = false; }); addEventListener('blur', () => { V3.keys = {}; space = false; });
V3.all = true; V3.panning = () => V3.tool === 'pan' || space;
$('#dlg').addEventListener('click', e => { if (e.target === $('#dlg')) $('#dlg').close(); });
const ro = new ResizeObserver(() => { if (stage.clientWidth && mode === 'plan' && !fit.moved) fit(); else overlay(); }); ro.observe(stage);

try { Cine.on = localStorage.getItem('zhutu.cine') !== '0'; const p = localStorage.getItem('zhutu.scene'); if (SCENES[p]) Cine.pick = p; } catch (e) { }
let raw0 = null, bad0 = false; try { raw0 = localStorage.getItem(KEY); if (raw0) doc = sanitize(JSON.parse(raw0)); } catch (e) { doc = null; bad0 = !!raw0; }
doc ||= fromTemplate('r3'); commit(); fit();
/* 畫面轉向後：平面重新置中，立體重新取景，工具列文字更新 */
function refit() { if (mode === 'plan') fit(); else { fit.moved = 0; V3.size(); if (mode === 'orbit') V3.home(); } panels(); overlay(); }
window.zhutu = { refit, panels, redraw() { render(); panels(); }, get doc() { return doc; }, load, fromTemplate, audit, setMode, ui: { ACT, toast, dlg, save, fileDialog, restore } };
boot(raw0, bad0);
}
