/* 2D 平面圖：產生 SVG 字串，螢幕顯示、出圖、匯出共用同一套 */
const INK = '#22302d', NS = 'vector-effect="non-scaling-stroke"';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const FLOORFILL = { wood: '#f3e4cc', tile: '#eef1f0', bath: '#e1edf0', deck: '#e8d6b8', carpet: '#e6e6ea', stone: '#e5e2db', grass: '#dbe8cf' };
const DEFS = `<defs>
<pattern id="f-wood" width="120" height="30" patternUnits="userSpaceOnUse"><rect width="120" height="30" fill="#f3e4cc"/><path d="M0 0H120M0 15H120M30 0V15M90 15V30" stroke="#e6d3b3" stroke-width=".7" fill="none"/></pattern>
<pattern id="f-tile" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#eef1f0"/><path d="M0 0H60M0 0V60" stroke="#dbe2df" stroke-width=".8" fill="none"/></pattern>
<pattern id="f-bath" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#e1edf0"/><path d="M0 0H20M0 0V20" stroke="#cbdde2" stroke-width=".7" fill="none"/></pattern>
<pattern id="f-deck" width="200" height="14" patternUnits="userSpaceOnUse"><rect width="200" height="14" fill="#e8d6b8"/><path d="M0 0H200" stroke="#d3bc96" stroke-width="1" fill="none"/></pattern>
<pattern id="f-carpet" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#e9e9ec"/><circle cx="3" cy="3" r=".9" fill="#cdcdd6"/><circle cx="8" cy="8" r=".9" fill="#cdcdd6"/></pattern>
<pattern id="f-stone" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="#e7e4dd"/><path d="M0 0H80M0 40H80M30 0V40M60 40V80" stroke="#cbc6ba" stroke-width="1" fill="none"/></pattern>
<pattern id="f-grass" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#dbe8cf"/><path d="M5 9l2-5 2 5M20 24l2-5 2 5" stroke="#a9c593" stroke-width="1" fill="none"/></pattern></defs>`;

const LUCK = ['#22302d', '#c0201a'];
const Plan = {
  fmt: 'cm', fs: 18, lw: { dim: .8, fur: 1, op: 1.25 },
  /* 字高（公分）；min 為讀得清楚的最小字高，隨縮放或出圖比例而定 */
  fontSize(f, min = 0) { const b = G.wallBox(f), s = b ? Math.max(15, Math.min(24, Math.max(b.x1 - b.x0, b.y1 - b.y0) / 62)) : 18; return Math.max(s, Math.min(s * 1.6, min)); },
  tw: (t, fs) => [...String(t)].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 1 : .56), 0) * fs,
  opening(f, o, tag) {
    const q = G.op(f, o); if (!q) return ''; const { w, ux, uy, nx, ny, ax, ay, bx, by } = q, h = w.t / 2, W = o.w;
    const P = (t, s) => r2(ax + ux * t + nx * s) + ' ' + r2(ay + uy * t + ny * s), ln = (...a) => `<path d="M${a.join('L')}" fill="none"/>`;
    const box = (t0, t1, s0, s1, a = '') => `<path d="M${P(t0, s0)}L${P(t1, s0)}L${P(t1, s1)}L${P(t0, s1)}Z" ${a}/>`;
    let g = box(0, W, -h - .6, h + .6, 'fill="#fff" stroke="none"');
    const leaf = (hinge, end, r) => { // 門片＋90 度弧
      const s = end > hinge ? 1 : -1, cross = (ux * ny - uy * nx) * s > 0 ? 0 : 1;
      return box(hinge, hinge + s * 4, h, h + r, 'fill="#fff"') + `<path d="M${P(hinge, h + r)}A${r} ${r} 0 0 ${cross} ${P(end, h)}" class="arc" fill="none" stroke-width="${r2(Plan.lw.op * .6)}"/>`;
    };
    if (o.type === 'door') g += o.hinge ? leaf(W, 0, W) : leaf(0, W, W);
    else if (o.type === 'door2') g += leaf(0, W / 2, W / 2) + leaf(W, W / 2, W / 2);
    else if (o.type === 'slide') g += box(o.hinge ? 0 : -W * .1, o.hinge ? W * 1.1 : W, h + 1.5, h + 5.5, 'fill="#fff"') + ln(P(0, -h), P(0, h)) + ln(P(W, -h), P(W, h));
    else if (o.type === 'garage') g += ln(P(0, 0), P(W, 0)).replace('fill', 'stroke-dasharray="10 6" fill') + box(0, W, h, h + 8, 'fill="none" stroke-dasharray="4 4"');
    else if (o.type === 'open') g += ln(P(0, -h), P(W, -h)).replace('fill', 'stroke-dasharray="6 6" fill') + ln(P(0, h), P(W, h)).replace('fill', 'stroke-dasharray="6 6" fill');
    else {
      g += box(0, W, -h, h, 'fill="#fff"');
      if (o.type === 'winfix') g += ln(P(0, 0), P(W, 0));
      else { const n = W > 260 ? 4 : 2, e = W / n; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; g += box(i * e - (i ? 4 : 0), (i + 1) * e + (i < n - 1 ? 4 : 0), s > 0 ? .4 : -4, s > 0 ? 4 : -.4, 'fill="#cfe6ee"'); } }
    }
    g += ln(P(0, -h), P(0, h)) + ln(P(W, -h), P(W, h));
    if (tag && o._c) { const r = r2(Math.max(11, Plan.fs * .68)), hit = (x, y) => f.labels.some(l => Math.abs(l.x - x) < Plan.fs * 2.3 + r && y > l.y - Plan.fs * 1.3 - r && y < l.y + Plan.fs * 2.2 + r),
      at = ([s, e]) => [q.cx - e * nx * (h + r + 4) - ny * s * o.w, q.cy - e * ny * (h + r + 4) + nx * s * o.w], [x, y] = at([[0, 1], [.36, 1], [-.36, 1], [0, -1], [.36, -1], [-.36, -1]].find(c => !hit(...at(c))) || [0, 1]); if (!Plan.scr || !hit(x, y)) g += `<g class="tag" stroke-width=".8"><circle cx="${r2(x)}" cy="${r2(y)}" r="${r}" fill="#fff"/><text x="${r2(x)}" y="${r2(y + r * .34)}" font-size="${r2(r * .98)}" font-weight="600" text-anchor="middle" stroke="none" fill="${INK}">${o._c}</text></g>`; }
    return g;
  },
  dim(x1, y1, x2, y2, off, fs, full = true) { // 標註線：off 為法向偏移
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux;
    const a = [x1 + nx * off, y1 + ny * off], c = [x2 + nx * off, y2 + ny * off], k = 5, sg = Math.sign(off) || 1;
    let ang = Math.atan2(uy, ux) * 180 / Math.PI, fl = 1; if (ang > 89.9 || ang <= -90.1) { ang += 180; fl = -1; }
    const mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, tick = p => `M${r2(p[0] - (ux + nx) * k)} ${r2(p[1] - (uy + ny) * k)}L${r2(p[0] + (ux + nx) * k)} ${r2(p[1] + (uy + ny) * k)}`;
    return `<path d="M${r2(a[0] - nx * 10 * sg)} ${r2(a[1] - ny * 10 * sg)}L${r2(a[0] + nx * 6 * sg)} ${r2(a[1] + ny * 6 * sg)}M${r2(c[0] - nx * 10 * sg)} ${r2(c[1] - ny * 10 * sg)}L${r2(c[0] + nx * 6 * sg)} ${r2(c[1] + ny * 6 * sg)}M${a.map(r2).join(' ')}L${c.map(r2).join(' ')}" fill="none" stroke-width="${Plan.lw.dim}"/><path class="tk" d="${tick(a)}${tick(c)}" fill="none" stroke-width="${r2(Plan.lw.dim * 2.4)}"/>`
      + `<text transform="translate(${r2(mx)} ${r2(my)}) rotate(${r2(ang)})" y="${-fs * .3}" font-size="${r2(Math.max(fs * .7, Math.min(fs, fs * L * .94 / Plan.tw(Math.round(L), fs))))}" font-weight="500" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-opacity=".9" stroke-width="${r2(fs * .26)}" fill="${INK}">${Math.round(L)}</text>` + (Plan.fmt === 'cm' ? '' : (r => `<text transform="translate(${r2(mx)} ${r2(my)}) rotate(${r2(ang)})" y="${r2(fs * .95)}" font-size="${r2(fs * .78)}" font-weight="700" text-anchor="middle" stroke="none" fill="${LUCK[+r.ok]}">${full && L > fs * 3 ? r.ch + '・' + r.sub : r.ch}</text>`)(Feng.read(Math.round(L), Plan.fmt)));
  },
  autoDims(f, fs) {
    let g = '', ax = ''; const gap = fs * (Plan.fmt === 'cm' ? 2.1 : 2.75);
    for (const D of G.autoDims(f)) {
      const P = (v, k) => D.h ? [v, D.base + D.sg * k] : [D.base + D.sg * k, v], full = D.side === 't' || D.side === 'l';
      const row = (a, k) => a.slice(1).map((v, i) => { const p = P(a[i], k), q = P(v, k); return Plan.dim(p[0], p[1], q[0], q[1], 0, fs, false); }).join('');
      let k = 22 + fs * (full && Plan.fmt === 'cm' ? 1.6 : 2.75); if (D.opens) { g += row(D.opens, k); k += gap; } g += row(D.axes, k); k += gap;
      if (D.axes.length > 2) { g += row([D.axes[0], D.axes[D.axes.length - 1]], k); k += gap - fs * .7; }
      if (full) D.axes.forEach((v, i) => { const p = P(v, k + fs), q = P(v, k - fs * 1.2); ax += `<path d="M${q.map(r2).join(' ')}L${P(v, k).map(r2).join(' ')}" fill="none" stroke-width="${Plan.lw.dim}"/><circle cx="${r2(p[0])}" cy="${r2(p[1])}" r="${r2(fs)}" fill="#fff" stroke-width="${r2(Plan.lw.dim * 1.6)}"/><text x="${r2(p[0])}" y="${r2(p[1] + fs * .36)}" font-size="${r2(fs)}" font-weight="600" text-anchor="middle" stroke="none" fill="${INK}">${D.h ? i + 1 : String.fromCharCode(65 + i)}</text>`; });
    }
    return ax + g;
  },
  extent(f, dims = true, min = 0) { // 出圖範圍
    const b = G.wallBox(f) || { x0: 0, y0: 0, x1: 800, y1: 600 }, m = dims ? Plan.fontSize(f, min) * (Plan.fmt === 'cm' ? 10.2 : 12.2) + 40 : 30, c = [[b.x0 - m, b.y0 - m], [b.x1 + m * .8, b.y1 + m * .8]];
    for (const o of f.items) c.push(...G.corners(o)); return G.bbox(c);
  },
  svg(doc, fi, o = {}) {
    const f = doc.floors[fi], L = o.layers || {}, sel = o.sel || new Set(), R = o.rooms || G.faces(f), fs = Plan.fontSize(f, o.min), lod = o.s || 1; Plan.fs = fs; Plan.scr = o.s < .8;
    /* 線寬階層：剖到的牆 > 門窗 > 家具 > 尺寸線；出圖時以毫米換算 */
    Plan.lw = o.mm ? { dim: r2(.13 * o.mm / 10), fur: r2(.16 * o.mm / 10), op: r2(.22 * o.mm / 10) } : { dim: .8, fur: 1, op: 1.25 }; G.schedule(doc); Plan.fmt = doc.fmt || 'cm';
    let g = DEFS; const u = doc.under;
    if (u && L.under !== false) g += `<image href="${esc(u.src)}" x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" opacity="${u.op}" preserveAspectRatio="none"/>`;
    if (fi > 0 && L.ghost) g += `<g stroke="#9db0aa" stroke-dasharray="8 6" fill="none" opacity=".8">` + doc.floors[fi - 1].walls.filter(G.solid).map(w => `<path d="M${w.x1} ${w.y1}L${w.x2} ${w.y2}" ${NS}/>`).join('') + '</g>';
    const pth = p => 'M' + p.map(v => r2(v[0]) + ' ' + r2(v[1])).join('L') + 'Z';
    g += '<g>' + R.map((r, i) => `<path class="room" data-face="${i}" d="${pth(r.poly)}${r.holes.map(pth).join('')}" fill-rule="evenodd" fill="${L.mat === false ? '#fff' : lod < .3 ? FLOORFILL[r.mat] : `url(#f-${r.mat})`}" fill-opacity="${u && L.under !== false ? .35 : 1}"/>`).join('') + '</g>';
    if (L.items !== false) {
      const it = a => a.map(i => `<g class="it" data-id="${i.id}" transform="translate(${r2(i.x)} ${r2(i.y)}) rotate(${r2(i.rot)})${i.flip ? ' scale(-1 1)' : ''}" fill="${i.color || '#f8f5ef'}" ${i.elev > 100 ? 'fill-opacity=".45"' : ''}>${sym(i)}</g>`).join('');
      const low = f.items.filter(i => CATALOG[i.type].low), hi = f.items.filter(i => !CATALOG[i.type].low);
      g += `<g class="fu" stroke="#44544f" stroke-width="${Plan.lw.fur}" stroke-linejoin="round" stroke-linecap="round">${it(low)}${it(hi)}</g>`;
    }
    const seg = (w, tr) => { const [a, b] = G.ext(f, w), [ux, uy] = G.dir(w), s = Math.max(0, a - tr), e = Math.max(0, b - tr); return `M${r2(w.x1 - ux * s)} ${r2(w.y1 - uy * s)}L${r2(w.x2 + ux * e)} ${r2(w.y2 + uy * e)}`; };
    if (L.shade !== false && !o.mm) g += '<g fill="none" stroke="#22302d" stroke-opacity=".13" transform="translate(5 6)" pointer-events="none"><path d="' + f.walls.filter(w => w.k === 'e' || w.k === 'c').map(w => seg(w, 0)).join('') + '" stroke-width="20"/><path d="' + f.walls.filter(w => w.k === 'i').map(w => seg(w, 0)).join('') + '" stroke-width="12"/></g>';
    const POC = { e: '#3a4844', i: '#7f8e89', c: '#b4532f', g: '#cfe6ee' }, sol = f.walls.filter(G.solid);
    g += '<g fill="none">' + sol.map(w => `<path d="${seg(w, 0)}" stroke="${INK}" stroke-width="${w.t}"/>`).join('') + sol.map(w => `<path d="${seg(w, 1.6)}" stroke="${POC[w.k]}" stroke-width="${Math.max(1, w.t - 3.2)}"/>`).join('')
      + f.walls.filter(w => w.k === 'r').map(w => `<path d="${seg(w, 0)}" stroke="${INK}" stroke-width="${w.t}"/><path d="${seg(w, 1)}" stroke="#fff" stroke-width="${w.t - 2}"/><path d="${seg(w, 0)}" stroke="${INK}" stroke-width="${w.t}" stroke-dasharray="3 57"/>`).join('')
      + f.walls.filter(w => w.k === 'l').map(w => `<path d="M${w.x1} ${w.y1}L${w.x2} ${w.y2}" stroke="#7d8f89" stroke-width="1.2" stroke-dasharray="9 7"/>`).join('') + '</g>';
    if (o.edit) g += '<g fill="none" stroke="transparent">' + f.walls.map(w => `<path class="wl" data-id="${w.id}" d="M${w.x1} ${w.y1}L${w.x2} ${w.y2}" stroke-width="${Math.max(w.t, 16)}"/>`).join('') + '</g>';
    g += `<g class="op" stroke="${INK}" stroke-width="${Plan.lw.op}" stroke-linejoin="round">` + f.opens.map(p => `<g class="opn" data-id="${p.id}">${Plan.opening(f, p, L.tags !== false)}</g>`).join('') + '</g>';
    if (L.names !== false) g += `<g text-anchor="middle" fill="${INK}" paint-order="stroke" stroke="#fff" stroke-width="${r2(fs * .3)}" stroke-opacity=".92" stroke-linejoin="round">` + R.map((r, i) => { const bb = G.bbox(r.net), ww = (bb.x1 - bb.x0) * .92, q = Math.min(fs * 1.08, ww / Math.max(3.4, Plan.tw(r.name, 1)), Math.max(fs * .62, (bb.y1 - bb.y0) / 4.2)), two = q * .82 * lod > 6.5 || !o.s, three = q * .7 * lod > 7.5 || !o.s; return `<g class="lb" ${r.label ? `data-id="${r.label.id}"` : `data-face="${i}"`} transform="translate(${r2(r.c[0])} ${r2(r.c[1])})"><text font-size="${r2(q)}" font-weight="700">${esc(r.name)}</text>${L.area !== false && two ? `<text y="${r2(q * 1.12)}" font-size="${r2(q * .82)}" font-weight="500">${(r.area / PING).toFixed(2)} 坪</text>${three ? `<text y="${r2(q * 2.05)}" font-size="${r2(q * .7)}" fill="#475852">${r.area.toFixed(2)} m²</text>` : ''}` : ''}</g>`; }).join('') + '</g>';
    if (L.dims !== false) g += `<g class="di" stroke="${INK}" font-family="Barlow,Noto Sans TC,sans-serif">${Plan.autoDims(f, fs)}</g>`;
    g += `<g class="di" stroke="#b3402a" font-family="Barlow,Noto Sans TC,sans-serif">` + f.dims.map(d => `<g class="dm" data-id="${d.id}">${Plan.dim(d.x1, d.y1, d.x2, d.y2, d.off, fs)}${o.edit ? `<path d="M${d.x1} ${d.y1}L${d.x2} ${d.y2}" stroke="transparent" stroke-width="10" transform="translate(${(-(d.y2 - d.y1) * d.off / (Math.hypot(d.x2 - d.x1, d.y2 - d.y1) || 1))} ${((d.x2 - d.x1) * d.off / (Math.hypot(d.x2 - d.x1, d.y2 - d.y1) || 1))})"/>` : ''}</g>`).join('') + '</g>';
    g += f.texts.map(t => `<text class="tx" data-id="${t.id}" x="${t.x}" y="${t.y}" font-size="${t.size}" font-weight="500" paint-order="stroke" stroke="#fff" stroke-width="${r2(t.size * .24)}" stroke-linejoin="round" fill="#b3402a" text-anchor="middle">${esc(t.text)}</text>`).join('');
    return g;
  },
  file(doc, fi, layers) { const b = Plan.extent(doc.floors[fi], layers.dims !== false), w = b.x1 - b.x0, h = b.y1 - b.y0; return { w, h, s: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x0} ${b.y0} ${w} ${h}" width="${w}" height="${h}" text-rendering="geometricPrecision" font-family="Noto Sans TC,Microsoft JhengHei,sans-serif"><rect x="${b.x0}" y="${b.y0}" width="${w}" height="${h}" fill="#fff"/>${Plan.svg(doc, fi, { layers })}</svg>` }; },
  /* 橫式圖框，單位 mm。cw、ch 為圖面可用範圍；右側欄位以 A3 座標繪製，A4 縮為 c 倍並把下半部上移 up */
  PAPER: { A3: { W: 420, H: 297, m: 10, cw: 318, ch: 268, x: 15, y: 12, c: 1, up: 0 }, A4: { W: 297, H: 210, m: 8, cw: 215, ch: 186, x: 12.2, y: 12, c: .8, up: 34.5, at: 'translate(-39 0) scale(.8)' } },
  sheet(doc, fi, scale, layers, paper = 'A3') {
    const f = doc.floors[fi], b = Plan.extent(f, layers.dims !== false, .22 * scale), k = 10 / scale, { W, H, m, cw, ch, x: px, y: py, c, up, at } = Plan.PAPER[paper], w = (b.x1 - b.x0) * k, h = (b.y1 - b.y0) * k;
    const R = G.faces(f), inn = R.filter(r => r.use !== 'out'), sum = a => a.reduce((s, r) => s + r.area, 0), d = new Date(), date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    const T = (x, y, s, t, a = '') => `<text x="${x}" y="${y}" font-size="${s}" ${a}>${esc(t)}</text>`, x0 = 342;
    const rows = [...R].map(r => [r.name, r.area.toFixed(2), (r.area / PING).toFixed(2)]).slice(0, 18);
    const q = k / c, bar = scale <= 50 ? 100 : scale <= 100 || 500 * q > 44 ? 200 : 500, rh = up && rows.length ? Math.min(6.4, 88 / rows.length) : 6.4, Y = v => v - up;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" text-rendering="geometricPrecision" font-family="Noto Sans TC,Microsoft JhengHei,sans-serif" fill="${INK}"><rect width="${W}" height="${H}" fill="#fff"/>
<rect x="${m}" y="${m}" width="${W - 2 * m}" height="${H - 2 * m}" fill="none" stroke="${INK}" stroke-width=".7"/>
<svg x="${px + (cw - w) / 2}" y="${py + (ch - h) / 2}" width="${w}" height="${h}" viewBox="${b.x0} ${b.y0} ${b.x1 - b.x0} ${b.y1 - b.y0}">${Plan.svg(doc, fi, { layers, mm: scale, min: .22 * scale })}</svg>${at ? `<g transform="${at}">` : ''}<path d="M338 10V${Y(287)}M338 34H410M338 ${50 + rows.length * rh + 14}H410M338 ${Y(222)}H410M338 ${Y(240)}H410M338 ${Y(258)}H410M374 ${Y(240)}V${Y(287)}M338 ${Y(272)}H410" stroke="${INK}" stroke-width=".3" fill="none"/>
${T(x0, 20, 5.4, doc.name, 'font-weight="700"')}${T(x0, 28, 3.4, f.name + ' 平面配置圖')}
${T(x0, 42, 3.2, '空間面積表', 'font-weight="700"')}${T(388, 42, 2.6, 'm²', 'text-anchor="end"')}${T(406, 42, 2.6, '坪', 'text-anchor="end"')}
${rows.map((r, i) => T(x0, 50 + i * rh, 3, r[0]) + T(388, 50 + i * rh, 3, r[1], 'text-anchor="end"') + T(406, 50 + i * rh, 3, r[2], 'text-anchor="end"')).join('')}
${T(x0, 50 + rows.length * rh + 7, 3, '室內合計', 'font-weight="700"')}${T(388, 50 + rows.length * rh + 7, 3, sum(inn).toFixed(2), 'text-anchor="end" font-weight="700"')}${T(406, 50 + rows.length * rh + 7, 3, (sum(inn) / PING).toFixed(2), 'text-anchor="end" font-weight="700"')}
<g transform="translate(396 ${Y(205)})" stroke="${INK}" stroke-width=".4"><circle r="8" fill="none"/><path d="M0 -10L3.4 5L0 2.4Z" fill="${INK}"/><path d="M0 -10L-3.4 5L0 2.4Z" fill="#fff"/></g>${T(396, Y(193), 3.4, 'N', 'text-anchor="middle"')}
<g transform="translate(${x0} ${Y(206)})"><rect width="${bar * q / 2}" height="1.6"/><rect x="${bar * q / 2}" width="${bar * q / 2}" height="1.6" fill="#fff" stroke="${INK}" stroke-width=".25"/>${T(0, -1.6, 2.4, '0')}${T(bar * q, -1.6, 2.4, bar / 100 + ' m', 'text-anchor="middle"')}</g>
${T(x0, Y(228), 2.4, '圖名')}${T(x0, Y(236), 4, f.name + ' 平面配置圖')}${T(x0, Y(245), 2.4, '比例')}${T(x0, Y(254), 4.4, '1 : ' + scale)}${T(378, Y(245), 2.4, '單位')}${T(378, Y(254), doc.fmt && doc.fmt !== 'cm' ? 3 : 4, doc.fmt && doc.fmt !== 'cm' ? 'cm＋' + RULERS[doc.fmt].name.slice(0, 3) : 'cm')}${T(x0, Y(263), 2.4, '日期')}${T(x0, Y(269.5), 3.6, date)}${T(378, Y(263), 2.4, '圖號')}${T(378, Y(269.5), 3.6, 'A-10' + (fi + 1))}${T(x0, Y(277), 2.4, '設計')}${T(378, Y(277), 2.4, '審核')}${at ? '</g>' : ''}</svg>`;
  },
  fit(doc, fi, layers, paper = 'A3') { const { cw, ch } = Plan.PAPER[paper]; return [30, 50, 75, 100, 125, 150, 200, 250, 300, 500].find(s => { const b = Plan.extent(doc.floors[fi], layers.dims !== false, .22 * s); return (b.x1 - b.x0) * 10 / s < cw && (b.y1 - b.y0) * 10 / s < ch; }) || 500; },
  dxf(doc, fi) {
    const f = doc.floors[fi], o = ['0', 'SECTION', '2', 'ENTITIES'], n = v => (+v).toFixed(2);
    const line = (l, a, b) => o.push('0', 'LINE', '8', l, '10', n(a[0]), '20', n(-a[1]), '30', '0', '11', n(b[0]), '21', n(-b[1]), '31', '0'), poly = (l, p) => p.forEach((a, i) => line(l, a, p[(i + 1) % p.length]));
    const text = (l, x, y, h, t) => o.push('0', 'TEXT', '8', l, '10', n(x), '20', n(-y), '30', '0', '40', n(h), '1', [...t].map(c => c.codePointAt(0) > 126 ? '\\U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') : c).join(''));
    for (const w of f.walls) {
      const L = G.len(w), ang = Math.atan2(w.y2 - w.y1, w.x2 - w.x1) * 180 / Math.PI, [e0, e1] = G.ext(f, w), cuts = f.opens.filter(p => p.wall === w.id).sort((a, b) => a.p - b.p); let t = -e0;
      if (w.k === 'l') { line('A-ZONE', [w.x1, w.y1], [w.x2, w.y2]); continue; }
      for (const [a, b] of [...cuts.map(p => [p.p - p.w / 2, p.p + p.w / 2]), [L + e1, 0]]) { if (a - t > .5) { const [x, y] = G.at(w, (a + t) / 2); poly(w.k === 'r' ? 'A-RAIL' : 'A-WALL', G.corners({ x, y, w: a - t, d: w.t, rot: ang })); } t = b; }
    }
    for (const p of f.opens) {
      const q = G.op(f, p); if (!q) continue; const h = q.w.t / 2, P = (t, s) => [q.ax + q.ux * t + q.nx * s, q.ay + q.uy * t + q.ny * s], T = OPENS[p.type], l = T.glass ? 'A-GLAZ' : 'A-DOOR';
      const arc = (hg, en, r) => { line(l, P(hg, h), P(hg, h + r)); const c = P(hg, h), a1 = Math.atan2(-q.ny, q.nx) * 180 / Math.PI, s = en > hg ? 1 : -1, a2 = Math.atan2(-q.uy * s, q.ux * s) * 180 / Math.PI, ccw = ((a2 - a1 + 360) % 360) < 180; o.push('0', 'ARC', '8', l, '10', n(c[0]), '20', n(-c[1]), '30', '0', '40', n(r), '50', n(ccw ? a1 : a2), '51', n(ccw ? a2 : a1)); };
      if (p.type === 'door') p.hinge ? arc(p.w, 0, p.w) : arc(0, p.w, p.w); else if (p.type === 'door2') { arc(0, p.w / 2, p.w / 2); arc(p.w, p.w / 2, p.w / 2); } else if (T.glass) { poly(l, [P(0, -h), P(p.w, -h), P(p.w, h), P(0, h)]); line(l, P(0, 0), P(p.w, 0)); } else line(l, P(0, 0), P(p.w, 0));
    }
    for (const i of f.items) { const c = G.corners(i); poly('I-FURN', c); line('I-FURN', c[0], c[2]); text('I-FURN-TEXT', c[3][0], c[3][1], 8, CATALOG[i.type].name); }
    for (const r of G.faces(f)) text('A-AREA', r.c[0], r.c[1], 18, `${r.name} ${r.area.toFixed(2)}m2`);
    for (const d of f.dims) { line('A-DIMS', [d.x1, d.y1], [d.x2, d.y2]); text('A-DIMS', (d.x1 + d.x2) / 2, (d.y1 + d.y2) / 2, 14, (v => v + (doc.fmt && doc.fmt !== 'cm' ? (r => ` ${r.ch}${r.sub}`)(Feng.read(v, doc.fmt)) : ''))(Math.round(Math.hypot(d.x2 - d.x1, d.y2 - d.y1)))); }
    return o.concat('0', 'ENDSEC', '0', 'EOF').join('\r\n');
  }
};
