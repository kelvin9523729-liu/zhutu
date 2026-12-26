/* 家具與設備庫：每個家族同時有 2D 圖例 (F2) 與 3D 組件 (F3)。
   本地座標：原點在中心，-d/2 為靠牆的背面。 */
const CATS = ['客廳', '臥室', '餐廚', '衛浴', '辦公', '樓梯結構', '戶外'];
const CATALOG = {};
/* id, 名稱, 分類, 寬, 深, 高, 家族, 其他 */
[
  ['sofa3', '三人沙發', 0, 220, 90, 80, 'sofa', { n: 3, wall: 1 }], ['sofa2', '雙人沙發', 0, 160, 88, 80, 'sofa', { n: 2, wall: 1 }],
  ['sofaL', 'L 型沙發', 0, 270, 170, 80, 'sofaL', { wall: 1 }], ['arm', '單人扶手椅', 0, 85, 85, 80, 'sofa', { n: 1 }],
  ['coffee', '茶几', 0, 110, 55, 40, 'table', { coffee: 1 }], ['coffeeR', '圓形茶几', 0, 80, 80, 42, 'rtable', { coffee: 1 }],
  ['tv', '電視櫃＋電視', 0, 180, 40, 45, 'tv', { wall: 1 }], ['shelf', '開放書櫃', 0, 90, 35, 200, 'shelf', { wall: 1 }],
  ['shoe', '鞋櫃', 0, 100, 38, 110, 'cab', { wall: 1 }], ['rug', '地毯', 0, 240, 170, 1, 'rug', { free: 1, low: 1 }],
  ['piano', '直立鋼琴', 0, 150, 60, 120, 'piano', { wall: 1 }], ['fire', '壁爐', 0, 120, 50, 110, 'fire', { wall: 1 }],
  ['plant', '室內植栽', 0, 45, 45, 120, 'plant', {}], ['ac', '壁掛冷氣', 0, 90, 22, 30, 'ac', { wall: 1, elev: 225 }],
  ['bedk', '雙人加大床 6 尺', 1, 182, 188, 55, 'bed', { n: 2, wall: 1 }], ['bed2', '標準雙人床 5 尺', 1, 152, 188, 55, 'bed', { n: 2, wall: 1 }],
  ['bed1', '單人床 3.5 尺', 1, 106, 188, 55, 'bed', { n: 1, wall: 1 }], ['ns', '床頭櫃', 1, 45, 40, 50, 'cab', { wall: 1 }],
  ['ward', '衣櫃', 1, 180, 60, 220, 'ward', { wall: 1 }], ['dress', '化妝台', 1, 100, 45, 75, 'dress', { wall: 1 }],
  ['crib', '嬰兒床', 1, 70, 130, 90, 'crib', { wall: 1 }],
  ['dine4', '四人餐桌組', 2, 120, 160, 75, 'dine', { n: 2 }], ['dine6', '六人餐桌組', 2, 180, 170, 75, 'dine', { n: 3 }],
  ['dineR', '圓形餐桌組', 2, 180, 180, 75, 'dineR', { n: 4 }], ['dine2', '雙人小餐桌', 2, 150, 75, 75, 'dineR', { n: 2 }],
  ['chair', '餐椅', 2, 45, 50, 85, 'chair', {}], ['sink', '水槽流理台', 2, 80, 60, 85, 'sink', { wall: 1 }],
  ['stove', '爐具＋油煙機', 2, 75, 60, 85, 'stove', { wall: 1 }], ['counter', '流理檯面', 2, 60, 60, 85, 'counter', { wall: 1 }],
  ['fridge', '冰箱', 2, 70, 68, 180, 'fridge', { wall: 1 }], ['island', '中島', 2, 160, 80, 90, 'island', {}],
  ['upper', '廚房吊櫃', 2, 120, 35, 70, 'cab', { wall: 1, elev: 150 }],
  ['wc', '馬桶', 3, 40, 70, 75, 'wc', { wall: 1 }], ['basin', '洗手台', 3, 80, 50, 85, 'basin', { wall: 1 }],
  ['shower', '淋浴間', 3, 90, 90, 200, 'shower', { wall: 1 }], ['tub', '浴缸', 3, 160, 75, 58, 'tub', { wall: 1 }],
  ['washer', '洗衣機', 3, 60, 60, 90, 'washer', { wall: 1 }], ['dryer', '乾衣機', 3, 60, 60, 90, 'washer', { wall: 1 }],
  ['desk', '書桌', 4, 120, 60, 75, 'desk', { wall: 1 }], ['oc', '辦公椅', 4, 58, 58, 95, 'ochair', {}],
  ['work4', '四人工作站', 4, 280, 260, 110, 'work4', {}], ['meet', '八人會議桌組', 4, 300, 200, 75, 'dine', { n: 4 }],
  ['recep', '接待櫃台', 4, 200, 80, 110, 'recep', {}], ['file', '文件櫃', 4, 90, 45, 110, 'cab', { wall: 1 }],
  ['print', '影印機', 4, 65, 65, 115, 'print', { wall: 1 }],
  ['stairU', 'U 型樓梯', 5, 200, 280, 300, 'stairU', {}], ['stair', '直梯', 5, 90, 370, 300, 'stair', {}],
  ['col', 'RC 結構柱', 5, 50, 50, 300, 'col', { free: 1 }], ['cols', '鋼柱', 5, 10, 10, 260, 'col', { free: 1 }],
  ['tree', '景觀樹', 6, 220, 220, 420, 'tree', { free: 1 }], ['bush', '灌木', 6, 80, 80, 70, 'bush', { free: 1 }],
  ['planter', '長形花槽', 6, 120, 40, 60, 'planter', {}], ['lounge', '躺椅', 6, 65, 185, 70, 'lounge', {}],
  ['patio', '戶外桌椅＋陽傘', 6, 200, 200, 240, 'patio', {}], ['car', '轎車', 6, 180, 450, 145, 'car', {}],
  ['pool', '水池', 6, 300, 500, 10, 'pool', {}]
].forEach(([id, name, cat, w, d, h, fam, x]) => CATALOG[id] = { id, name, cat: CATS[cat], w, d, h, fam, elev: 0, ...x });

/* ---------- 2D 圖例 ---------- */
const r2 = n => Math.round(n * 10) / 10;
const S = {
  r: (x, y, w, h, r = 0, a = '') => `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(Math.max(0, w))}" height="${r2(Math.max(0, h))}" rx="${r}" ${a}/>`,
  c: (x, y, r, a = '') => `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(Math.max(0, r))}" ${a}/>`,
  e: (x, y, a, b, k = '') => `<ellipse cx="${r2(x)}" cy="${r2(y)}" rx="${r2(a)}" ry="${r2(b)}" ${k}/>`,
  l: (...p) => `<path d="M${p.map(r2).join(' ')}" fill="none"/>`,
  p: (d, a = 'fill="none"') => `<path d="${d}" ${a}/>`
};
const chair2 = (x, y, a) => `<g transform="translate(${r2(x)} ${r2(y)}) rotate(${a})">${S.r(-21, -20, 42, 40, 7)}${S.r(-21, -24, 42, 8, 4)}</g>`;
const each = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const WD = 'fill="#ecd9bd"', GR = 'fill="#cfe0c4"', WT = 'fill="#dcebf1"', NO = 'fill="none"';
const F2 = {
  sofa: (w, d, c) => S.r(-w / 2, -d / 2, w, d, 9) + S.r(-w / 2, -d / 2, w, d * .24, 7) + S.r(-w / 2, -d / 2, 15, d, 7) + S.r(w / 2 - 15, -d / 2, 15, d, 7)
    + each(c.n, i => S.r(-w / 2 + 15 + i * (w - 30) / c.n, -d / 2 + d * .24, (w - 30) / c.n, d * .73, 5)),
  sofaL: (w, d) => { const s = Math.min(90, d * .55), q = (w - 90 - 14) / 2; return S.p(`M${-w / 2} ${-d / 2}H${w / 2}V${d / 2}H${w / 2 - 90}V${-d / 2 + s}H${-w / 2}Z`, 'stroke-linejoin="round"') + S.r(-w / 2, -d / 2, w, 22, 6) + S.r(-w / 2, -d / 2, 14, s, 6) + each(2, i => S.r(-w / 2 + 14 + i * q, -d / 2 + 22, q, s - 24, 5)) + S.r(w / 2 - 88, -d / 2 + 22, 86, d - 24, 5); },
  table: (w, d) => S.r(-w / 2, -d / 2, w, d, 5, WD) + S.r(-w / 2 + 6, -d / 2 + 6, w - 12, d - 12, 3, NO),
  rtable: (w, d) => S.e(0, 0, w / 2, d / 2, WD) + S.e(0, 0, w / 2 - 6, d / 2 - 6, NO),
  tv: (w, d) => S.r(-w / 2, -d / 2, w, d, 2, WD) + S.l(-w / 6, -d / 2, -w / 6, d / 2) + S.l(w / 6, -d / 2, w / 6, d / 2) + S.r(-w * .36, -d / 2 + 6, w * .72, 6, 2, 'fill="#3a4644"'),
  shelf: (w, d) => S.r(-w / 2, -d / 2, w, d, 0, WD) + each(Math.max(1, Math.round(w / 45) - 1), i => { const x = -w / 2 + (i + 1) * w / Math.max(2, Math.round(w / 45)); return S.l(x, -d / 2, x, d / 2); }) + S.l(-w / 2, -d / 2 + 5, w / 2, -d / 2 + 5),
  cab: (w, d) => S.r(-w / 2, -d / 2, w, d, 1, WD) + S.l(-w / 2, d / 2 - 4, w / 2, d / 2 - 4) + S.l(0, d / 2 - 4, 0, d / 2),
  ward: (w, d) => S.r(-w / 2, -d / 2, w, d, 0, WD) + S.l(-w / 2 + 4, 0, w / 2 - 4, 0) + each(Math.floor(w / 13), i => { const x = -w / 2 + 9 + i * 13; return S.l(x - (i % 3) * 1.5, -d * .34, x + (i % 2) * 2, d * .34); }),
  rug: (w, d) => S.r(-w / 2, -d / 2, w, d, 2, 'fill="#eee3d6"') + S.r(-w / 2 + 9, -d / 2 + 9, w - 18, d - 18, 0, 'fill="none" stroke-dasharray="6 5"'),
  piano: (w, d) => S.r(-w / 2, -d / 2, w, d * .6, 1, 'fill="#59625f"') + S.r(-w / 2, d * .1, w, d * .3, 1, 'fill="#fff"') + each(20, i => S.l(-w / 2 + i * w / 20, d * .1, -w / 2 + i * w / 20, d * .4)),
  fire: (w, d) => S.r(-w / 2, -d / 2, w, d, 0, 'fill="#ddd6cd"') + S.p(`M${-w * .3} ${d / 2}L${-w * .2} ${-d * .25}H${w * .2}L${w * .3} ${d / 2}`, 'fill="#f3b48f"'),
  plant: (w, d) => S.c(0, 0, w * .28, WD) + each(8, i => `<g transform="rotate(${i * 45})">${S.e(0, -w * .27, w * .1, w * .23, GR)}</g>`),
  ac: (w, d) => S.r(-w / 2, -d / 2, w, d, 3, 'fill="#fff" stroke-dasharray="5 4"') + `<text y="5" font-size="13" text-anchor="middle" stroke="none" fill="#3a4644">AC</text>`,
  bed: (w, d, c) => S.r(-w / 2, -d / 2, w, d, 4) + S.r(-w / 2, -d / 2, w, 7, 1, WD) + each(c.n, i => S.r(-w / 2 + 8 + i * (w - 8) / c.n, -d / 2 + 14, (w - 8) / c.n - 8, 38, 9, 'fill="#fff"')) + S.p(`M${-w / 2} ${-d / 2 + 66}H${w / 2}M${-w / 2} ${-d / 2 + 84}H${w / 2 - 34}L${w / 2} ${-d / 2 + 116}`),
  dress: (w, d) => S.r(-w / 2, -d / 2, w, d, 1, WD) + S.r(-w * .3, -d / 2, w * .6, 4, 1, WT) + S.e(0, d * .42, 17, 14),
  crib: (w, d) => S.r(-w / 2, -d / 2, w, d, 3) + S.r(-w / 2 + 5, -d / 2 + 5, w - 10, d - 10, 3, NO) + S.r(-w / 2 + 14, -d / 2 + 11, w - 28, 24, 6, 'fill="#fff"'),
  dine: (w, d, c) => { const t = d - 80; return each(c.n, i => { const x = -w / 2 + (i + .5) * w / c.n; return chair2(x, -d / 2 + 24, 0) + chair2(x, d / 2 - 24, 180); }) + S.r(-w / 2, -t / 2, w, t, 4, WD); },
  dineR: (w, d, c) => { const r = Math.min(w / 2 - 38, c.n > 2 ? d / 2 - 38 : d / 2); return each(c.n, i => { const a = i * 360 / c.n + (c.n === 2 ? -90 : 0); return `<g transform="rotate(${a})">${chair2(0, -w / 2 + 24, 0)}</g>`; }) + S.c(0, 0, r, WD); },
  chair: (w, d) => S.r(-w / 2, -d / 2, w, d, 7) + S.r(-w / 2, -d / 2, w, 9, 4),
  ochair: (w, d) => S.c(0, 0, w * .48, NO) + S.r(-w * .34, -d * .28, w * .68, d * .62, 8) + S.r(-w * .34, -d * .42, w * .68, 9, 4),
  counter: (w, d) => S.r(-w / 2, -d / 2, w, d, 0, 'fill="#f1efe9"') + S.l(-w / 2, -d / 2 + 4, w / 2, -d / 2 + 4),
  sink: (w, d) => F2.counter(w, d) + S.r(-w * .38, -d * .24, w * .46, d * .54, 5, WT) + S.c(-w * .15, 0, 3) + S.l(-w * .15, -d * .38, -w * .15, -d * .12) + S.l(w * .16, -d * .2, w * .4, -d * .2) + S.l(w * .16, 0, w * .4, 0) + S.l(w * .16, d * .2, w * .4, d * .2),
  stove: (w, d) => F2.counter(w, d) + S.r(-w * .44, -d * .3, w * .88, d * .62, 4, 'fill="#dfe3e1"') + [-1, 1].map(s => S.c(s * w * .22, 0, d * .18, NO) + S.c(s * w * .22, 0, d * .08, NO)).join(''),
  fridge: (w, d) => S.r(-w / 2, -d / 2, w, d, 2, 'fill="#e6ebea"') + S.l(-w / 2, d / 2 - 7, w / 2, d / 2 - 7) + S.l(-w / 2, -d / 2, w / 2, d / 2 - 7) + S.l(w / 2, -d / 2, -w / 2, d / 2 - 7),
  island: (w, d) => S.r(-w / 2, -d / 2, w, d, 3, 'fill="#f1efe9"') + S.r(-w / 2 + 6, -d / 2 + 6, w - 12, d - 12, 2, NO),
  wc: (w, d) => S.r(-w / 2, -d / 2, w, d * .28, 3, 'fill="#fff"') + S.e(0, d * .13, w * .46, d * .36, 'fill="#fff"') + S.e(0, d * .15, w * .32, d * .26, WT),
  basin: (w, d) => S.r(-w / 2, -d / 2, w, d, 3, 'fill="#fff"') + S.e(0, d * .04, Math.min(w * .36, 27), d * .32, WT) + S.c(0, 0, 2) + S.l(0, -d * .42, 0, -d * .18),
  shower: (w, d) => S.r(-w / 2, -d / 2, w, d, 2, WT) + S.l(-w / 2, -d / 2, w / 2, d / 2) + S.l(w / 2, -d / 2, -w / 2, d / 2) + S.c(0, 0, 6, 'fill="#fff"'),
  tub: (w, d) => S.r(-w / 2, -d / 2, w, d, 5, 'fill="#fff"') + S.r(-w / 2 + 7, -d / 2 + 7, w - 14, d - 14, 22, WT) + S.c(-w / 2 + 24, 0, 3),
  washer: (w, d) => S.r(-w / 2, -d / 2, w, d, 4, 'fill="#fff"') + S.c(0, 3, w * .33, WT) + S.l(-w / 2, -d / 2 + 9, w / 2, -d / 2 + 9),
  desk: (w, d) => S.r(-w / 2, -d / 2, w, d, 2, WD) + S.r(-26, -d / 2 + 8, 52, 6, 2, 'fill="#3a4644"') + S.r(-20, 2, 40, 13, 2, 'fill="#fff"'),
  work4: (w, d) => [-1, 1].map(s => [-1, 1].map(q => `<g transform="translate(${s * w / 4} ${q * d * .13}) rotate(${q < 0 ? 180 : 0})">${S.r(-w / 4, -d * .13, w / 2, d * .26, 0, WD)}${S.r(-26, -d * .13 + 9, 52, 6, 2, 'fill="#3a4644"')}${S.r(-19, 4, 38, 12, 2, 'fill="#fff"')}</g>` + `<g transform="translate(${s * w / 4} ${q * d * .38}) rotate(${q < 0 ? 0 : 180})">${F2.ochair(52, 52)}</g>`).join('')).join('') + S.r(-w / 2, -2, w, 4, 0, 'fill="#8fb3a8"'),
  recep: (w, d) => S.r(-w / 2, -d / 2, w, d, 6, WD) + S.r(-w / 2, d / 2 - 28, w, 28, 6, 'fill="#fff"') + S.r(-24, -d / 2 + 14, 48, 6, 2, 'fill="#3a4644"'),
  print: (w, d) => S.r(-w / 2, -d / 2, w, d, 3, 'fill="#e6ebea"') + S.r(-w * .35, -d * .32, w * .7, d * .45, 2, 'fill="#fff"') + S.l(-w * .3, d * .3, w * .3, d * .3),
  stair: (w, d) => { const n = 16; return S.r(-w / 2, -d / 2, w, d, 0, 'fill="#fff"') + each(n - 1, i => S.l(-w / 2, d / 2 - (i + 1) * d / n, w / 2, d / 2 - (i + 1) * d / n)) + S.p(`M0 ${d / 2 - 12}V${-d / 2 + 14}M-8 ${-d / 2 + 28}L0 ${-d / 2 + 14}L8 ${-d / 2 + 28}`) + `<text x="13" y="${d / 2 - 14}" font-size="16" stroke="none" fill="#3a4644">上</text>`; },
  stairU: (w, d) => { const L = w / 2, n = 8, t = (d - L) / n; return S.r(-w / 2, -d / 2, w, d, 0, 'fill="#fff"') + S.r(-3, -d / 2 + L, 6, d - L, 0, 'fill="#cfd6d3"') + S.l(-w / 2, -d / 2 + L, w / 2, -d / 2 + L) + each(n - 1, i => S.l(-w / 2, d / 2 - (i + 1) * t, -3, d / 2 - (i + 1) * t) + S.l(3, d / 2 - (i + 1) * t, w / 2, d / 2 - (i + 1) * t)) + S.p(`M${w / 4} ${d / 2 - 12}V${-d / 2 + L / 2}H${-w / 4}V${d / 2 - 14}M${-w / 4 - 8} ${d / 2 - 28}L${-w / 4} ${d / 2 - 14}L${-w / 4 + 8} ${d / 2 - 28}`) + `<text x="${w / 4 + 9}" y="${d / 2 - 10}" font-size="16" stroke="none" fill="#3a4644">上</text>`; },
  col: (w, d) => S.r(-w / 2, -d / 2, w, d, 0, 'fill="#22302d"'),
  tree: (w) => S.c(0, 0, w / 2, 'fill="#cfe0c4" fill-opacity=".7"') + each(9, i => `<g transform="rotate(${i * 40})">${S.p(`M0 0Q${w * .08} ${-w * .22} 0 ${-w * .45}M0 ${-w * .2}L${w * .12} ${-w * .34}M0 ${-w * .24}L${-w * .1} ${-w * .37}`)}</g>`) + S.c(0, 0, 7, WD),
  bush: (w) => each(5, i => `<g transform="rotate(${i * 72})">${S.c(0, -w * .24, w * .25, GR)}</g>`) + S.c(0, 0, w * .2, GR),
  planter: (w, d) => S.r(-w / 2, -d / 2, w, d, 2, WD) + each(Math.max(1, Math.round(w / 30)), i => S.c(-w / 2 + (i + .5) * w / Math.max(1, Math.round(w / 30)), 0, d * .36, GR)),
  lounge: (w, d) => S.r(-w / 2, -d / 2, w, d, 8) + S.l(-w / 2, -d * .14, w / 2, -d * .14) + S.r(-w * .32, -d / 2 + 9, w * .64, 24, 7, 'fill="#fff"'),
  patio: (w) => [0, 90, 180, 270].map(a => `<g transform="rotate(${a})">${chair2(0, -w / 2 + 25, 0)}</g>`).join('') + S.c(0, 0, w * .26, WD) + S.c(0, 0, w * .47, 'fill="none" stroke-dasharray="7 5"'),
  car: (w, d) => S.r(-w / 2, -d / 2, w, d, 34, 'fill="#e9eeec"') + S.r(-w * .4, -d * .2, w * .8, d * .46, 18, NO) + S.p(`M${-w * .42} ${-d * .24}Q0 ${-d * .3} ${w * .42} ${-d * .24}L${w * .34} ${-d * .13}Q0 ${-d * .17} ${-w * .34} ${-d * .13}Z`, WT) + S.p(`M${-w * .4} ${d * .32}Q0 ${d * .36} ${w * .4} ${d * .32}L${w * .33} ${d * .22}Q0 ${d * .24} ${-w * .33} ${d * .22}Z`, WT),
  pool: (w, d) => S.r(-w / 2, -d / 2, w, d, 12, 'fill="#fff"') + S.r(-w / 2 + 14, -d / 2 + 14, w - 28, d - 28, 8, 'fill="#bfe0ea"') + each(4, i => S.p(`M${-w * .25} ${-d * .3 + i * d * .2}q${w * .06} -9 ${w * .12} 0t${w * .12} 0t${w * .12} 0`))
};
const sym = o => F2[CATALOG[o.type].fam](o.w, o.d, CATALOG[o.type]);

/* ---------- 3D 組件 ----------
   b(材質, x中心, y底, z中心, 寬, 高, 深)；c(材質, x, y底, z, 半徑, 高, 頂半徑)；s(材質, x, y中心, z, 半徑, y比例) */
const b = (m, x, y, z, w, h, d) => ['b', m, x, y, z, w, h, d], c3 = (m, x, y, z, r, h, r1) => ['c', m, x, y, z, r, h, r1 ?? r], s3 = (m, x, y, z, r, k = 1) => ['s', m, x, y, z, r, k];
const legs = (m, w, d, h, t = 5) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => b(m, x * (w / 2 - t), 0, z * (d / 2 - t), t, h, t));
const chair3 = (x, z, a, m = 'wood') => { // a: 0 椅背朝 -z，90 朝 +x
  const k = { 0: [0, -1], 90: [1, 0], 180: [0, 1], 270: [-1, 0] }[a], v = a % 180 !== 0;
  return [b('fab', x, 42, z, 42, 6, 42), b(m, x + k[0] * 20, 46, z + k[1] * 20, v ? 4 : 42, 40, v ? 42 : 4), ...legs(m, 40, 40, 42, 4).map(p => (p[2] += x, p[4] += z, p))];
};
const F3 = {
  sofa: (w, d, h, c) => [b('main', 0, 10, 0, w, 30, d), b('main', 0, 10, -d / 2 + 11, w, h - 10, 22), b('main', -w / 2 + 8, 10, 0, 16, 50, d), b('main', w / 2 - 8, 10, 0, 16, 50, d),
    ...Array.from({ length: c.n }, (_, i) => b('main2', -w / 2 + 16 + (i + .5) * (w - 32) / c.n, 40, 9, (w - 32) / c.n - 2, 9, d - 24)), ...legs('dark', w, d, 10)],
  sofaL: (w, d, h) => { const s = Math.min(90, d * .55); return [b('main', 0, 10, -d / 2 + s / 2, w, 30, s), b('main', w / 2 - 45, 10, 0, 90, 30, d), b('main', 0, 10, -d / 2 + 11, w, h - 10, 22), b('main', -w / 2 + 7, 10, -d / 2 + s / 2, 14, 48, s), b('main2', -46, 40, -d / 2 + 22 + (s - 24) / 2, w - 110, 8, s - 26), b('main2', w / 2 - 45, 40, 10, 84, 8, d - 26), b('acc', -w / 2 + 40, 48, -d / 2 + 32, 42, 38, 14)]; },
  table: (w, d, h) => [b('wood', 0, h - 4, 0, w, 4, d), ...legs('wood', w, d, h - 4)],
  rtable: (w, d, h) => [c3('wood', 0, h - 4, 0, w / 2, 4), c3('dark', 0, 3, 0, 4, h - 7), c3('dark', 0, 0, 0, w * .28, 3)],
  tv: (w, d, h) => [b('wood', 0, 8, 0, w, h - 8, d), b('dark', 0, 0, 0, w - 12, 8, d - 8), b('dark', 0, h + 12, -d / 2 + 8, w * .72, w * .41, 5), b('dark', 0, h, -d / 2 + 10, 30, 14, 10)],
  shelf: (w, d, h) => [b('wood', -w / 2 + 1.5, 0, 0, 3, h, d), b('wood', w / 2 - 1.5, 0, 0, 3, h, d), b('wood', 0, 0, -d / 2 + 1, w, h, 2), ...Array.from({ length: 6 }, (_, i) => b('wood', 0, i * (h - 3) / 5, 0, w, 3, d)), ...Array.from({ length: 5 }, (_, i) => b(['acc', 'main', 'green', 'dark', 'white'][i], (i % 2 ? 1 : -1) * w * .14, 3 + i * (h - 3) / 5, 0, w * .5, 22, d * .6))],
  cab: (w, d, h) => [b('wood', 0, 5, 0, w, h - 5, d), b('dark', 0, 0, -2, w - 6, 5, d - 6), b('dark', 0, 6, d / 2, .8, h - 8, .6)],
  ward: (w, d, h) => { const n = Math.max(2, Math.round(w / 50)); return [b('main', 0, 0, 0, w, h, d), ...Array.from({ length: n }, (_, i) => b('woodl', -w / 2 + (i + .5) * w / n, 6, d / 2, w / n - 1.5, h - 9, 2)), ...Array.from({ length: n }, (_, i) => b('dark', -w / 2 + (i + (i % 2 ? .1 : .9)) * w / n, h * .42, d / 2 + 2, 1.5, 28, 2))]; },
  rug: (w, d) => [b('rug', 0, 0, 0, w, 1.2, d), b('acc', 0, 0, 0, w - 24, 1.5, d - 24), b('rug', 0, 0, 0, w - 30, 1.8, d - 30)],
  piano: (w, d, h) => [b('dark', 0, 0, -d * .2, w, h, d * .6), b('dark', 0, 62, d * .25, w, 9, d * .5), b('white', 0, 71, d * .28, w - 10, 2, 15)],
  fire: (w, d, h) => [b('stone', 0, 0, 0, w, h, d), b('wood', 0, h, 2, w + 12, 7, d + 6), b('dark', 0, 12, d / 2, w * .6, h * .55, 2), b('fire', 0, 14, d / 2 + 1, w * .3, 24, 2)],
  plant: (w, d, h) => [c3('white', 0, 0, 0, w * .22, 32, w * .3), c3('woodd', 0, 30, 0, 2.5, h * .4), s3('green', 0, h * .72, 0, w * .48, 1.2), s3('green', w * .16, h * .55, 5, w * .32)],
  ac: (w, d, h) => [b('white', 0, 0, 0, w, h, d), b('metal', 0, 3, d / 2, w - 8, 3, 1)],
  bed: (w, d, h, c) => [b('wood', 0, 8, 0, w, 20, d), b('wood', 0, 0, -d / 2 + 3, w + 4, h + 45, 6), b('white', 0, 28, 3, w - 6, h - 28, d - 10), b('main', 0, h - 8, d * .16, w, 11, d * .64), b('acc', 0, h + 1, d * .32, w + .5, 3.5, d * .2), ...Array.from({ length: c.n }, (_, i) => b('white', -w / 2 + (i + .5) * w / c.n, h, -d / 2 + 30, w / c.n - 16, 12, 38))],
  dress: (w, d, h) => [b('wood', 0, h - 14, 0, w, 14, d), ...legs('wood', w, d, h - 14), b('glass', 0, h + 6, -d / 2 + 3, w * .55, 65, 3), c3('main', 0, 0, d * .5, 17, 44)],
  crib: (w, d, h) => [b('white', 0, 30, 0, w - 6, 14, d - 6), ...legs('woodl', w, d, h), ...[-1, 1].flatMap(s => Array.from({ length: 11 }, (_, i) => b('woodl', s * (w / 2 - 3), 30, -d / 2 + 10 + i * (d - 20) / 10, 2, h - 32, 2))), b('woodl', -w / 2 + 3, h - 4, 0, 4, 4, d), b('woodl', w / 2 - 3, h - 4, 0, 4, 4, d), b('woodl', 0, 25, -d / 2 + 3, w, h - 25, 3), b('woodl', 0, 25, d / 2 - 3, w, h - 25, 3)],
  dine: (w, d, h, c) => { const t = d - 80; return [b('wood', 0, h - 4, 0, w, 4, t), ...legs('woodd', w, t, h - 4, 6), c3('white', 0, h, 0, 8, 14, 5), s3('green', 0, h + 20, 0, 12), ...Array.from({ length: c.n }, (_, i) => [...chair3(-w / 2 + (i + .5) * w / c.n, -d / 2 + 24, 0), ...chair3(-w / 2 + (i + .5) * w / c.n, d / 2 - 24, 180)]).flat()]; },
  dineR: (w, d, h, c) => { const r = Math.min(w / 2 - 38, c.n > 2 ? d / 2 - 38 : d / 2); return [c3('wood', 0, h - 4, 0, r, 4), c3('dark', 0, 0, 0, 5, h - 4), c3('dark', 0, 0, 0, r * .55, 3), ...chair3(-w / 2 + 24, 0, 270), ...chair3(w / 2 - 24, 0, 90), ...(c.n > 2 ? [...chair3(0, -w / 2 + 24, 0), ...chair3(0, w / 2 - 24, 180)] : [])]; },
  chair: () => chair3(0, 0, 0),
  ochair: (w, d, h) => [c3('dark', 0, 0, 0, w * .4, 5), c3('metal', 0, 5, 0, 3, 38), b('main', 0, 43, 2, 46, 8, 44), b('main', 0, 53, -20, 44, h - 53, 6)],
  counter: (w, d, h) => [b('cabk', 0, 8, 0, w, h - 12, d - 3), b('dark', 0, 0, -3, w, 8, d - 10), b('top', 0, h - 4, 0, w, 4, d)],
  sink: (w, d, h) => [...F3.counter(w, d, h), b('metal', -w * .15, h - .5, 3, w * .46, 1, d * .55), c3('metal', -w * .15, h, -d * .36, 1.5, 24), b('metal', -w * .15, h + 23, -d * .24, 3, 3, 16)],
  stove: (w, d, h) => [...F3.counter(w, d, h), b('dark', 0, h, 2, w * .86, 2, d * .6), c3('metal', -w * .22, h + 2, 2, 9, 2), c3('metal', w * .22, h + 2, 2, 9, 2), b('metal', 0, h + 70, -d / 2 + 24, w, 8, 46), b('metal', 0, h + 78, -d / 2 + 14, 26, 48, 26)],
  fridge: (w, d, h) => [b('metal', 0, 2, 0, w, h - 2, d - 3), b('metal2', 0, 3, d / 2 - 2, w - 1, h * .6, 3), b('metal2', 0, h * .63, d / 2 - 2, w - 1, h * .36, 3), b('dark', w * .4, h * .3, d / 2 + 1, 2, 45, 3)],
  island: (w, d, h) => [b('cabk', 0, 8, 0, w - 10, h - 12, d - 14), b('dark', 0, 0, 0, w - 18, 8, d - 22), b('top', 0, h - 5, 0, w, 5, d)],
  wc: (w, d, h) => [b('white', 0, 36, -d / 2 + 10, w, h - 36, 19), c3('white', 0, 0, d * .08, w * .32, 36, w * .45), b('white', 0, 0, -d * .22, w * .6, 38, d * .5), c3('white', 0, 38, d * .12, w * .46, 4)],
  basin: (w, d, h) => [b('wood', 0, 25, 0, w, h - 33, d - 4), b('white', 0, h - 8, 0, w, 8, d), c3('metal2', 0, h - .5, 2, Math.min(w, d) * .32, 1), c3('metal', 0, h, -d * .38, 1.5, 16), b('glass', 0, h + 30, -d / 2 + 2, w * .85, 75, 3)],
  shower: (w, d, h) => [b('white', 0, 0, 0, w, 6, d), b('glass', w / 2 - 1, 6, 0, 2, h - 6, d), b('glass', 0, 6, d / 2 - 1, w, h - 6, 2), c3('metal', -w * .3, 90, -d / 2 + 6, 1.5, 110), c3('metal', -w * .3, 196, -d / 2 + 18, 10, 3)],
  tub: (w, d, h) => [b('white', 0, 0, 0, w, h - 14, d), b('white', 0, h - 14, -d / 2 + 4, w, 14, 8), b('white', 0, h - 14, d / 2 - 4, w, 14, 8), b('white', -w / 2 + 4, h - 14, 0, 8, 14, d), b('white', w / 2 - 4, h - 14, 0, 8, 14, d), b('water', 0, h - 14, 0, w - 16, 4, d - 16)],
  washer: (w, d, h) => [b('white', 0, 0, 0, w, h, d - 2), b('metal2', 0, h * .36, d / 2 - 1, w * .56, w * .56, 2), b('dark', 0, h * .42, d / 2, w * .4, w * .4, 1.5), b('metal', 0, h - 13, d / 2 - 1, w - 4, 9, 1.5)],
  desk: (w, d, h) => [b('wood', 0, h - 4, 0, w, 4, d), ...legs('dark', w, d, h - 4, 4), b('dark', 0, h + 12, -d / 2 + 12, 54, 32, 3), b('dark', 0, h, -d / 2 + 12, 6, 14, 6), b('white', 0, h, 8, 40, 2, 13)],
  work4: (w, d) => [b('woodl', 0, 71, 0, w, 4, d * .52), ...legs('white', w, d * .52, 71, 5), b('acc', 0, 75, 0, w, 35, 3), ...[-1, 1].flatMap(s => [-1, 1].flatMap(q => [b('dark', s * w / 4, 88, q * 22, 54, 31, 3), b('dark', s * w / 4, 75, q * 22, 5, 14, 5), b('white', s * w / 4, 75, q * 46, 40, 2, 13), c3('dark', s * w / 4, 0, q * d * .38, 22, 4), c3('metal', s * w / 4, 4, q * d * .38, 3, 38), b('main', s * w / 4, 42, q * d * .38, 46, 7, 44), b('main', s * w / 4, 52, q * (d * .38 + 21), 44, 44, 5)]))],
  recep: (w, d, h) => [b('wood', 0, 0, d / 2 - 14, w, h, 28), b('top', 0, h, d / 2 - 14, w + 6, 4, 34), b('white', 0, 70, -10, w, 4, d - 28), b('dark', 0, 88, -14, 50, 30, 3), b('acc', 0, h * .4, d / 2 + .5, w * .7, 10, 1)],
  print: (w, d, h) => [b('white', 0, 0, 0, w, h * .85, d), b('dark', 0, h * .85, 0, w * .94, h * .12, d * .94), b('acc', w * .3, h * .97, d * .3, 14, 3, 10)],
  stair: (w, d, h, c, o, H) => { const n = Math.ceil(H / 18), t = d / (n - 1); return [...Array.from({ length: n - 1 }, (_, i) => b('woodl', 0, Math.max(0, (i - 1) * H / n), d / 2 - (i + .5) * t, w, (i + 1) * H / n - Math.max(0, (i - 1) * H / n), t))]; },
  stairU: (w, d, h, c, o, H) => {
    const n = Math.ceil(H / 18), n1 = Math.floor(n / 2), n2 = n - n1 - 2, L = w / 2, t = (d - L) / n1, r = H / n, t2 = (d - L) / Math.max(1, n2 + 1), P = [];
    for (let i = 0; i < n1; i++) P.push(b('woodl', w / 4, Math.max(0, (i - 1) * r), d / 2 - (i + .5) * t, L - 4, (i + 1) * r - Math.max(0, (i - 1) * r), t));
    P.push(b('woodl', 0, n1 * r - 8, -d / 2 + L / 2, w, r + 8, L));
    for (let i = 0; i <= n2; i++) P.push(b('woodl', -w / 4, (n1 + i) * r, -d / 2 + L + (i + .5) * t2, L - 4, 2 * r, t2));
    P.push(b('dark', 0, 0, (L) / 2, 3, H * .5, 3), b('dark', 0, 0, d / 2 - 3, 3, 95, 3)); return P;
  },
  col: (w, d, h) => [b(w < 25 ? 'dark' : 'stone', 0, 0, 0, w, h, d)],
  tree: (w, d, h) => [c3('woodd', 0, 0, 0, 11, h * .5, 7), s3('green', 0, h * .62, 0, w * .4), s3('green2', w * .2, h * .52, w * .1, w * .28), s3('green2', -w * .18, h * .56, -w * .12, w * .3), s3('green', 0, h * .84, 0, w * .28)],
  bush: (w, d, h) => [s3('green', 0, h * .4, 0, w * .42, .9), s3('green2', w * .2, h * .32, w * .12, w * .3, .9)],
  planter: (w, d, h) => [b('woodd', 0, 0, 0, w, h * .55, d), ...Array.from({ length: Math.max(1, Math.round(w / 28)) }, (_, i, n = Math.max(1, Math.round(w / 28))) => s3(i % 2 ? 'green' : 'green2', -w / 2 + (i + .5) * w / n, h * .68, 0, d * .44))],
  lounge: (w, d, h) => [b('wood', 0, 22, 0, w, 6, d), ...legs('wood', w, d, 22), b('main', 0, 28, d * .14, w - 6, 9, d * .7), b('main', 0, 30, -d * .34, w - 6, 26, d * .28)],
  patio: (w, d, h) => [c3('wood', 0, 71, 0, w * .26, 4), c3('dark', 0, 0, 0, 3, h), ['c', 'acc', 0, h - 34, 0, w * .5, 34, 2], ...chair3(0, -w / 2 + 25, 0), ...chair3(0, w / 2 - 25, 180), ...chair3(-w / 2 + 25, 0, 270), ...chair3(w / 2 - 25, 0, 90)],
  car: (w, d, h) => [b('main', 0, 28, 0, w, 52, d), b('dark', 0, 80, d * .04, w * .84, h - 86, d * .46), b('main', 0, h - 7, d * .04, w * .82, 5, d * .4), ...[-1, 1].flatMap(x => [-1, 1].map(z => b('dark', x * (w / 2 - 9), 0, z * d * .31, 20, 62, 62))), b('white', 0, 52, -d / 2, w * .9, 12, 2), b('acc', 0, 56, d / 2, w * .9, 10, 2)],
  pool: (w, d, h) => [b('stone', 0, 0, 0, w, h, d), b('water', 0, 1, 0, w - 28, h, d - 28)]
};

/* ---------- 風格配色 ---------- */
const STYLES = {
  warm: { name: '暖陽原木', wall: '#f3ece1', cut: '#4a4641', ext: '#efe6d8', wood: '#c99b68', woodl: '#e2c39b', woodd: '#8a6242', floor: '#d9b48a', main: '#d8cbb8', main2: '#e6dccd', acc: '#c2643c', cabk: '#e9dfd0', top: '#f7f4ee' },
  nordic: { name: '北歐清爽', wall: '#fafafa', cut: '#59656b', ext: '#eef0f0', wood: '#dcbf98', woodl: '#ecd9be', woodd: '#a98761', floor: '#e6d2b3', main: '#a9bcc4', main2: '#bccbd1', acc: '#e0a83e', cabk: '#ffffff', top: '#e3e6e6' },
  country: { name: '綠意鄉間', wall: '#f5f1e3', cut: '#46553f', ext: '#e9e4cf', wood: '#a9793f', woodl: '#cfa56d', woodd: '#6d4a28', floor: '#bd8f5c', main: '#7f9c78', main2: '#95ae8d', acc: '#c9853f', cabk: '#8ba585', top: '#efe7d2' },
  modern: { name: '現代灰階', wall: '#ececec', cut: '#26292b', ext: '#d4d6d7', wood: '#77706a', woodl: '#a59d95', woodd: '#4b4541', floor: '#a79e94', main: '#6c7378', main2: '#7f868b', acc: '#d0402b', cabk: '#4b5054', top: '#d9dbdc' },
  japan: { name: '日式侘寂', wall: '#ebe4d6', cut: '#54493d', ext: '#cfc3ad', wood: '#b48a5a', woodl: '#d8bd92', woodd: '#5c432d', floor: '#cbb084', main: '#b8ad98', main2: '#c9bfac', acc: '#4f6654', cabk: '#cbb492', top: '#8d867b' }
};
const FIX = { white: '#fbfbf9', metal: '#b9c0c2', metal2: '#d5dadb', dark: '#34393b', green: '#5f8f4e', green2: '#7ba863', stone: '#b9b3a9', rug: '#e8ddcf', glass: '#bfe0e6', water: '#6fb9d0', fire: '#ff8a3c', fab: null };
const ROOFS = { none: '不顯示屋頂', flat: '平屋頂', shed: '單斜屋頂', gable: '雙斜屋頂', hip: '四坡屋頂', jp: '日式屋頂' };
if (typeof module !== 'undefined') module.exports = { CATALOG };
