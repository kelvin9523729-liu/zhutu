/* 展示功能第二批：立體尺寸標註（Dim3）與機器人跑動線（Bot）。
   都由 show.js 呼叫；展示功能關閉時不會執行，也不會改動圖面資料。長度單位：公分，立體座標為公尺。 */

/* ---------- 畫在立體畫面上方的標示層 ---------- */
const Dim3 = {
  v: null,
  at(x, y, z) { const v = (Dim3.v ||= new THREE.Vector3()).set(x, y, z).project(V3.cam); return v.z > 1 || v.z < -1 ? null : [(v.x + 1) / 2 * V3.el.clientWidth, (1 - v.y) / 2 * V3.el.clientHeight]; },
  busy: () => Show.on && V3.mode === 'orbit' && Show.q >= 1 && (Show.dims || !!Bot.R),
  draw() { // 每次重繪立體時更新
    let e = document.querySelector('#dims3'); if (!Dim3.busy()) { if (e) e.remove(); return; }
    if (!e) { e = document.createElement('canvas'); e.id = 'dims3'; V3.R.domElement.after(e); }
    const w = V3.el.clientWidth, h = V3.el.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (e.width !== Math.round(w * k) || e.height !== Math.round(h * k)) { e.width = Math.round(w * k); e.height = Math.round(h * k); }
    const x = e.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); Dim3.paint(x);
  },
  paint(x) { if (!Dim3.busy()) return; V3.cam.updateMatrixWorld(); x.lineCap = 'round'; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle'; Dim3.used = []; if (Show.dims) { Dim3.house(x); Dim3.pick(x); } Bot.tags(x); },
  stroke(x, L, col, w = 1.3) { for (const [c, t] of [['rgba(255,255,255,.75)', w + 2.6], [col, w]]) { x.strokeStyle = c; x.lineWidth = t; x.beginPath(); for (const [a, b] of L) { x.moveTo(...a); x.lineTo(...b); } x.stroke(); } },
  /* 一段尺寸：兩端點、延伸線方向與文字 */
  seg(x, p, q, out, txt, col = '#14231f') {
    const a = Dim3.at(...p), b = Dim3.at(...q); if (!a || !b) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 5) return;
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, t = 4.5, ln = [[a, b]]; for (const c of [a, b]) ln.push([[c[0] - (ux - uy) * t, c[1] - (uy + ux) * t], [c[0] + (ux - uy) * t, c[1] + (uy + ux) * t]]);
    if (out) for (const c of [p, q]) { const i = Dim3.at(c[0] - out[0], c[1] - out[1], c[2] - out[2]), o = Dim3.at(...c); if (i && o) ln.push([i, o]); } Dim3.stroke(x, ln, col, 1.2);
    x.font = '600 12.5px Barlow,"Noto Sans TC",sans-serif'; const W = x.measureText(txt).width, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (L < W + 5 || Dim3.used.some(u => Math.hypot(u[0] - mx, u[1] - my) < 13)) return; Dim3.used.push([mx, my]);
    let g = Math.atan2(uy, ux); if (g > Math.PI / 2 || g <= -Math.PI / 2) g += Math.PI; x.save(); x.translate(mx, my); x.rotate(g); x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.92)'; x.strokeText(txt, 0, -8.5); x.fillStyle = col; x.fillText(txt, 0, -8.5); x.restore();
  },
  house(x) { // 外牆分段、軸線與總長：只畫面向鏡頭的邊，避免穿過房子
    const f = V3.doc.floors[V3.fi], D = G.autoDims(f), y = V3.y + .02, cx = Math.sin(V3.th), cz = Math.cos(V3.th), top = V3.ph < .3, gap = Math.max(.35, Math.min(2.4, 21 * .8284 * V3.r / (V3.el.clientHeight || 600) / Math.max(.45, Math.cos(V3.ph))));
    for (const d of D) {
      const face = (d.h ? cz : cx) * d.sg; if (!top && face < .12) continue; const P = (v, k) => { const o = d.base / 100 + d.sg * k; return d.h ? [v / 100, y, o] : [o, y, v / 100]; }, e = d.h ? [0, 0, d.sg * gap * .45] : [d.sg * gap * .45, 0, 0]; let k = gap * .8;
      const rows = [d.opens, d.axes, d.axes.length > 2 ? [d.axes[0], d.axes[d.axes.length - 1]] : null].filter(Boolean); if (V3.ph > 1.35) rows.splice(0, rows.length - 1); // 接近平視時各排會疊在一起，只留總長
      for (const r of rows) { for (let i = 1; i < r.length; i++) Dim3.seg(x, P(r[i - 1], k), P(r[i], k), e, String(Math.round(r[i] - r[i - 1]))); k += gap; }
    }
    if (top) return; const b = G.wallBox(f, G.solid); if (!b) return; // 高度：標在畫面最右側的牆角
    const c = [[b.x0, b.y0, -1, -1], [b.x1, b.y0, 1, -1], [b.x1, b.y1, 1, 1], [b.x0, b.y1, -1, 1]].map(p => ({ p, s: p[0] * cz - p[1] * cx })).sort((a, b) => b.s - a.s)[0].p, X = c[0] / 100 + cz * gap * .7, Z = c[1] / 100 - cx * gap * .7, out = [cz * gap * .4, 0, -cx * gap * .4];
    let h = V3.base; const fl = V3.doc.floors, many = fl.length > 1 && V3.all; fl.forEach((g, i) => { if (!many && i !== V3.fi) return; const t = h + g.h / 100; Dim3.seg(x, [X, h, Z], [X, t, Z], out, (fl.length > 1 ? g.name + ' ' : '') + '高 ' + g.h); h = t + .02; });
    if (many) { const q = gap * 1.1; Dim3.seg(x, [X + cz * q, V3.base, Z - cx * q], [X + cz * q, h - .02, Z - cx * q], out, '總高 ' + fl.reduce((s, g) => s + g.h, 0)); }
  },
  pick(x) { // 選取的家具：寬、深、高
    const g = V3.sel && V3.items.get(V3.sel), o = g && g.visible && V3.doc.floors[g.userData.fi].items.find(t => t.id === V3.sel); if (!o) return;
    const c = G.corners(o, -7), y = V3.doc.floors.length && g.getWorldPosition(new THREE.Vector3()).y + .03, cx = Math.sin(V3.th), cz = Math.cos(V3.th), n = c.map((p, i) => ({ i, s: p[0] * cx + p[1] * cz })).sort((a, b) => b.s - a.s)[0].i, P = (i, h = 0) => [c[(i + 4) % 4][0] / 100, y + h, c[(i + 4) % 4][1] / 100], col = '#b3331a';
    for (const d of [1, -1]) { const j = (n + d + 4) % 4, w = Math.min(n, j) % 2 === 0 && Math.abs(n - j) === 1; Dim3.seg(x, P(n), P(j), null, String(Math.round(w ? o.w : o.d)), col); } Dim3.seg(x, P(n), P(n, o.h / 100), null, '高 ' + Math.round(o.h), col);
  }
};

/* ---------- 機器人跑動線 ---------- */
const Bot = {
  C: 5, CAP: 60, kind: '', R: null, g: null, p: 0, run: false, stale: 0,
  /* r：半徑；z：佔用的高度範圍；fly：飛行高度 */
  TYPE: {
    vac: { name: '掃地機', r: 17.5, z: [0, 10], about: '直徑 35 cm，掃過室內地坪。' },
    cart: { name: '送物機器人', r: 25, z: [0, 120], about: '直徑 50 cm，從入口依序到每個空間再回來。' },
    fly: { name: '無人機', r: 25, z: [130, 175], fly: 150, about: '直徑 50 cm，在 150 cm 高度飛過每個空間。' }
  },

  /* ---- 找路：5 公分格網，每格記錄離牆與家具多遠 ---- */
  map(fi, T) {
    const f = V3.doc.floors[fi], b = G.wallBox(f), rooms = G.faces(f), C = Bot.C; if (!b || !rooms.length) return null; const W = Math.ceil((b.x1 - b.x0) / C) + 1, H = Math.ceil((b.y1 - b.y0) / C) + 1, N = W * H, clr = new Float32Array(N).fill(Bot.CAP), room = new Int16Array(N).fill(-1), X = i => b.x0 + i % W * C, Y = i => b.y0 + Math.floor(i / W) * C;
    const cell = (x, y) => Math.round((y - b.y0) / C) * W + Math.round((x - b.x0) / C);
    rooms.map((r, i) => ({ r, i })).sort((a, c) => c.r.gross - a.r.gross).forEach(({ r, i }) => { const q = G.bbox(r.poly); for (let y = Math.max(0, Math.floor((q.y0 - b.y0) / C)); y < H && b.y0 + y * C <= q.y1; y++) for (let x = Math.max(0, Math.floor((q.x0 - b.x0) / C)); x < W && b.x0 + x * C <= q.x1; x++) if (G.inside(r.poly, b.x0 + x * C + .01, b.y0 + y * C + .01)) room[y * W + x] = i; });
    const rect = (cx, cy, w, d, a) => { // 旋轉矩形的距離場
      const co = Math.cos(a), si = Math.sin(a), R = Math.hypot(w, d) / 2 + Bot.CAP; for (let y = Math.max(0, Math.floor((cy - R - b.y0) / C)); y < H && b.y0 + y * C <= cy + R; y++) for (let x = Math.max(0, Math.floor((cx - R - b.x0) / C)); x < W && b.x0 + x * C <= cx + R; x++) { const dx = b.x0 + x * C - cx, dy = b.y0 + y * C - cy, u = Math.max(0, Math.abs(dx * co + dy * si) - w / 2), v = Math.max(0, Math.abs(dy * co - dx * si) - d / 2), q = Math.hypot(u, v), i = y * W + x; if (q < clr[i]) clr[i] = q; }
    };
    for (const w of f.walls) {
      if (w.k === 'l' || w.k === 'r' && T.fly && T.fly > (w.h || 110) + 20) continue; const L = G.len(w), [e0, e1] = w.k === 'r' ? [0, 0] : G.ext(f, w), a = Math.atan2(w.y2 - w.y1, w.x2 - w.x1); let t = -e0; const put = (p, q) => { if (q - p > .5) { const [x, y] = G.at(w, (p + q) / 2); rect(x, y, q - p, w.t, a); } };
      for (const o of f.opens.filter(o => o.wall === w.id && OPENS[o.type].pass).sort((p, q) => p.p - q.p)) { put(t, o.p - o.w / 2); t = o.p + o.w / 2; } put(t, L + e1);
    }
    for (const o of f.items) for (const [x, y, w, d, a] of Bot.solid(o, T, f.h)) rect(x, y, w, d, a);
    const hole = fi && !T.fly ? V3.doc.floors[fi - 1].items.filter(o => /^stair/.test(o.type)) : []; for (const o of hole) rect(o.x, o.y, o.w, o.d, o.rot * Math.PI / 180); // 樓梯開口不能走
    const ok = new Uint8Array(N); for (let i = 0; i < N; i++) { const r = rooms[room[i]]; ok[i] = r && clr[i] >= T.r - .01 && !(T === Bot.TYPE.vac && r.use === 'out') && !(fi && r.use === 'stair' && !T.fly) ? 1 : 0; }
    return { f, fi, T, b, W, H, N, clr, room, rooms, ok, X, Y, cell, hole };
  },
  /* 家具在機器人高度範圍內真正佔到的部分：桌腳、椅子等逐件計算，中間的空隙可以走；樓梯視為整塊 */
  solid(o, T, fh) {
    const c = CATALOG[o.type], a = o.rot * Math.PI / 180, z = o.elev || 0; if (/^stair/.test(c.fam)) return [[o.x, o.y, o.w, o.d, a]]; const co = Math.cos(a), si = Math.sin(a), out = [];
    for (const p of F3[c.fam](o.w, o.d, o.h, c, o, fh)) {
      const [k, , x0, y0, z0] = p, ball = k !== 'b' && k !== 'c', lo = z + (ball ? y0 - p[5] * p[6] : y0), hi = z + (ball ? y0 + p[5] * p[6] : y0 + p[6]); if (hi <= 2 || lo >= T.z[1] + 1 || hi <= T.z[0]) continue; // 2 公分以下（地毯）可以越過
      const x = o.flip ? -x0 : x0, r = Math.max(p[5], k === 'c' ? p[7] : 0) * 2; out.push([o.x + x * co - z0 * si, o.y + x * si + z0 * co, k === 'b' ? p[5] : r, k === 'b' ? p[7] : r, a]);
    } return out;
  },
  door(m) { // 起點：對外的門；樓上從樓梯口開始
    const { f, rooms } = m, S = []; if (m.fi) { const h = m.hole[0] || V3.doc.floors[m.fi - 1].items.find(o => /^stair/.test(o.type)); if (h) return { x: h.x, y: h.y, far: 260, n: '樓梯口' }; }
    for (const o of f.opens) { const q = G.op(f, o); if (!q || !OPENS[o.type].pass) continue; const e = q.w.t / 2 + 8, s = [1, -1].map(k => G.faceAt(rooms, q.cx + q.nx * e * k, q.cy + q.ny * e * k)), i = s.findIndex(r => r && r.use !== 'out'), z = s[1 - i]; if (i < 0 || z && z.use !== 'out') continue; const k = i ? -1 : 1; S.push({ x: q.cx + q.nx * k * (q.w.t / 2 + 30), y: q.cy + q.ny * k * (q.w.t / 2 + 30), far: 150, n: '入口', v: (OPENS[o.type].glass ? 9 : 0) + (z ? 2 : 0) + ['door', 'door2', 'slide', 'open', 'winbig', 'garage'].indexOf(o.type) / 10 }); }
    return S.sort((a, b) => a.v - b.v)[0] || null;
  },
  flood(m, s) { const R = new Uint8Array(m.N), Q = [s]; R[s] = 1; for (let k = 0; k < Q.length; k++) { const i = Q[k], x = i % m.W; for (const [j, t] of [[i - 1, x > 0], [i + 1, x < m.W - 1], [i - m.W, i >= m.W], [i + m.W, i < m.N - m.W]]) if (t && m.ok[j] && !R[j]) { R[j] = 1; Q.push(j); } } R.n = Q.length; return R; },
  /* 最短路徑（優先走寬的地方），碰到第一個符合 hit 的格子就停 */
  path(m, s, hit) {
    const { W, N, ok, clr } = m, D = new Float32Array(N).fill(1e9), P = new Int32Array(N).fill(-1), done = new Uint8Array(N), K = [], V = [], r = m.T.r; const push = (i, d) => { let c = K.length; K.push(d); V.push(i); while (c) { const p = c - 1 >> 1; if (K[p] <= d) break; K[c] = K[p]; V[c] = V[p]; c = p; } K[c] = d; V[c] = i; };
    const pop = () => { const i = V[0], d = K.pop(), v = V.pop(), n = K.length; if (n) { let c = 0; for (;;) { let q = 2 * c + 1; if (q >= n) break; if (q + 1 < n && K[q + 1] < K[q]) q++; if (K[q] >= d) break; K[c] = K[q]; V[c] = V[q]; c = q; } K[c] = d; V[c] = v; } return i; };
    D[s] = 0; push(s, 0); while (K.length) {
      const i = pop(); if (done[i]) continue; done[i] = 1; if (hit(i)) { const o = []; for (let j = i; j >= 0; j = P[j]) o.push(j); return o.reverse(); }
      const x = i % W; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dy || x + dx < 0 || x + dx >= W) continue; const j = i + dy * W + dx; if (j < 0 || j >= N || !ok[j] || done[j] || dx && dy && (!ok[i + dx] || !ok[i + dy * W])) continue; const d = D[i] + (dx && dy ? 1.414 : 1) * (1 + 1.6 * Math.max(0, 1 - (clr[j] - r) / 25)); if (d < D[j]) { D[j] = d; P[j] = i; push(j, d); } }
    } return null;
  },
  sees(m, a, c, min) { const x0 = a % m.W, y0 = Math.floor(a / m.W), x1 = c % m.W, y1 = Math.floor(c / m.W), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2; for (let i = 1; i < n; i++) { const j = Math.round(y0 + (y1 - y0) * i / n) * m.W + Math.round(x0 + (x1 - x0) * i / n); if (!m.ok[j] || m.clr[j] < min) return false; } return true; },
  smooth(m, p) { const o = [p[0]]; for (let i = 0; i < p.length - 1;) { let j = Math.min(p.length - 1, i + 90), lo = 1e9; for (; j > i + 1; j--) { lo = 1e9; for (let k = i; k <= j; k++) lo = Math.min(lo, m.clr[p[k]]); if (Bot.sees(m, p[i], p[j], Math.min(lo, m.T.r + 15))) break; } o.push(p[j]); i = j; } return o; },

  plan(fi, kind) {
    const T = Bot.TYPE[kind], m = Bot.map(fi, T); if (!m) return { err: '這一層還沒有封閉的空間，請先在平面畫好牆。' }; const st = Bot.door(m), near = (x, y, far, set) => { let k = -1, d = far; for (let i = 0; i < m.N; i++) if (set[i]) { const q = Math.hypot(m.X(i) - x, m.Y(i) - y); if (q < d) { d = q; k = i; } } return k; };
    let s = st ? near(st.x, st.y, st.far, m.ok) : -1, reach = s < 0 ? null : Bot.flood(m, s), warn = st && s < 0 ? st.n + '附近過不去，改從室內出發。' : '';
    if (!reach || kind === 'vac') { const seen = new Uint8Array(m.N); let best = reach; for (let i = 0; i < m.N; i++) if (m.ok[i] && !seen[i]) { const q = Bot.flood(m, i); for (let j = 0; j < m.N; j++) if (q[j]) seen[j] = 1; if (!best || q.n > best.n) best = q; } if (!best) return { err: `${T.name}（直徑 ${T.r * 2} cm）在這一層沒有走得動的地方。` }; if (best !== reach) { reach = best; const c = st || { x: m.rooms[0].c[0], y: m.rooms[0].c[1] }; s = near(c.x, c.y, 1e9, reach); } }
    const n = m.rooms.length, cnt = new Array(n).fill(0), tg = new Array(n).fill(-1), sc = new Array(n).fill(-1e9); for (let i = 0; i < m.N; i++) if (reach[i]) { const r = m.room[i], q = m.rooms[r], v = Math.min(60, m.clr[i]) - .22 * Math.hypot(m.X(i) - q.c[0], m.Y(i) - q.c[1]); cnt[r]++; if (v > sc[r]) { sc[r] = v; tg[r] = i; } }
    const want = m.rooms.map((r, i) => i).filter(i => m.rooms[i].use !== 'stair' && !(kind === 'vac' && m.rooms[i].use === 'out')), miss = want.filter(i => cnt[i] < 12).map(i => m.rooms[i].name); let P = [s], stops = [], slim = null;
    const join = p => { for (let i = 1; i < p.length; i++) P.push(p[i]); };
    if (kind === 'vac') {
      const K = 6, W = m.W, todo = new Uint8Array(m.N), left = new Array(n).fill(0); for (let y = 0; y < m.H; y += K) for (let x = 0; x < W; x += K) { const i = y * W + x; if (reach[i]) { todo[i] = 1; left[m.room[i]]++; } }
      let c = s, lx = K, ly = K * W, vert = false; const take = i => { if (todo[i]) { todo[i] = 0; left[m.room[i]]--; } }; take(c);
      for (let g = 0; g < 6000; g++) { // 來回掃，走不動時移到最近還沒掃的地方
        const rm = m.room[c], cx = c % W; let to = -1; for (const d of vert ? [-lx, lx, ly] : [lx, ly, -ly]) { const j = c + d; if (j < 0 || j >= m.N || Math.abs(d) === K && (cx + d < 0 || cx + d >= W) || !todo[j] || m.room[j] !== rm || !Bot.sees(m, c, j, T.r)) continue; to = j; vert = Math.abs(d) !== K; if (vert) ly = d; else lx = d; break; }
        if (to >= 0) { P.push(to); c = to; take(c); continue; } if (!left.some(v => v > 0)) break;
        const p = Bot.path(m, c, i => todo[i] && (left[rm] <= 0 || m.room[i] === rm)); if (!p) break; join(Bot.smooth(m, p)); c = p[p.length - 1]; vert = true; take(c);
      }
    } else {
      const go = new Map(want.filter(i => cnt[i] >= 12).map(i => [tg[i], i])); let c = s; const trip = p => { for (const i of p) if (m.clr[i] < Bot.CAP && (!slim || m.clr[i] < slim.d)) slim = { d: m.clr[i], x: m.X(i), y: m.Y(i) }; join(Bot.smooth(m, p)); c = p[p.length - 1]; };
      while (go.size) { const p = Bot.path(m, c, i => go.has(i)); if (!p) break; trip(p); stops.push({ at: P.length - 1, n: m.rooms[go.get(c)].name }); go.delete(c); } const p = Bot.path(m, c, i => i === s); if (p) trip(p);
    }
    const Q = P.filter((v, i) => !i || v !== P[i - 1]).map(i => [m.X(i), m.Y(i)]), S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]) / 100);
    const R = { fi, kind, T, pts: Q, S, len: S[S.length - 1], miss, warn, n: want.length, slim: slim && { w: Math.round(slim.d * 2), x: slim.x, y: slim.y }, stops: stops.length };
    if (kind === 'vac') { const k = Math.floor(T.r / Bot.C), D = new Uint8Array(m.N); let a = 0; for (let i = 0; i < m.N; i++) if (reach[i]) for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx++) if (dx * dx + dy * dy <= (T.r / Bot.C) ** 2) { const j = i + dy * m.W + dx; if (j >= 0 && j < m.N) D[j] = 1; } for (let i = 0; i < m.N; i++) if (D[i] && m.clr[i] > 0 && m.room[i] >= 0) a++; R.area = a * Bot.C * Bot.C / 1e4; R.all = want.reduce((t, i) => t + m.rooms[i].area, 0); R.area = Math.min(R.area, R.all); }
    return R;
  },

  /* ---- 立體模型 ---- */
  sig: () => JSON.stringify(V3.doc.floors.map(f => [f.walls, f.opens, f.items, f.labels])),
  model(k) {
    const g = new THREE.Group(), M = c => new THREE.MeshLambertMaterial({ color: c }), add = (q, c, x, y, z) => { const o = new THREE.Mesh(q, M(c)); o.position.set(x, y, z); g.add(o); return o; }, B = (...a) => new THREE.BoxGeometry(...a), Y = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 40);
    if (k === 'vac') { add(Y(.17, .175, .07), '#f2f4f3', 0, .055, 0); add(Y(.176, .176, .03), '#26332f', 0, .035, 0); add(Y(.05, .055, .02), '#d2562b', 0, .1, .04); add(B(.12, .012, .03), '#26332f', 0, .092, -.1); }
    else if (k === 'cart') { add(Y(.24, .25, .16), '#26332f', 0, .1, 0); for (const y of [.42, .72]) add(Y(.22, .22, .025), '#e9edeb', 0, y, 0); add(B(.05, .85, .1), '#e9edeb', 0, .6, .19); add(B(.3, .2, .05), '#1b2a27', 0, 1.1, .16); add(B(.25, .15, .01), '#57c7ae', 0, 1.1, .13); add(B(.24, .16, .2), '#d2562b', 0, .52, -.03); }
    else { add(B(.16, .06, .2), '#f2f4f3', 0, 0, 0); add(B(.06, .04, .05), '#1b2a27', 0, -.04, -.1); g.userData.rot = []; for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = add(B(.2, .018, .02), '#26332f', x * .1, .01, z * .1); a.rotation.y = -Math.atan2(z, x); add(Y(.012, .012, .05), '#26332f', x * .17, .02, z * .17); const r = add(B(.17, .005, .018), '#d2562b', x * .17, .05, z * .17); g.userData.rot.push(r); } }
    const s = new THREE.Mesh(new THREE.CircleGeometry(k === 'fly' ? .2 : k === 'vac' ? .21 : .3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .22, depthWrite: false })); s.position.y = k === 'fly' ? -1.47 : .022; g.add(s); return g;
  },
  strip(pts, w, y) { // 沿路徑的平面帶狀面；每段六個頂點，方便只畫出走過的部分
    const V = []; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L * w / 2, uy = (b[1] - a[1]) / L * w / 2, A = [a[0] - ux, a[1] - uy], B = [b[0] + ux, b[1] + uy], P = (p, s) => V.push((p[0] - uy * s) / 100, y, (p[1] + ux * s) / 100); P(A, 1); P(B, 1); P(A, -1); P(A, -1); P(B, 1); P(B, -1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); return g;
  },
  clear() { if (Bot.g) { Bot.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); V3.S.remove(Bot.g); } Bot.g = Bot.R = null; Bot.kind = ''; Bot.run = false; clearTimeout(Bot.stale); Bot.stale = 0; if (V3.ready) V3.dirty = true; },
  make() {
    const k = Bot.kind, R = Bot.plan(V3.fi, k), key = Bot.sig(), fi = V3.fi; Bot.clear(); Bot.kind = k; Bot.key = key; Bot.fi = fi; Bot.p = 0; Bot.err = R.err || ''; if (R.err) return; Bot.R = R; const g = Bot.g = new THREE.Group(), y = R.T.fly ? 1.42 : .03, mt = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: 2 });
    if (R.pts.length > 1) { g.add(new THREE.Mesh(Bot.strip(R.pts, k === 'vac' ? 2 : 4, y), mt('#d2562b', k === 'vac' ? .28 : .4))); g.add(Bot.trail = new THREE.Mesh(Bot.strip(R.pts, k === 'vac' ? 29 : 8, y + .004), mt(k === 'vac' ? '#2fb3a0' : '#d2562b', k === 'vac' ? .3 : .95))); for (const o of g.children) { o.renderOrder = 2; o.frustumCulled = false; } } else Bot.trail = null;
    g.add(Bot.m = Bot.model(k)); V3.S.add(g); Bot.put(0);
  },
  put(dt) { // 依走過的距離擺放機器人
    const R = Bot.R; if (!R) return; Bot.g.visible = Show.q >= 1 && V3.mode === 'orbit' && V3.fi === R.fi; Bot.g.position.y = V3.y; let i = 1; while (i < R.S.length - 1 && R.S[i] < Bot.p) i++; const a = R.pts[i - 1], b = R.pts[i] || a, t = R.S.length > 1 ? Math.min(1, (Bot.p - R.S[i - 1]) / (R.S[i] - R.S[i - 1] || 1)) : 0, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
    Bot.x = x; Bot.z = z; Bot.m.position.set(x / 100, R.T.fly ? R.T.fly / 100 : 0, z / 100); if (b !== a) { const to = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), d = to - Bot.m.rotation.y; Bot.m.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (dt ? Math.min(1, dt * 9) : 1); } for (const r of Bot.m.userData.rot || []) r.rotation.y += dt * 40;
    if (Bot.trail) Bot.trail.geometry.setDrawRange(0, Bot.p >= R.len ? Infinity : Math.max(0, i - 1) * 6);
  },
  tick(dt) {
    const R = Bot.R; if (!R || !Bot.run || Show.q < 1) return; Bot.p = Math.min(R.len, Bot.p + dt * Show.speed * Math.max(1.2, Math.min(9, R.len / 35))); if (Bot.p >= R.len) Bot.run = false; Bot.put(dt); V3.dirty = true; const e = document.querySelector('#botq'); if (e) e.textContent = Bot.walked(); if (!Bot.run) Show.draw();
  },
  after() { // 房子重建後：圖面有改就重新找路
    if (!Bot.kind) return; if (V3.mode === 'orbit' && (V3.all && V3.doc.floors.length > 1 || !V3.noRoof && V3.doc.roof.type !== 'none')) { Bot.clear(); if (!V3.noRoof) Show.keep = null; return; } // 換了圖面、改看全屋或裝回屋頂時結束
    if (V3.fi !== Bot.fi && V3.mode === 'orbit' || Bot.key !== Bot.sig()) { Bot.run = false; if (Bot.g) Bot.g.visible = false; clearTimeout(Bot.stale); Bot.stale = setTimeout(() => { Bot.stale = 0; if (Show.on && Bot.kind && V3.mode === 'orbit') { Bot.make(); V3.dirty = true; Show.draw(); } }, 250); } else Bot.put(0);
  },

  /* ---- 操作與面板 ---- */
  start(k) {
    if (Bot.kind === k && Bot.R) return Bot.toggle(); Show.done(); Show.spin = false; const a = Show.cam(); Show.keep ||= { all: V3.all, noRoof: V3.noRoof }; V3.noRoof = true; Bot.clear(); Bot.kind = k; if (V3.doc.floors.length > 1 && V3.all) V3.all = false; Bot.fi = V3.fi; Bot.key = Bot.sig(); zhutu.redraw(); V3.home(); V3.ph = .5; V3.th = a.th; Show.goTo(a, Show.cam()); Bot.make(); Bot.run = !!Bot.R && Bot.R.len > 0; Show.draw();
  },
  toggle() { if (!Bot.R) return; if (Bot.run) Bot.run = false; else { if (Bot.p >= Bot.R.len) { Bot.p = 0; Bot.put(0); } Bot.run = Bot.R.len > 0; } V3.dirty = true; Show.draw(); },
  skip() { if (!Bot.R) return; Bot.p = Bot.R.len; Bot.run = false; Bot.put(0); V3.dirty = true; Show.draw(); },
  end() { Bot.clear(); Bot.err = ''; Show.whole(); Show.draw(); },
  walked: () => `已走 ${Bot.p.toFixed(1)}／${Bot.R.len.toFixed(1)} m`,
  box() {
    const R = Bot.R, T = Bot.TYPE[Bot.kind]; let h = `<h3>機器人動線</h3><div class="btns">${Object.entries(Bot.TYPE).map(([k, t]) => `<button class="b ${Bot.kind === k ? 'on' : ''}" data-show="bot" data-k="${k}" aria-pressed="${Bot.kind === k}">${t.name}</button>`).join('')}</div>`; if (!T) return h + '<p class="note">在目前樓層跑一次，看看過不過得去、哪裡最窄。</p>';
    h += `<p class="note">${T.about}</p>`; if (Bot.err) return h + `<p class="bad3">${esc(Bot.err)}</p><div class="btns"><button class="b" data-show="botend">結束</button></div>`; if (!R) return h;
    h += `<div class="btns"><button class="b pri" data-show="botgo">${Bot.run ? '暫停' : Bot.p >= R.len ? '再跑一次' : '繼續'}</button><button class="b" data-show="botskip">直接看結果</button><button class="b" data-show="botend">結束</button></div><p class="note" id="botq">${Bot.walked()}</p><ul class="res3">`;
    if (R.warn) h += `<li class="bad3">${esc(R.warn)}</li>`; if (R.kind === 'vac') h += `<li>掃得到 ${R.area.toFixed(1)} m²，室內共 ${R.all.toFixed(1)} m²（其餘是家具、牆邊與窄縫）</li>`; else { h += `<li>到得了 ${R.n - R.miss.length}／${R.n} 個空間</li>`; if (R.slim) h += `<li>路線最窄處淨寬約 ${R.slim.w} cm</li>`; }
    return h + (R.miss.length ? `<li class="bad3">過不去：${esc(R.miss.join('、'))}</li>` : '<li>所有空間都過得去</li>') + '</ul>';
  },
  spots() { // 標籤位置，空間名稱會讓開
    const R = Bot.R; if (!R || !Bot.g.visible) return []; const y = V3.y, a = Dim3.at(Bot.x / 100, y + (R.T.fly ? 1.6 : R.kind === 'vac' ? .12 : 1.22), Bot.z / 100), b = R.slim && Dim3.at(R.slim.x / 100, y + (R.T.fly ? 1.42 : .03), R.slim.y / 100);
    return [a && { x: a[0], y: a[1] - 24, W: R.T.name.length * 13 + 14 }, b && { x: b[0], y: b[1] - 24, W: 66 }, b && { x: b[0], y: b[1], W: 18 }].filter(Boolean);
  },
  tags(x) { // 名稱與最窄處標籤
    const R = Bot.R; if (!R || !Bot.g.visible) return; const tag = (p, t, bg) => { if (!p) return; x.font = '600 12.5px "Noto Sans TC","Microsoft JhengHei",sans-serif'; const W = x.measureText(t).width + 14, y = p[1] - 24; x.fillStyle = bg; x.beginPath(); x.roundRect(p[0] - W / 2, y - 11, W, 22, 5); x.fill(); x.beginPath(); x.moveTo(p[0] - 5, y + 10.5); x.lineTo(p[0] + 5, y + 10.5); x.lineTo(p[0], y + 17); x.fill(); x.fillStyle = '#fff'; x.fillText(t, p[0], y + .5); };
    if (R.slim) { const h = V3.y + (R.T.fly ? 1.42 : .03), p = Dim3.at(R.slim.x / 100, h, R.slim.y / 100); if (p) { x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(p[0], p[1], 7, 0, 7); x.stroke(); x.strokeStyle = '#8a1f10'; x.lineWidth = 2; x.stroke(); tag(p, '最窄 ' + R.slim.w, '#8a1f10'); } }
    tag(Dim3.at(Bot.x / 100, V3.y + (R.T.fly ? 1.6 : R.kind === 'vac' ? .12 : 1.22), Bot.z / 100), R.T.name, '#12302b');
  }
};
