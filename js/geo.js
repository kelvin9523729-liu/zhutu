/* 幾何核心：房間自動辨識、淨面積、自動尺寸、設計檢查。單位一律為公分。 */
const PING = 400 / 121; // 1 坪 = 3.305785 m²
const WALLS = {
  e: { name: '外牆', t: 20 }, i: { name: '隔間牆', t: 12 }, c: { name: '貨櫃鋼板牆', t: 10 },
  g: { name: '玻璃隔間', t: 8 }, r: { name: '欄杆', t: 6 }, l: { name: '開放分界線', t: 0 }
};
const OPENS = {
  door: { name: '單開門', w: 90, h: 210, sill: 0, code: 'D', pass: 1 },
  door2: { name: '雙開門', w: 180, h: 210, sill: 0, code: 'D', pass: 1 },
  slide: { name: '橫拉門', w: 80, h: 210, sill: 0, code: 'D', pass: 1 },
  open: { name: '無門開口', w: 100, h: 220, sill: 0, code: 'O', pass: 1 },
  winbig: { name: '落地窗', w: 240, h: 220, sill: 0, code: 'W', pass: 1, glass: 1 },
  window: { name: '推拉窗', w: 150, h: 120, sill: 90, code: 'W', glass: 1 },
  winfix: { name: '固定窗', w: 120, h: 120, sill: 90, code: 'W', glass: 1, fixed: 1 },
  garage: { name: '捲門', w: 280, h: 240, sill: 0, code: 'D', pass: 1 }
};
const USES = {
  living: ['客廳／餐廳', 1], ldk: ['客餐廚（開放式）', 1], suite: ['套房起居室', 1], bed: ['臥室', 1], study: ['書房', 1], kitchen: ['廚房', 1], bath: ['衛浴', 0], hall: ['走道', 0],
  store: ['儲藏／工作間', 0], stair: ['樓梯間', 0], office: ['辦公空間', 0], out: ['陽台／露臺', 0]
};
const MATS2 = { wood: '木地板', tile: '拋光磚', bath: '防滑磚', deck: '戶外木棧板', carpet: '地毯', stone: '石材', grass: '草地' };

const G = {
  len: w => Math.hypot(w.x2 - w.x1, w.y2 - w.y1),
  solid: w => w.k !== 'r' && w.k !== 'l',
  dir(w) { const L = G.len(w) || 1; return [(w.x2 - w.x1) / L, (w.y2 - w.y1) / L]; },
  /* 點投影到牆：t=沿牆距離，s=有號垂距 */
  proj(w, x, y) {
    const L = G.len(w), [ux, uy] = G.dir(w), dx = x - w.x1, dy = y - w.y1;
    const t = dx * ux + dy * uy, s = dx * -uy + dy * ux, c = Math.max(0, Math.min(L, t));
    return { t, s, L, x: w.x1 + ux * c, y: w.y1 + uy * c, d: Math.hypot(x - w.x1 - ux * c, y - w.y1 - uy * c) };
  },
  near(f, x, y, max, test) {
    let b = null;
    for (const w of f.walls) if (!test || test(w)) { const p = G.proj(w, x, y); if (p.d <= max && (!b || p.d < b.p.d)) b = { w, p }; }
    return b;
  },
  at(w, t) { const [ux, uy] = G.dir(w); return [w.x1 + ux * t, w.y1 + uy * t]; },
  area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; },
  inside(p, x, y) {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++)
      if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return c;
  },
  /* 端點為 L 型轉角時的延伸量，讓轉角補滿 */
  ext(f, w) {
    const e = (x, y) => {
      let m = 0;
      for (const o of f.walls) if (o !== w && G.solid(o) === G.solid(w) && o.k !== 'l') {
        const hit = Math.hypot(o.x1 - x, o.y1 - y) < 1.5 || Math.hypot(o.x2 - x, o.y2 - y) < 1.5;
        if (!hit) continue;
        const [a, b] = G.dir(o), [c, d] = G.dir(w);
        if (Math.abs(a * d - b * c) > .3) m = Math.max(m, o.t / 2);
      }
      return m;
    };
    return [e(w.x1, w.y1), e(w.x2, w.y2)];
  },
  inset(p, h) {
    const n = p.length, out = [], off = i => {
      const a = p[i], b = p[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
      return { x: a[0] - dy * h[i], y: a[1] + dx * h[i], ex: b[0] - dy * h[i], ey: b[1] + dx * h[i], dx, dy };
    };
    for (let i = 0; i < n; i++) {
      const A = off((i + n - 1) % n), B = off(i), c = A.dx * B.dy - A.dy * B.dx;
      if (Math.abs(c) < .02) { out.push([A.ex, A.ey]); if (Math.hypot(A.ex - B.x, A.ey - B.y) > .1) out.push([B.x, B.y]); }
      else { const t = ((B.x - A.x) * B.dy - (B.y - A.y) * B.dx) / c; out.push([A.x + A.dx * t, A.y + A.dy * t]); }
    }
    return out;
  },
  /* 由牆線網路追蹤封閉區域 → 房間 */
  faces(f) {
    const nodes = [], node = (x, y) => {
      for (let i = 0; i < nodes.length; i++) if (Math.hypot(nodes[i].x - x, nodes[i].y - y) < 1.5) return i;
      nodes.push({ x, y, n: new Map() }); return nodes.length - 1;
    };
    const W = f.walls.filter(w => G.len(w) > 2);
    for (const w of W) {
      const L = G.len(w), [ux, uy] = G.dir(w), ts = [0, L];
      for (const o of W) if (o !== w) {
        for (const [x, y] of [[o.x1, o.y1], [o.x2, o.y2]]) { const p = G.proj(w, x, y); if (p.d < 1.5) ts.push(Math.max(0, Math.min(L, p.t))); }
        const [vx, vy] = G.dir(o), c = ux * vy - uy * vx; if (Math.abs(c) < .02) continue;
        const dx = o.x1 - w.x1, dy = o.y1 - w.y1, t = (dx * vy - dy * vx) / c, q = (dx * uy - dy * ux) / c;
        if (t > 0 && t < L && q > 0 && q < G.len(o)) ts.push(t);
      }
      ts.sort((a, b) => a - b);
      for (let i = 1; i < ts.length; i++) if (ts[i] - ts[i - 1] > 1.5) {
        const a = node(...G.at(w, ts[i - 1])), b = node(...G.at(w, ts[i])); if (a === b) continue;
        const old = nodes[a].n.get(b); if (old && old.t >= w.t) continue;
        nodes[a].n.set(b, w); nodes[b].n.set(a, w);
      }
    }
    for (let go = true; go;) { go = false; nodes.forEach((n, i) => { if (n.n.size === 1) { const j = [...n.n.keys()][0]; n.n.clear(); nodes[j].n.delete(i); go = true; } }); }
    nodes.forEach((n, i) => n.o = [...n.n.keys()].sort((a, b) => Math.atan2(nodes[a].y - n.y, nodes[a].x - n.x) - Math.atan2(nodes[b].y - n.y, nodes[b].x - n.x)));
    const seen = new Set(), pos = [], neg = [];
    nodes.forEach((n, i) => n.o.forEach(j => {
      if (seen.has(i + '_' + j)) return;
      const poly = [], ws = []; let a = i, b = j, k = 0;
      while (!seen.has(a + '_' + b) && k++ < 5000) {
        seen.add(a + '_' + b); poly.push([nodes[a].x, nodes[a].y]); ws.push(nodes[a].n.get(b));
        const o = nodes[b].o, q = o[(o.indexOf(a) - 1 + o.length) % o.length]; a = b; b = q;
      }
      const A = G.area(poly); if (A > 400) pos.push({ poly, ws, gross: A }); else if (A < -400) neg.push(poly);
    }));
    const rooms = pos.map(p => {
      const net = G.inset(p.poly, p.ws.map(w => w.t / 2));
      return { ...p, net, holes: [], area: Math.max(0, G.area(net)) / 1e4 };
    });
    for (const q of neg) { // 獨立島狀量體，從外圍房間扣除
      const host = rooms.filter(r => r.gross > -G.area(q) + 1 && q.every(v => G.inside(r.poly, v[0], v[1]))).sort((a, b) => a.gross - b.gross)[0];
      if (host) { host.holes.push(q); host.area += G.area(q) / 1e4; }
    }
    const used = new Set();
    for (const r of rooms.sort((a, b) => a.gross - b.gross)) {
      r.label = f.labels.find(l => !used.has(l) && G.inside(r.poly, l.x, l.y) && !r.holes.some(h => G.inside(h, l.x, l.y)));
      if (r.label) used.add(r.label);
      r.use = r.label ? r.label.use : r.ws.some(w => w.k === 'r') ? 'out' : 'living';
      r.name = r.label ? r.label.name : r.use === 'out' ? '露臺' : '未命名空間';
      r.mat = r.label ? r.label.mat : r.use === 'out' ? 'deck' : 'wood';
      if (r.label) r.c = [r.label.x, r.label.y];
      else { // 距牆最遠的點當作標籤位置
        const b = G.bbox(r.net); let best = -1; r.c = r.net[0];
        for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) {
          const x = b.x0 + (b.x1 - b.x0) * i / 12, y = b.y0 + (b.y1 - b.y0) * j / 12; if (!G.inside(r.net, x, y)) continue;
          const d = Math.min(...r.ws.map(w => G.proj(w, x, y).d)); if (d > best) { best = d; r.c = [x, y]; }
        }
      }
    }
    return rooms.reverse();
  },
  faceAt: (rooms, x, y) => rooms.filter(r => G.inside(r.poly, x, y)).sort((a, b) => a.gross - b.gross)[0],
  bbox(pts) { const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; for (const [x, y] of pts) { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); } return b; },
  wallBox(f, test = () => true) {
    const p = []; for (const w of f.walls) if (test(w)) { const h = w.t / 2; p.push([Math.min(w.x1, w.x2) - h, Math.min(w.y1, w.y2) - h], [Math.max(w.x1, w.x2) + h, Math.max(w.y1, w.y2) + h]); }
    return p.length ? G.bbox(p) : null;
  },
  corners(o, m = 0) {
    const a = o.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = o.w / 2 - m, d = o.d / 2 - m;
    return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => [o.x + x * c - y * s, o.y + x * s + y * c]);
  },
  hit(A, B) { // 凸多邊形分離軸測試
    for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], nx = a[1] - b[1], ny = b[0] - a[0];
      const r = Q => { let lo = 1e9, hi = -1e9; for (const [x, y] of Q) { const v = x * nx + y * ny; lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; };
      const [p, q] = r(A), [s, t] = r(B); if (q <= s || t <= p) return false;
    }
    return true;
  },
  /* 開口框架：起迄點、單位向量、開啟側法線 */
  op(f, o) {
    const w = f.walls.find(w => w.id === o.wall); if (!w) return null;
    const [ux, uy] = G.dir(w), [cx, cy] = G.at(w, o.p), s = o.side || 1;
    return { w, ux, uy, nx: -uy * s, ny: ux * s, cx, cy, ax: cx - ux * o.w / 2, ay: cy - uy * o.w / 2, bx: cx + ux * o.w / 2, by: cy + uy * o.w / 2 };
  },
  schedule(doc) { // 門窗編號
    const m = new Map(), n = { D: 0, W: 0, O: 0 };
    doc.floors.forEach(f => f.opens.forEach(o => {
      const k = [o.type, o.w, o.h, o.sill].join(), c = OPENS[o.type].code;
      if (!m.has(k)) m.set(k, { code: c + ++n[c], o, n: 0 }); m.get(k).n++; o._c = m.get(k).code;
    }));
    return [...m.values()];
  },
  autoDims(f) {
    const b = G.wallBox(f, G.solid); if (!b) return [];
    const all = G.wallBox(f), out = [], uniq = a => a.sort((p, q) => p - q).filter((v, i) => !i || v - a[i - 1] > 3);
    for (const side of ['t', 'l', 'b', 'r']) {
      const h = side === 't' || side === 'b', edge = { t: b.y0, b: b.y1, l: b.x0, r: b.x1 }[side], sg = side === 't' || side === 'l' ? -1 : 1;
      const base = { t: all.y0, b: all.y1, l: all.x0, r: all.x1 }[side], ax = [], op = [];
      for (const w of f.walls) if (G.solid(w)) {
        const [ux, uy] = G.dir(w), perp = h ? Math.abs(uy) > .99 : Math.abs(ux) > .99, par = h ? Math.abs(ux) > .99 : Math.abs(uy) > .99;
        if (perp && (h ? [w.y1, w.y2] : [w.x1, w.x2]).some(v => Math.abs(v - edge) < 13)) ax.push(h ? w.x1 : w.y1);
        if (par && Math.abs((h ? w.y1 : w.x1) - edge) < 13) for (const o of f.opens) if (o.wall === w.id) { const q = G.op(f, o); op.push(h ? q.ax : q.ay, h ? q.bx : q.by); }
      }
      const A = uniq(ax); if (A.length < 2) continue;
      out.push({ side, h, sg, base, axes: A, opens: op.length ? uniq([A[0], A[A.length - 1], ...op]) : null });
    }
    return out;
  }
};

/* 設計檢查：法規數值取自建築技術規則建築設計施工編第 32、33、38、41、43 條；其餘為設計師常用建議 */
function audit(doc) {
  const out = [], add = (lv, t, msg, ref, fi, id) => out.push({ lv, t, msg, ref, fi, id });
  doc.floors.forEach((f, fi) => {
    const R = G.faces(f), fl = doc.floors.length > 1 ? f.name + '・' : '';
    if (f.h < 210) add('bad', fl + '室內淨高不足', `目前 ${f.h} cm，居室與浴廁須達 210 cm。`, '施工編第 32 條', fi);
    const grp = R.map((_, i) => i), root = i => grp[i] === i ? i : root(grp[i]);
    R.forEach((a, i) => R.forEach((b, j) => { if (j > i && (a.use === 'out') === (b.use === 'out') && a.ws.some(w => w.k === 'l' && b.ws.includes(w))) grp[root(j)] = root(i); }));
    const L = {}; // 每組採光、通風、門
    R.forEach((r, i) => { const g = L[root(i)] ||= { rs: [], light: 0, air: 0, door: 0, line: 0 }; g.rs.push(r); if (r.ws.some(w => w.k === 'l')) g.line = 1; });
    for (const o of f.opens) {
      const q = G.op(f, o); if (!q) continue;
      const T = OPENS[o.type], e = q.w.t / 2 + 6, s = [G.faceAt(R, q.cx + q.nx * e, q.cy + q.ny * e), G.faceAt(R, q.cx - q.nx * e, q.cy - q.ny * e)];
      const outside = r => !r || r.use === 'out';
      s.forEach((r, k) => {
        if (!r) return; const g = L[root(R.indexOf(r))]; if (T.pass) g.door++;
        if (!outside(r) && outside(s[1 - k])) {
          if (T.glass) { g.light += o.w * Math.max(0, o.sill + o.h - Math.max(75, o.sill)) / 1e4; g.air += T.fixed ? 0 : o.w * o.h / 2e4; }
          else if (T.pass) g.air += o.w * o.h / 1e4;
        }
      });
      if (T.pass && T.code === 'D' && o.w < 70) add('warn', fl + '門寬偏窄', `${T.name} ${o.w} cm，建議至少 70–80 cm 以利搬運家具。`, '設計建議', fi, o.id);
    }
    for (const g of Object.values(L)) {
      const live = g.rs.filter(r => USES[r.use][1]), nm = fl + g.rs.filter(r => r.use !== 'hall').map(r => r.name).join('＋'), a = g.rs.reduce((s, r) => s + r.area, 0), id = g.rs[0].label && g.rs[0].label.id;
      if (g.rs[0].use !== 'out' && !g.door && !g.line) add('bad', nm + '沒有出入口', '這個封閉空間還沒有門或開口。', '設計建議', fi, id);
      if (live.length) {
        const need = a / 8, ok = g.light >= need - .005;
        add(ok ? 'ok' : 'bad', nm + (ok ? '採光合格' : '採光不足'), `有效採光 ${g.light.toFixed(2)} m²，需 ${need.toFixed(2)} m²（樓地板面積 1/8，離地 75 cm 以下不計）。`, '施工編第 41 條', fi, id);
        if (g.air < a * .05) add('warn', nm + '自然通風不足', `可開啟面積 ${g.air.toFixed(2)} m²，需 ${(a * .05).toFixed(2)} m²，或改設機械通風。`, '施工編第 43 條', fi, id);
      } else if (g.rs.some(r => r.use === 'bath') && g.air < a * .05) add('warn', nm + '需裝排風扇', '沒有足夠的可開啟窗，請設置機械通風。', '施工編第 43 條', fi, id);
    }
    for (const w of f.walls) if (w.k === 'r' && (w.h || 110) < 110) add('bad', fl + '欄杆太低', `目前 ${w.h} cm，露臺與陽台欄杆須達 110 cm（10 層以上 120 cm）。`, '施工編第 38 條', fi, w.id);
    const I = f.items.map(o => ({ o, c: CATALOG[o.type], z0: o.elev || 0, z1: (o.elev || 0) + o.h, p: G.corners(o, 2) })).filter(i => !i.c.free);
    for (let i = 0; i < I.length; i++) for (let j = i + 1; j < I.length; j++) {
      const a = I[i], b = I[j]; if (a.z0 < b.z1 && b.z0 < a.z1 && G.hit(a.p, b.p)) add('warn', fl + '家具重疊', `${a.c.name} 與 ${b.c.name} 位置重疊。`, '設計建議', fi, b.o.id);
    }
    for (const a of I) {
      for (const w of f.walls) if (w.k !== 'l' && G.len(w) > 1) {
        const [ux, uy] = G.dir(w), W = { x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2, w: G.len(w), d: w.t, rot: Math.atan2(uy, ux) * 180 / Math.PI };
        if (G.hit(a.p, G.corners(W))) { add('warn', fl + '家具卡進牆體', `${a.c.name} 與${WALLS[w.k].name}重疊。`, '設計建議', fi, a.o.id); break; }
      }
      for (const o of f.opens) if (o.type === 'door' || o.type === 'door2') {
        const q = G.op(f, o); if (!q) continue; const lw = o.type === 'door' ? o.w : o.w / 2, e = q.w.t / 2;
        const z = { x: q.cx + q.nx * (e + lw / 2), y: q.cy + q.ny * (e + lw / 2), w: o.w, d: lw, rot: Math.atan2(q.uy, q.ux) * 180 / Math.PI };
        if (a.z0 < 200 && G.hit(a.p, G.corners(z, 3))) add('warn', fl + '門片會撞到家具', `${a.c.name} 擋在 ${o._c || '門'} 的開啟範圍內。`, '設計建議', fi, a.o.id);
      }
      if (a.c.fam === 'stair' || a.c.fam === 'stairU') {
        const s = stairInfo(a.o, f.h), ok = s.r <= 20 && s.t >= 21 && s.w >= 75;
        add(ok ? 'ok' : 'bad', fl + (ok ? '樓梯尺寸合格' : '樓梯尺寸不符'), `級高 ${s.r.toFixed(1)}（≤20）、級深 ${s.t.toFixed(1)}（≥21）、淨寬 ${s.w.toFixed(0)} cm（≥75）。每層居室逾 200 m² 時標準更嚴。`, '施工編第 33 條', fi, a.o.id);
      }
    }
    const find = fam => I.filter(i => i.c.fam === fam).map(i => i.o), [sk, st, fr] = [find('sink')[0], find('stove')[0], find('fridge')[0]];
    if (sk && st && fr && find('sink').length === 1) {
      const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), s = d(sk, st) + d(st, fr) + d(fr, sk);
      add(s > 790 ? 'warn' : 'ok', fl + '廚房工作三角', `水槽、爐具、冰箱三邊合計 ${s.toFixed(0)} cm，上限約 790 cm；L 型與 U 型廚房以 360–660 cm 最順手。`, 'NKBA 廚房規劃指引', fi, sk.id);
    }
    for (const s of I.filter(i => i.c.fam === 'sofa')) for (const t of I.filter(i => i.c.coffee)) {
      const a = -s.o.rot * Math.PI / 180, dx = t.o.x - s.o.x, dy = t.o.y - s.o.y, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) > s.o.w / 2 || ly < 0 || ly > 200) continue;
      const par = Math.abs(Math.sin((t.o.rot - s.o.rot) * Math.PI / 180)) < .5, g = ly - s.o.d / 2 - (par ? t.o.d : t.o.w) / 2;
      if (g > 0 && g < 28) add('warn', fl + '沙發與茶几太近', `間距 ${g.toFixed(0)} cm，建議 30–50 cm。`, '設計建議', fi, t.o.id);
    }
  });
  doc.floors.forEach((f, fi) => { const R = G.faces(f); for (const o of f.items) { const z = Zone.check(R, o); if (z.ok) continue; const n = CATALOG[o.type].name; add(z.hard ? 'bad' : 'warn', (doc.floors.length > 1 ? f.name + '・' : '') + (z.hard ? `${n}放錯空間` : `${n}在室外`), `${z.hard ? `目前在「${z.r.name}」（${useName(z.r.use)}）。` : ''}適合放在：${Zone.allow(o.type)}。`, '家具合理區', fi, o.id); } });
  const k = { bad: 0, warn: 1, ok: 2 };
  return out.sort((a, b) => k[a.lv] - k[b.lv]);
}
function stairInfo(o, H) {
  const n = Math.ceil(H / 18), U = CATALOG[o.type].fam === 'stairU', w = U ? o.w / 2 : o.w, n1 = Math.floor(n / 2);
  return { n, n1, r: H / n, w, t: U ? (o.d - w) / n1 : o.d / (n - 1) };
}
