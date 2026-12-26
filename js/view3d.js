/* 3D：環繞檢視與走進室內。公尺 = 公分 / 100，平面 y 對應 3D 的 z。 */
const V3 = {
  ready: false, mode: 'orbit', cut: 60, all: true, hour: 16, keys: {}, th: -.65, ph: .95, r: 16, tx: 0, ty: 0, tz: 0, dirty: true, para: false, D: 16,
  init(el, cb) {
    if (V3.ready) return true; if (!window.THREE) return false;
    try { V3.R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) { return false; }
    const { R } = V3; V3.el = el; V3.cb = cb; R.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio))); R.shadowMap.autoUpdate = false; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; el.prepend(R.domElement);
    V3.S = new THREE.Scene(); V3.cam = new THREE.PerspectiveCamera(45, 1, .05, 400); V3.G = new THREE.Group(); V3.S.add(V3.G);
    V3.hemi = new THREE.HemisphereLight('#ffffff', '#ddd6c8', 1.85); V3.sun = new THREE.DirectionalLight('#fff3df', 2.4); V3.sun.castShadow = true; V3.sun.shadow.mapSize.set(...(R.capabilities.maxTextureSize >= 8192 ? [4096, 4096] : [2048, 2048])); V3.sun.shadow.bias = -.0005; V3.sun.shadow.normalBias = .025; V3.sun.shadow.radius = 2.5;
    V3.S.add(V3.hemi, V3.sun, V3.sun.target);
    const g = V3.gnd = new THREE.Mesh(new THREE.CircleGeometry(170, 64).rotateX(-Math.PI / 2)); g.position.y = -.17; g.receiveShadow = true; V3.S.add(g);
    V3.ring = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#d2562b', depthTest: false })); V3.ring.renderOrder = 9; V3.O = new THREE.Scene(); V3.O.add(V3.ring); Cine.can = Cine.ok(R); V3.setCine(Cine.on);
    new ResizeObserver(V3.size).observe(el); V3.ready = true; V3.size(); V3.input(R.domElement);
    let last = 0; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; if (el.hidden) return; if (V3.mode === 'walk') V3.step(dt); if (Show.on) Show.tick(dt);
      if (V3.dirty) { V3.dirty = false; V3.pace(t); V3.draw(); } else if (Cine.scale < 1 && t - V3.tm > 180) { Cine.scale = 1; V3.draw(); } // 停下來後補一張完整畫質
      else if (Cine.moving && Cine.out && t - V3.ft > 30) { V3.ft = t; Cine.frame(); V3.mark2(); } // 只更新飄落物
    }; requestAnimationFrame(loop);
    return true;
  },
  setCine(v) {
    Cine.on = v && Cine.can; V3.R.shadowMap.type = Cine.on ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; if (V3.gnd.material) V3.gnd.material.dispose(); V3.gnd.material = Cine.on ? Cine.std({ color: '#7f9468' }, 'ground') : new THREE.MeshLambertMaterial({ color: '#c2c8b4' });
    if (!Cine.on) { Cine.off(); Cine.free(); } return Cine.on === v;
  },
  draw() { const { R } = V3; V3.place(); if (Cine.on) Cine.render(); else { R.setRenderTarget(null); R.render(V3.S, V3.cam); } V3.mark2(); if (Show.on) Show.labels(); },
  ft: 0,
  mark2() { const { R } = V3; if (V3.ring.visible) { R.autoClear = false; R.clearDepth(); R.render(V3.O, V3.cam); R.autoClear = true; } },
  tm: 0, avg: 20, q: 1,
  pace(t) { // 連續移動時若畫面跟不上，先降低解析度
    const gap = t - V3.tm; V3.tm = t; if (!Cine.on) return; if (gap > 250) { V3.avg = 20; return; } V3.avg = V3.avg * .85 + gap * .15; if (V3.avg > 30 && V3.q > .5) { V3.q -= .15; V3.avg = 25; } Cine.scale = V3.q;
  },
  size() { const w = V3.el.clientWidth, h = V3.el.clientHeight; if (!w || !h) return; V3.R.setSize(w, h, false); V3.cam.aspect = w / h; V3.cam.updateProjectionMatrix(); V3.dirty = true; },
  tex: {},
  floorTex(kind, col) {
    const k = kind + col; if (V3.tex[k]) return V3.tex[k];
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 256, 256);
    const v = i => (Math.sin(i * 91.7) * 43758.5 % 1 + 1) % 1;
    if (kind === 'wood' || kind === 'deck') for (let i = 0; i < 8; i++) { const y = i * 32; for (let j = 0; j < 2; j++) { x.fillStyle = `rgba(${v(i * 2 + j) > .5 ? '255,255,255' : '60,30,0'},${.04 + v(i + j * 9) * .09})`; x.fillRect(((j * 128) + (i % 2) * 64) % 256, y, 128, 32); } x.fillStyle = kind === 'deck' ? 'rgba(40,20,0,.45)' : 'rgba(60,30,0,.22)'; x.fillRect(0, y, 256, kind === 'deck' ? 3 : 1); if (kind === 'wood') x.fillRect((i % 2) * 64 + v(i) * 60, y, 1, 32); }
    else if (kind === 'carpet' || kind === 'grass') for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(0,0,0,${v(i) * .1})`; x.fillRect(v(i + 7) * 256, v(i + 31) * 256, 2, 2); }
    else { const n = kind === 'bath' ? 8 : 2, s = 256 / n; x.strokeStyle = 'rgba(70,80,80,.3)'; x.lineWidth = kind === 'bath' ? 2 : 1.5; for (let i = 0; i <= n; i++) { x.strokeRect(i * s, -5, s, 300); x.strokeRect(-5, i * s, 300, s); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(.7, .7); t.anisotropy = 4; return V3.tex[k] = t;
  },
  /* 材質：電影級用真實材質，標準用簡單受光 */
  lam(o, kind) { return Cine.on ? Cine.std(o, kind) : new THREE.MeshLambertMaterial(o); },
  mat(c, kind = 'wall') { return V3.M[c + kind] ||= c === '#glass' ? Cine.on ? Cine.glass() : new THREE.MeshPhongMaterial({ color: '#bfe0e6', transparent: true, opacity: .3, shininess: 90, depthWrite: false }) : V3.lam({ color: c, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }, kind); },
  /* 圓角方塊：軟件家具用 */
  soft(w, h, d) {
    const r = Math.min(.055, Math.min(w, h, d) * .38), g = new THREE.BoxGeometry(1, 1, 1, 7, 7, 7), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2];
    for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], inr = [], dir = v.map((t, a) => { const s = Math.sign(t) || 1, u = Math.max(0, (Math.abs(t) * 7 - .5) / 3); inr[a] = s * (H[a] - r); return s * u; }), L = Math.hypot(...dir) || 1; p.setXYZ(i, ...inr.map((q, a) => q + dir[a] / L * r)); n.setXYZ(i, ...dir.map(q => q / L)); }
    return g;
  },
  /* 同色組件合併成一個網格，減少繪製次數 */
  merge(list) {
    let n = 0; const gs = list.map(m => { m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix); n += g.attributes.position.count; if (m.geometry !== V3.box) m.geometry.dispose(); return g; }), P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0;
    for (const g of gs) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
  },
  boxEdges(E, x0, y0, z0, x1, y1, z1) { const c = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]; for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) E.push(...c[a], ...c[b]); },
  lines(E, m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(E, 3)); const l = new THREE.LineSegments(g, m); l.raycast = () => { }; return l; },
  item(gr, parts, o, st, fam) {
    const by = new Map(), E = [], round = /^(sofa|sofaL|bed|chair|ochair|lounge|dine|dineR|car|tub|wc|patio)$/.test(fam);
    for (const p of parts) {
      const m = V3.prim(p, o, st, round, fam); if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(m); if (p[1] === 'glass') m.castShadow = false;
      if (p[0] === 'b' && !m.userData.soft && Math.max(p[5], p[7]) > 14 && Math.max(p[6], Math.min(p[5], p[7])) > 5) V3.boxEdges(E, (p[2] - p[5] / 2) / 100, p[3] / 100, (p[4] - p[7] / 2) / 100, (p[2] + p[5] / 2) / 100, (p[3] + p[6]) / 100, (p[4] + p[7] / 2) / 100);
      if (p[0] === 'c' && p[5] > 12) for (const [r, y] of [[p[5], p[3]], [p[7], p[3] + p[6]]]) for (let i = 0; i < 32; i++) for (const a of [i, i + 1]) E.push((p[2] + r * Math.cos(a * Math.PI / 16)) / 100, y / 100, (p[4] + r * Math.sin(a * Math.PI / 16)) / 100);
    }
    for (const [mt, l] of by) { const m = new THREE.Mesh(V3.merge(l), mt); m.castShadow = !mt.transparent; m.receiveShadow = true; gr.add(m); }
    if (E.length && !Cine.on) gr.add(V3.lines(E, V3.edgeM));
  },
  prim(p, it, st, round, fam) {
    const [k, m, x, y, z] = p, col = m === 'glass' ? '#glass' : m === 'main' && it.color ? it.color : m === 'main2' && it.color ? it.color : st[m] || FIX[m] || (m === 'fab' ? st.main : '#ccc');
    const kind = /^wood/.test(m) ? 'wood' : /^metal/.test(m) ? 'metal' : m === 'dark' ? 'dark' : /^green/.test(m) ? 'leaf' : m === 'stone' || m === 'top' ? 'stone' : m === 'water' ? 'water' : m === 'fire' ? 'glow' : m === 'rug' || m === 'fab' ? 'fab' : fam === 'car' ? 'paint' : m === 'white' && /^(wc|tub|basin|sink|shower)/.test(fam) ? 'ceramic' : round && /^(main|main2|acc|white)$/.test(m) ? 'fab' : 'paint';
    let g; const bv = Cine.on && k === 'b' && Math.max(p[5], p[6], p[7]) >= 10 && Math.min(p[5], p[6], p[7]) >= 1.5, sf = k === 'b' && round && /^(main|main2|white|fab|acc)$/.test(m) && Math.min(p[5], p[6], p[7]) >= 3.5; if (sf) g = V3.soft(p[5] / 100, p[6] / 100, p[7] / 100); else if (bv) g = Cine.bevel(p[5] / 100, p[6] / 100, p[7] / 100); else if (k === 'b') { g = V3.box; } else if (k === 'c') g = new THREE.CylinderGeometry(p[7] / 100, p[5] / 100, p[6] / 100, 32); else g = Cine.on && kind === 'leaf' ? Cine.leaf(p[5] / 100) : new THREE.IcosahedronGeometry(p[5] / 100, 4);
    const o = new THREE.Mesh(g, m === 'glass' ? V3.mat(col) : V3.mat(col, kind));
    if (sf || bv) { o.userData.soft = 1; o.position.set(x / 100, (y + p[6] / 2) / 100, z / 100); }
    else if (k === 'b') { o.scale.set(Math.max(.1, p[5]) / 100, Math.max(.1, p[6]) / 100, Math.max(.1, p[7]) / 100); o.position.set(x / 100, (y + p[6] / 2) / 100, z / 100); }
    else if (k === 'c') o.position.set(x / 100, (y + p[6] / 2) / 100, z / 100); else { o.scale.y = p[6]; o.position.set(x / 100, y / 100, z / 100); }
    o.castShadow = m !== 'glass'; o.receiveShadow = true; return o;
  },
  build(doc, fi, sel) {
    if (!V3.ready) return; V3.G.traverse(o => { if (o.geometry && o.geometry !== V3.box) o.geometry.dispose(); }); V3.G.clear();
    V3.M = {}; V3.edgeM ||= new THREE.LineBasicMaterial({ color: '#2a3330', transparent: true, opacity: .34 }); V3.wallM ||= new THREE.LineBasicMaterial({ color: '#1f2826', transparent: true, opacity: .6 }); V3.R.shadowMap.needsUpdate = true; V3.box ||= new THREE.BoxGeometry(1, 1, 1); V3.doc = doc; V3.fi = fi; V3.sel = sel; V3.items = new Map();
    const st = STYLES[doc.style] || STYLES.warm, walk = V3.mode === 'walk', one = !walk && !V3.all && doc.floors.length > 1, roofOn = doc.roof.type !== 'none' && !V3.noRoof && !walk && !one; let y = 0; // one：只看目前樓層
    const put = (F, o, H, fh, y0) => { const c = CATALOG[o.type], gr = new THREE.Group(); V3.item(gr, F3[c.fam](o.w, o.d, o.type === 'col' ? Math.min(o.h, H) : o.h, c, o, fh), o, st, c.fam); gr.position.set(o.x / 100, y0 + (o.elev || 0) / 100, o.y / 100); gr.rotation.y = -o.rot * Math.PI / 180; if (o.flip) gr.scale.x = -1; F.add(gr); return gr; };
    /* 單層觀看時，從下一層走上來的樓梯也要畫出來，因此把樓板抬到實際層高 */
    const low = one && fi ? doc.floors[fi - 1] : null, ups = low ? low.items.filter(o => /^stair/.test(o.type)) : [], base = ups.length ? low.h / 100 + .02 : 0; y = V3.base = base;
    const cutM = V3.lam({ color: st.cut, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
    doc.floors.forEach((f, i) => {
      if (one && i !== fi) return; const top = one || i === doc.floors.length - 1, F = new THREE.Group(); F.userData.fi = i; F.position.y = y; if (i === fi) V3.y = y; y += f.h / 100 + .02; V3.G.add(F); if (one) for (const o of ups) put(F, o, low.h, low.h, -base);
      const H = top && !walk && !roofOn ? f.h * V3.cut / 100 : f.h, R = G.faces(f);
      for (const r of R) {
        if (i && r.use === 'stair') continue;
        const sh = new THREE.Shape(r.poly.map(p => new THREE.Vector2(p[0] / 100, p[1] / 100))); r.holes.forEach(h => sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0] / 100, p[1] / 100)))));
        const under = i ? doc.floors[i - 1].items.filter(o => /^stair/.test(o.type)) : [];
        for (const s of under) { const c = G.corners(s, 3); if (c.every(p => G.inside(r.poly, p[0], p[1]))) sh.holes.push(new THREE.Path(c.map(p => new THREE.Vector2(p[0] / 100, p[1] / 100)))); }
        const col = { wood: st.floor, tile: '#eceae4', bath: '#cfdde0', deck: st.wood, carpet: '#8c9499', stone: '#bdb7ab', grass: '#a6c48b' }[r.mat] || st.floor;
        const g = new THREE.ExtrudeGeometry(sh, { depth: .15, bevelEnabled: false }), m = new THREE.Mesh(g, [Cine.on ? Cine.floor(r.mat, col) : new THREE.MeshLambertMaterial({ map: V3.floorTex(r.mat, col), side: 2 }), V3.lam({ color: '#cfcabf', side: 2 })]); m.rotation.x = Math.PI / 2; m.receiveShadow = true; F.add(m);
        if (walk && i) { const c = new THREE.Mesh(new THREE.ShapeGeometry(sh), V3.lam({ color: '#f7f6f2', side: 2 }, 'ceil')); c.rotation.x = Math.PI / 2; c.position.y = -.156; F.add(c); }
        if (walk && r.use !== 'out' && i === doc.floors.length - 1) { const c = new THREE.Mesh(new THREE.ShapeGeometry(sh), V3.lam({ color: '#f7f6f2', side: 2 }, 'ceil')); c.rotation.x = Math.PI / 2; c.position.y = f.h / 100; F.add(c); }
      }
      for (const w of f.walls) V3.wall(F, f, w, H, st, cutM);
      for (const o of f.items) {
        const gr = put(F, o, H, f.h, 0); gr.userData = { id: o.id, fi: i }; V3.items.set(o.id, gr);
        if ((o.elev || 0) > H) gr.visible = false;
      }
      if (top && roofOn) V3.roof(doc.roof, f, y, st);
    });
    const b = G.wallBox(doc.floors[one ? fi : 0]) || { x0: 0, y0: 0, x1: 800, y1: 600 }; V3.box0 = b; V3.H = y; V3.light(); V3.mark(); if (Show.on) Show.after(); V3.dirty = true;
  },
  sky(top, low) { // 天空漸層
    const c = V3.skyC ||= Object.assign(document.createElement('canvas'), { width: 4, height: 256 }), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, top); g.addColorStop(.62, low); g.addColorStop(1, low); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
    if (!V3.skyT) { V3.skyT = new THREE.CanvasTexture(c); V3.skyT.colorSpace = THREE.SRGBColorSpace; } V3.skyT.needsUpdate = true; return V3.skyT;
  },
  light() {
    const b = V3.box0; if (!b) return; V3.R.shadowMap.needsUpdate = true; const cx = (b.x0 + b.x1) / 200, cz = (b.y0 + b.y1) / 200, R = Math.max(b.x1 - b.x0, b.y1 - b.y0) / 100 * .8 + 5, a = (V3.hour - 12) / 6 * Math.PI / 2, el = Math.max(.12, Math.cos(a) * .95), low = 1 - el;
    V3.sun.position.set(cx + -Math.sin(a) * 40, el * 40, cz + 22); V3.sun.target.position.set(cx, 0, cz); const s = V3.sun.shadow.camera; s.left = s.bottom = -R; s.right = s.top = R; s.near = 5; s.far = 110; s.updateProjectionMatrix();
    V3.sun.color.set('#fff6e6').lerp(new THREE.Color('#ff9d5c'), Math.max(0, low - .3)); V3.sun.intensity = 1 + el * 1.3; const hz = new THREE.Color('#e3ecea').lerp(new THREE.Color('#f3cfae'), Math.max(0, low - .3)); if (Cine.on) { Cine.light(el); V3.dirty = true; return; } V3.S.background = V3.sky('#a9cbdc', '#' + hz.getHexString()); V3.S.fog = new THREE.Fog(hz, 45, 130); V3.dirty = true;
  },
  wall(F, f, w, H, st, cutM) {
    if (w.k === 'l') return; const L = G.len(w), [e0, e1] = G.ext(f, w), gr = new THREE.Group(); gr.userData.wall = w.k; gr.position.set(w.x1 / 100, 0, w.y1 / 100); gr.rotation.y = -Math.atan2(w.y2 - w.y1, w.x2 - w.x1); F.add(gr);
    const add = (m, x0, x1, y0, y1, d, z = 0, sh = true) => { if (x1 - x0 < .3 || y1 - y0 < .3) return; const o = new THREE.Mesh(V3.box, m); o.scale.set((x1 - x0) / 100, (y1 - y0) / 100, d / 100); o.position.set((x0 + x1) / 200, (y0 + y1) / 200, z / 100); o.castShadow = sh; o.receiveShadow = true; gr.add(o); return o; };
    const dk = V3.mat('#3b4446', 'dark'), gl = V3.mat('#glass'), E = [], tz = w.t / 200;
    if (w.k === 'r') { const h = w.h || 110, n = Math.max(1, Math.round(L / 13)); add(dk, 0, L, h - 4, h, 5); add(dk, 0, L, 8, 11, 3); for (let i = 0; i <= n; i++) add(dk, i * L / n - (i % 8 ? .8 : 2), i * L / n + (i % 8 ? .8 : 2), 0, h - 3, i % 8 ? 1.6 : 4); return; }
    const m = w.k === 'g' ? gl : V3.mat(w.color || (w.k === 'e' ? st.ext : w.k === 'c' ? st.ext : st.wall)), wm = w.k === 'g' ? m : [m, m, cutM, m, m, m], ops = f.opens.filter(o => o.wall === w.id).sort((a, b) => a.p - b.p); let t = -e0;
    const slab = (a, b, y0, y1) => { const o = add(wm, a, b, y0, Math.min(H, y1), w.t, 0, w.k !== 'g'); if (o) o.userData.slab = 1; };
    for (const o of ops) {
      const a = o.p - o.w / 2, c = o.p + o.w / 2, T = OPENS[o.type], top = o.sill + o.h; slab(t, a, 0, H); t = c; if (o.sill) slab(a, c, 0, o.sill); if (top < H) slab(a, c, top, H); const y1 = Math.min(H, top), fr = V3.mat(T.glass ? '#4c5659' : st.woodd, T.glass ? 'dark' : 'wood');
      if (o.type === 'open' || y1 <= o.sill) continue;
      add(fr, a, a + 4, o.sill, y1, w.t + 2); add(fr, c - 4, c, o.sill, y1, w.t + 2); if (H >= top) add(fr, a, c, top - 4, top, w.t + 2);
      if (T.glass) { add(fr, a, c, o.sill, o.sill + 4, w.t + 2); const n = T.fixed ? 1 : o.w > 260 ? 4 : 2; for (let i = 1; i < n; i++) add(fr, a + i * o.w / n - 2, a + i * o.w / n + 2, o.sill, y1, 5); add(gl, a + 4, c - 4, o.sill + 4, y1, 2, 0, false); }
      else if (o.type === 'garage') { add(V3.mat('#aeb6b8', 'metal'), a, c, top - 45, y1, 8); }
      else if (o.type === 'slide') { const s = o.w * .82 * (o.hinge ? 1 : -1); add(V3.mat(st.woodl, 'wood'), a + s, c + s, 1, y1 - 2, 4, (w.t / 2 + 3) * (o.side || 1)); }
      else for (const [hx, dir, lw] of o.type === 'door2' ? [[a, 1, o.w / 2], [c, -1, o.w / 2]] : [o.hinge ? [c, -1, o.w] : [a, 1, o.w]]) {
        const p = new THREE.Group(); p.position.set(hx / 100, 0, (o.side || 1) * w.t / 200); p.rotation.y = -dir * (o.side || 1) * 1.25; const d = new THREE.Mesh(V3.box, V3.mat(w.k === 'g' ? '#8fb3b8' : st.woodl, w.k === 'g' ? 'paint' : 'wood')); d.scale.set((lw - 5) / 100, (y1 - 3) / 100, .04); d.position.set(dir * lw / 200, (y1 - 1) / 200, 0); d.castShadow = true; p.add(d);
        const k = new THREE.Mesh(V3.box, dk); k.scale.set(.1, .03, .12); k.position.set(dir * (lw - 12) / 100, 1, 0); if (y1 > 100) p.add(k); gr.add(p);
      }
    }
    slab(t, L + e1, 0, H);
    V3.boxEdges(E, -e0 / 100, 0, -tz, (L + e1) / 100, H / 100, tz); // 牆體輪廓與開口邊線
    for (const o of ops) { const x0 = (o.p - o.w / 2) / 100, x1 = (o.p + o.w / 2) / 100, y0 = o.sill / 100, y1 = Math.min(H, o.sill + o.h) / 100; if (y1 > y0) for (const z of [-tz, tz]) E.push(x0, y0, z, x0, y1, z, x1, y0, z, x1, y1, z, ...(o.sill ? [x0, y0, z, x1, y0, z] : []), ...(H >= o.sill + o.h ? [x0, y1, z, x1, y1, z] : [])); }
    if (!Cine.on) gr.add(V3.lines(E, V3.wallM));
  },
  roof(r, f, y, st) {
    const body = G.wallBox(f, G.solid); if (!body) return; const all = r.cover ? G.wallBox(f) : body, m = v => v / 100, o = m(r.over), rx = [all.x0, all.x1].map(m), rz = [all.y0, all.y1].map(m), bx = [body.x0, body.x1].map(m), bz = [body.y0, body.y1].map(m);
    const mat = V3.lam({ color: r.color, side: 2 }, 'roof'), wm = V3.lam({ color: st.ext, side: 2 }), T = Math.tan(r.pitch * Math.PI / 180), add = (g, mt = mat) => { const q = new THREE.Mesh(g, mt); q.castShadow = q.receiveShadow = true; V3.G.add(q); return q; };
    y -= .02; const box = (x0, x1, y0, y1, z0, z1, mt) => { const q = add(V3.box, mt); q.scale.set(x1 - x0, y1 - y0, z1 - z0); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); };
    if (r.type === 'flat') { const [a, b, c, d] = [rx[0] - o, rx[1] + o, rz[0] - o, rz[1] + o]; box(a, b, y, y + .15, c, d); for (const q of [[a, b, c, c + .12], [a, b, d - .12, d], [a, a + .12, c, d], [b - .12, b, c, d]]) box(q[0], q[1], y + .15, y + .4, q[2], q[3], wm); return; }
    const rib = (a0, a1, pts, ax) => { for (let a = a0 + .3; a < a1; a += .45) for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), g = add(V3.box); g.scale.set(ax ? .04 : L, .05, ax ? L : .04); const cb = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2 + .15; const s = Math.atan2(q[1] - p[1], q[0] - p[0]); g.position.set(ax ? a : cb, cy, ax ? cb : a); g.rotation[ax ? 'x' : 'z'] = ax ? -s : s; } };
    if (r.type === 'gable' || r.type === 'shed') {
      const ax = r.type === 'shed' || rx[1] - rx[0] >= rz[1] - rz[0], A = ax ? rx : rz, B = ax ? rz : rx, bA = ax ? bx : bz, bB = ax ? bz : bx, mid = (B[0] + B[1]) / 2;
      const h = r.type === 'shed' ? v => T * (B[1] - v) : v => T * ((B[1] - B[0]) / 2 - Math.abs(v - mid)), keys = r.type === 'shed' ? [] : [mid];
      const ext = (pts, a0, a1, mt) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth: a1 - a0, bevelEnabled: false }), q = add(g, mt); if (ax) { q.matrixAutoUpdate = false; q.matrix.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(a0, y, 0); } else q.position.set(0, y, a0); };
      const top = [B[0] - o, ...keys, B[1] + o].map(v => [v, h(v) + .02]); ext([...top, ...[...top].reverse().map(p => [p[0], p[1] + .14])], A[0] - o, A[1] + o);
      const e = .02, inb = [bB[0] + e, ...keys.filter(k => k > bB[0] && k < bB[1]), bB[1] - e]; ext([[inb[0], 0], ...inb.map(v => [v, Math.max(.001, h(v))]), [inb[inb.length - 1], 0]], bA[0] + e, bA[1] - e, wm);
      rib(A[0] - o, A[1] + o, top.map(p => [p[0], p[1] + y]), ax); return;
    }
    const jp = r.type === 'jp', x0 = rx[0] - o, x1 = rx[1] + o, z0 = rz[0] - o, z1 = rz[1] + o, w = x1 - x0, d = z1 - z0, hf = Math.min(w, d) / 2, lx = w >= d, n = jp ? 8 : 1, yb = y - .02;
    const hgt = k => jp ? T * hf * (.65 * k + .5 * k * k) : T * hf * k, V = [], P = (a, b, c) => V.push(...a, ...b, ...c), ringAt = k => { const s = hf * k, Y = yb + hgt(k); return [[x0 + s, Y, z0 + s], [x1 - s, Y, z0 + s], [x1 - s, Y, z1 - s], [x0 + s, Y, z1 - s]]; };
    for (let i = 0; i < n; i++) { const a = ringAt(i / n), c = ringAt((i + 1) / n); for (let j = 0; j < 4; j++) { const q = (j + 1) % 4; P(a[j], c[j], a[q]); P(a[q], c[j], c[q]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.computeVertexNormals(); add(g);
    box(x0, x1, yb - .12, yb + .01, z0, z1, jp ? V3.mat(st.woodd) : wm); const t = yb + hgt(1), s = hf; if (lx) box(x0 + s - .1, x1 - s + .1, t - .06, t + (jp ? .22 : .1), (z0 + z1) / 2 - .12, (z0 + z1) / 2 + .12); else box((x0 + x1) / 2 - .12, (x0 + x1) / 2 + .12, t - .06, t + (jp ? .22 : .1), z0 + s - .1, z1 - s + .1);
  },
  mark() { // 選取外框
    const o = V3.sel && V3.items.get(V3.sel); V3.ring.visible = !!o && V3.mode === 'orbit'; if (!o) return; o.updateWorldMatrix(true, true);
    const it = V3.doc.floors[o.userData.fi].items.find(i => i.id === V3.sel); if (!it) return; V3.ring.geometry.dispose(); V3.ring.geometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(it.w / 100 + .06, it.h / 100 + .06, it.d / 100 + .06)); V3.ring.position.setFromMatrixPosition(o.matrixWorld); V3.ring.position.y += it.h / 200; V3.ring.rotation.y = o.rotation.y; V3.dirty = true;
  },
  home(kind) {
    const b = V3.box0; if (!b) return; V3.tx = (b.x0 + b.x1) / 200; V3.tz = (b.y0 + b.y1) / 200; V3.ty = V3.base + Math.min(3, (V3.H - V3.base) * .35); const a = V3.cam.aspect || 1.4, D = Math.max(a < 1 ? Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / a * .78 : 0, (b.x1 - b.x0) / Math.min(a, 1.6) * 1.25, b.y1 - b.y0) / 100; V3.r = D * 1.12 + 4.5 + (V3.H - V3.base) * .5; if (Show.on && Show.dims) V3.r *= 1.2; // 留出尺寸線的位置
    [V3.th, V3.ph] = { top: [0, .02], front: [0, 1.35], iso: [-.55, V3.doc.roof.type === 'none' || V3.noRoof ? .72 : Cine.on ? 1.36 : 1.12] }[kind || 'iso']; V3.dirty = true;
  },
  frame() { const { th, ph } = V3; V3.home(); if (th != null) { V3.th = th; V3.ph = ph; } }, // 重新取景但保留角度
  place() {
    const c = V3.cam; V3.D = V3.r; c.near = .05; c.far = 400; if (V3.mode === 'walk') { c.fov = 68; c.position.set(V3.wx / 100, V3.y + 1.58, V3.wy / 100); c.rotation.set(V3.wp, V3.wa, 0, 'YXZ'); }
    else { c.fov = 45; if (V3.para) { c.fov = 3; V3.D = V3.r * 15.82; c.near = Math.max(1, V3.D - 170); c.far = V3.D + 330; } const s = Math.sin(V3.ph), D = V3.D; c.position.set(V3.tx + D * s * Math.sin(V3.th), V3.ty + D * Math.cos(V3.ph), V3.tz + D * s * Math.cos(V3.th)); c.lookAt(V3.tx, V3.ty, V3.tz); }
    if (!Cine.on && V3.S.fog) { V3.S.fog.near = 45 + V3.D - V3.r; V3.S.fog.far = 130 + V3.D - V3.r; } c.updateProjectionMatrix();
  },
  enter(x, y) { // 走進室內的起點：最大的居室
    const f = V3.doc.floors[V3.fi], R = G.faces(f).filter(r => r.use !== 'out').sort((a, b) => b.area - a.area), solid = f.items.filter(i => !CATALOG[i.type].free && !(i.elev > 150)); let best = null, bd = -1;
    if (x == null && R[0]) { const b = G.bbox(R[0].net); for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) { const px = b.x0 + (b.x1 - b.x0) * i / 20, py = b.y0 + (b.y1 - b.y0) * j / 20; if (!G.inside(R[0].net, px, py)) continue; const q = [[px - 30, py - 30], [px + 30, py - 30], [px + 30, py + 30], [px - 30, py + 30]]; if (solid.some(s => G.hit(q, G.corners(s)))) continue; const c = R[0].c, d = Math.hypot(px - (b.x0 + b.x1) / 2, py - (b.y0 + b.y1) / 2); if (d > bd) { bd = d; best = [px, py, b]; } } }
    V3.wx = x ?? (best ? best[0] : 200); V3.wy = y ?? (best ? best[1] : 200); V3.wp = -.08; if (x == null) V3.wa = best ? Math.atan2(-((best[2].x0 + best[2].x1) / 2 - V3.wx), -((best[2].y0 + best[2].y1) / 2 - V3.wy)) : 0; V3.dirty = true;
  },
  blocked(x, y) {
    const f = V3.doc.floors[V3.fi];
    for (const w of f.walls) { if (w.k === 'l') continue; const p = G.proj(w, x, y); if (p.d > w.t / 2 + 18) continue; if (f.opens.some(o => o.wall === w.id && OPENS[o.type].pass && Math.abs(p.t - o.p) < o.w / 2 - 12)) continue; return true; }
    return f.items.some(i => !CATALOG[i.type].free && !/^stair/.test(i.type) && !(i.elev > 150) && G.hit([[x - 8, y - 8], [x + 8, y - 8], [x + 8, y + 8], [x - 8, y + 8]], G.corners(i)));
  },
  step(dt) {
    const k = V3.keys, f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0), s = (k.d ? 1 : 0) - (k.a ? 1 : 0), t = (k.arrowleft || k.q ? 1 : 0) - (k.arrowright || k.e ? 1 : 0); if (!f && !s && !t) return;
    V3.wa += t * dt * 1.7; const v = (k.shift ? 330 : 170) * dt, sa = Math.sin(V3.wa), ca = Math.cos(V3.wa), dx = (-sa * f + ca * s) * v, dy = (-ca * f - sa * s) * v, stuck = V3.blocked(V3.wx, V3.wy);
    if (stuck || !V3.blocked(V3.wx + dx, V3.wy)) V3.wx += dx; if (stuck || !V3.blocked(V3.wx, V3.wy + dy)) V3.wy += dy; V3.dirty = true; V3.cb.walk && V3.cb.walk();
  },
  ray(e) { const r = Flip.rect(V3.R.domElement), c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2((Flip.x(e) - r.left) / r.width * 2 - 1, 1 - (Flip.y(e) - r.top) / r.height * 2), V3.cam); return c; },
  input(cv) {
    const P = new Map(); let drag = null, pinch = 0, mid = null, moved = 0, multi = false; // multi：這次碰觸用過兩指
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [Flip.x(e), Flip.y(e)]); moved = 0; drag = null; multi = P.size > 1; if (V3.mode !== 'orbit' || e.button || e.shiftKey || P.size > 1 || V3.panning()) return;
      const h = V3.hit(e); if (h && V3.cb.has(h.o.userData.id)) { const { o, p } = h; drag = { o, pl: new THREE.Plane(new THREE.Vector3(0, 1, 0), -p.y), dx: o.position.x - p.x, dz: o.position.z - p.z }; }
    });
    cv.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; const dx = Flip.x(e) - p[0], dy = Flip.y(e) - p[1]; moved += Math.abs(dx) + Math.abs(dy); P.set(e.pointerId, [Flip.x(e), Flip.y(e)]); V3.dirty = true;
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (V3.mode === 'orbit') { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) { V3.zoom(pinch / d); V3.pan(m[0] - mid[0], m[1] - mid[1]); } pinch = d; mid = m; } return; }
      if (moved < Tap.slop(e) && P.size === 1) return; if (drag) { const q = new THREE.Vector3(); if (V3.ray(e).ray.intersectPlane(drag.pl, q)) V3.R.shadowMap.needsUpdate = true, V3.cb.drag(drag.o.userData.id, (q.x + drag.dx) * 100, (q.z + drag.dz) * 100); return; }
      if (V3.mode === 'walk') { V3.wa += dx * .004; V3.wp = Math.max(-1.2, Math.min(1.2, V3.wp + dy * .004)); return; }
      if (e.buttons & 6 || e.shiftKey || V3.panning()) V3.pan(dx, dy); else { V3.th -= dx * .006; V3.ph = Math.max(.02, Math.min(1.54, V3.ph - dy * .006)); }
    });
    const up = e => { if (!P.delete(e.pointerId)) return; pinch = 0; const tap = moved < Tap.slop(e) && e.type === 'pointerup';
      if (drag) { if (!tap) V3.cb.drop(); } else if (tap && !e.button && V3.mode === 'orbit' && !P.size && !multi) { const h = V3.hit(e), two = Tap.two(e); V3.cb.select(h && two ? h.o.userData.id : null); if (h && !two) V3.cb.tip(); } drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); if (V3.mode === 'orbit') V3.zoom(Math.exp(e.deltaY * .0011)); }, { passive: false });
  },
  /* 平移視角：dx、dy 為螢幕像素，畫面會跟著指標走 */
  pan(dx, dy) {
    const b = V3.box0; if (!b) return; const k = .8284 * V3.r / (V3.R.domElement.clientHeight || 600), s = Math.sin(V3.th), c = Math.cos(V3.th), lim = (v, a, z) => Math.max(a / 100 - 25, Math.min(z / 100 + 25, v));
    if (V3.ph > 1.2) { V3.ty = Math.max(0, Math.min(V3.H + 4, V3.ty + dy * k)); dy = 0; } else dy /= Math.max(.35, Math.cos(V3.ph)); // 接近平視時上下拖曳改為升降
    V3.tx = lim(V3.tx - (dx * c + dy * s) * k, b.x0, b.x1); V3.tz = lim(V3.tz - (dy * c - dx * s) * k, b.y0, b.y1); V3.dirty = true;
  },
  /* 螢幕方向換成平面圖座標軸（取最接近的軸） */
  axis(sx, sy) { const s = Math.sin(V3.th), c = Math.cos(V3.th), x = sx * c + sy * s, y = sy * c - sx * s; return Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]; },
  hit(e) {
    V3.S.updateMatrixWorld(); const r = V3.ray(e), h = r.intersectObjects([...V3.items.values()].filter(o => o.visible && o.userData.fi === V3.fi), true)[0], w = h && r.intersectObjects(V3.G.children, true)[0]; if (!h || w.distance <= h.distance - .02) return null;
    let o = h.object; while (!o.userData.id) o = o.parent; return { o, p: h.point };
  },
  zoom(k) { V3.r = Math.max(2, Math.min(90, V3.r * k)); V3.dirty = true; },
  shot(px) { // px：輸出寬度，匯出時以高解析度重算
    const w = V3.el.clientWidth, h = V3.el.clientHeight, pr = V3.R.getPixelRatio(); if (px) { V3.R.setPixelRatio(Math.min(px / w, V3.R.capabilities.maxTextureSize / Math.max(w, h))); V3.R.setSize(w, h, false); }
    const q = Cine.scale; Cine.scale = 1; V3.ring.visible = false; V3.shooting = true; V3.draw(); V3.shooting = false; Cine.scale = q; const u = (Show.on ? Show.stamp(V3.R.domElement) : V3.R.domElement).toDataURL('image/png'); if (px) { V3.R.setPixelRatio(pr); V3.R.setSize(w, h, false); } V3.mark(); V3.dirty = true; return u; }
};
