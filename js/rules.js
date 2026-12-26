/* 家具合理區、風水尺、坪數換算 */

/* ---------- 家具合理區：每種家具可放的空間用途，排越前面越優先 ---------- */
const ZONES = {}, ZONE_INFER = {};
{
  const set = (ids, uses) => ids.split(' ').forEach(i => ZONES[i] = uses.split(' '));
  set('wc shower tub', 'bath'); set('basin', 'bath store'); set('washer dryer', 'store out bath kitchen');
  set('bedk bed2 bed1 crib ns dress', 'bed suite'); set('ward', 'bed suite store hall study');
  set('sofa3 sofa2 sofaL arm', 'living ldk suite study office bed'); set('coffee coffeeR', 'living ldk suite study office bed out');
  set('tv', 'living ldk suite bed study office'); set('fire', 'living ldk suite bed'); set('piano', 'living ldk study suite bed');
  set('rug', 'living ldk suite bed study office hall'); set('ac', 'living ldk suite bed study office kitchen store hall');
  set('shelf', 'study living ldk suite bed office store hall'); set('shoe', 'living ldk suite hall store stair out');
  set('dine4 dine6 dineR dine2', 'living ldk suite kitchen office'); set('chair', 'living ldk suite kitchen study office bed hall store');
  set('stove', 'kitchen ldk suite'); set('island', 'kitchen ldk suite'); set('sink counter fridge upper', 'kitchen ldk suite store');
  set('desk oc', 'study bed suite office living ldk hall'); set('work4 meet recep', 'office'); set('file print', 'office study store');
  set('stair stairU', 'stair hall living ldk office store out'); set('tree bush pool', 'out'); set('lounge patio', 'out'); set('planter', 'out living ldk office'); set('car', 'out store');
  const inf = (ids, use, name, mat) => ids.split(' ').forEach(i => ZONE_INFER[i] = { use, name, mat });
  inf('wc shower tub', 'bath', '衛浴', 'bath'); inf('bedk bed2 bed1 crib', 'bed', '臥室', 'wood'); inf('stove', 'kitchen', '廚房', 'tile'); inf('sofa3 sofa2 sofaL', 'living', '客廳', 'wood');
  inf('dine4 dine6 dineR', 'living', '餐廳', 'wood'); inf('work4 meet recep', 'office', '辦公空間', 'carpet'); inf('desk', 'study', '書房', 'wood');
}
const useName = u => USES[u][0];
/* 由空間名稱推測用途 */
const NAME_USE = [[/走道|走廊|玄關/, 'hall'], [/衛|浴|廁/, 'bath'], [/餐廚|客餐廚/, 'ldk'], [/套房|起居室/, 'suite'], [/廚/, 'kitchen'], [/書/, 'study'], [/臥|兒童房|孝親|客房|房間/, 'bed'], [/陽台|露臺|露台|前院|後院|庭院|車位|前廊/, 'out'], [/儲|工作間|洗衣|倉/, 'store'], [/樓梯/, 'stair'], [/辦公|會議|主管|接待|洽談/, 'office'], [/客廳|餐廳|客餐廳/, 'living']];
const useFromName = n => (NAME_USE.find(([r]) => r.test(n)) || [])[1];

const Zone = {
  /* ok 是否合理；hard 為明確禁止；infer 為尚未命名、可自動辨識的空間 */
  check(R, o) {
    const rule = ZONES[o.type], r = G.faceAt(R, o.x, o.y); if (!rule || !R.length) return { ok: true, r };
    if (!r) return { ok: rule.includes('out') || /^stair/.test(o.type), r: null, hard: false };
    if (!r.label && r.use !== 'out') return { ok: true, r, infer: true };
    return { ok: rule.includes(r.use), r, hard: true };
  },
  allow: type => (ZONES[type] || []).map(useName).join('、'),
  /* 依家具辨識未命名空間；自動命名過的空間可依新家具重新辨識 */
  infer(f, o) {
    const I = ZONE_INFER[o.type]; if (!I) return null; const R = G.faces(f), r = G.faceAt(R, o.x, o.y); if (!r || (r.use === 'out' && !r.label)) return null;
    if (!r.label) { f.labels.push({ id: uid(), x: Math.round(r.c[0]), y: Math.round(r.c[1]), name: I.name, use: I.use, mat: I.mat, auto: 1 }); return I; }
    if (!r.label.auto || ZONES[o.type].includes(r.use)) return null;
    const rest = f.items.filter(i => i !== o && ZONES[i.type] && G.faceAt(R, i.x, i.y) === r); if (rest.some(i => !ZONES[i.type].includes(I.use))) return null;
    Object.assign(r.label, { name: I.name, use: I.use, mat: I.mat }); return I;
  },
  /* 找合理空間裡放得下的位置：貼牆、不重疊、不擋門 */
  spot(f, type, size, prefer) {
    const R = G.faces(f), rule = ZONES[type], c = CATALOG[type]; if (!rule) return null; const base = { ...newItem(type, 0, 0), ...size };
    const n = r => f.items.filter(i => i.id !== base.id && i.type === type && G.inside(r.poly, i.x, i.y)).length, at = prefer && G.faceAt(R, ...prefer);
    const rooms = R.filter(r => (r.label || r.use === 'out') && rule.includes(r.use)).map(r => ({ r, k: [r === at ? 0 : 1, rule.indexOf(r.use), n(r), -r.area] })).sort((a, b) => { for (let i = 0; i < 4; i++) if (a.k[i] !== b.k[i]) return a.k[i] - b.k[i]; return 0; });
    const walls = f.walls.filter(w => w.k !== 'l' && G.len(w) > 1).map(w => G.corners({ x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2, w: G.len(w), d: w.t, rot: Math.atan2(w.y2 - w.y1, w.x2 - w.x1) * 180 / Math.PI }));
    const ops = f.opens.map(o => { const q = G.op(f, o), T = OPENS[o.type]; if (!q) return null; const z = T.pass ? Math.max(60, o.type === 'door' ? o.w : 0) : 25, rot = Math.atan2(q.uy, q.ux) * 180 / Math.PI; return { pass: T.pass, sill: o.sill, p: G.corners({ x: q.cx, y: q.cy, w: o.w, d: q.w.t + z * 2, rot }) }; }).filter(Boolean);
    const items = f.items.filter(i => i.id !== base.id && !CATALOG[i.type].free).map(i => ({ p: G.corners(i, 1), z0: i.elev || 0, z1: (i.elev || 0) + i.h })), z0 = base.elev || 0, z1 = z0 + base.h;
    const fits = (o, r, strict) => { const p = G.corners(o, 1); return p.every(v => G.inside(r.poly, v[0], v[1])) && !walls.some(w => G.hit(p, w)) && !ops.some(q => (q.pass ? z0 < 200 : strict && z1 > q.sill + 5) && G.hit(p, q.p)) && (c.free || !items.some(i => z0 < i.z1 && i.z0 < z1 && G.hit(p, i.p))); };
    for (const { r } of rooms) for (const strict of [true, false]) {
      if (c.wall) for (let i = 0; i < r.poly.length; i++) {
        const a = r.poly[i], b = r.poly[(i + 1) % r.poly.length], w = r.ws[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (w.k === 'l' || (w.k === 'r' && r.use !== 'out')) continue; const dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, h = w.t / 2 + base.d / 2;
        for (let t = base.w / 2 + 6; t <= L - base.w / 2; t += 5) { const o = { ...base, x: Math.round((a[0] + dx * t - dy * h) * 10) / 10, y: Math.round((a[1] + dy * t + dx * h) * 10) / 10, rot: (Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360 }; if (fits(o, r, strict)) return { o, r }; }
      } else {
        const b = G.bbox(r.net), cand = []; for (let x = b.x0 + 20; x < b.x1; x += 20) for (let y = b.y0 + 20; y < b.y1; y += 20) cand.push([Math.round(x / 5) * 5, Math.round(y / 5) * 5]); const m = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
        cand.sort((p, q) => Math.hypot(p[0] - m[0], p[1] - m[1]) - Math.hypot(q[0] - m[0], q[1] - m[1])); for (const [x, y] of cand) for (const rot of [0, 90]) { const o = { ...base, x, y, rot }; if (fits(o, r, strict)) return { o, r }; }
      }
    }
    return null;
  }
};

/* ---------- 風水尺 ---------- */
const RULERS = {
  lu: { name: '魯班尺（文公尺）', use: '陽宅、門窗、家具', len: 42.9, g: [['財', 1, '財德 寶庫 六合 迎福'], ['病', 0, '退財 公事 牢執 孤寡'], ['離', 0, '長庫 劫財 官鬼 失脫'], ['義', 1, '添丁 益利 貴子 大吉'], ['官', 1, '順科 橫財 進益 富貴'], ['劫', 0, '死別 退口 離鄉 財失'], ['害', 0, '災至 死絕 病臨 口舌'], ['本', 1, '財至 登科 進寶 興旺']] },
  ding: { name: '丁蘭尺', use: '神桌、祖先牌位', len: 38.8, g: [['丁', 1, '福星 及第 財旺 登科'], ['害', 0, '口舌 病臨 死絕 災至'], ['旺', 1, '天德 喜事 進寶 納福'], ['苦', 0, '失脫 官鬼 劫財 無嗣'], ['義', 1, '大吉 財旺 益利 天庫'], ['官', 1, '富貴 進寶 橫財 順科'], ['死', 0, '離鄉 死別 退丁 失財'], ['興', 1, '登科 貴子 添丁 興旺'], ['失', 0, '孤寡 牢執 公事 退財'], ['財', 1, '迎福 六合 進寶 財德']] }
};
const FMTS = { cm: '公分', lu: '公分＋魯班尺', ding: '公分＋丁蘭尺' };
const Feng = {
  read(cm, k = 'lu') {
    const R = RULERS[k], n = R.g.length, u = R.len / n, m = ((cm % R.len) + R.len) % R.len, i = Math.min(n - 1, Math.floor(m / u)), j = Math.min(3, Math.floor((m - i * u) / (u / 4))), [ch, ok, sub] = R.g[i];
    const d0 = m - i * u, d1 = u - d0, prev = R.g[(i + n - 1) % n][1], next = R.g[(i + 1) % n][1]; // 吉凶交界 1 cm 內提醒
    return { ch, ok: !!ok, sub: sub.split(' ')[j], edge: (d0 < 1 && prev !== ok) || (d1 < 1 && next !== ok) };
  },
  near(cm, k = 'lu', step = 1) { // 往下、往上最近且離開交界的吉數
    const find = s => { for (let v = s > 0 ? Math.floor(cm) + 1 : Math.ceil(cm) - 1, i = 0; i < 40 && v > 0; v += s * step, i++) { const r = Feng.read(v, k); if (r.ok && !r.edge) return v; } return null; };
    return [find(-1), find(1)];
  },
  /* 刻度帶：沿線段畫出各格，供量測時對照 */
  strip(L, k) { const R = RULERS[k], u = R.len / R.g.length, out = []; for (let t = 0, i = 0; t < L && i < 400; t += u, i++) { const g = R.g[i % R.g.length]; out.push({ a: t, b: Math.min(L, t + u), ch: g[0], ok: g[1] }); } return out; }
};

/* ---------- 換算 ---------- */
const Calc = {
  /* 四則運算，不使用 eval；格式錯誤回傳 NaN */
  eval(s) {
    s = String(s).replace(/[，,\s]/g, '').replace(/[×xX＊]/g, '*').replace(/÷/g, '/').replace(/＋/g, '+').replace(/[－−]/g, '-').replace(/（/g, '(').replace(/）/g, ')'); let i = 0; if (!s) return NaN;
    const num = () => { if (s[i] === '-') { i++; return -num(); } if (s[i] === '(') { i++; const v = sum(); if (s[i++] !== ')') throw 0; return v; } const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
    const mul = () => { let v = num(); while (s[i] === '*' || s[i] === '/') v = s[i++] === '*' ? v * num() : v / num(); return v; }, sum = () => { let v = mul(); while (s[i] === '+' || s[i] === '-') v = s[i++] === '+' ? v + mul() : v - mul(); return v; };
    try { const v = sum(); return i === s.length && Number.isFinite(v) ? v : NaN; } catch (e) { return NaN; }
  },
  fmt: v => String(Math.round(v * 10000) / 10000)
};
