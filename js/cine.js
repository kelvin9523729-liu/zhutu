/* 電影級渲染：真實材質、天空環境光、環境遮蔽、光暈、景深與調色。不依賴 three.js 以外的元件。 */
const Cine = {
  on: true, scale: 1, exposure: 1,
  /* 材質參數：粗糙度、金屬度、表面細節編號 */
  KIND: { wall: [.93, 0, 1], wood: [.5, 0, 2], fab: [.96, 0, 3], leaf: [.85, 0, 4], ground: [1, 0, 5], stone: [.42, 0, 6], metal: [.3, .85, 0], dark: [.36, .15, 0], ceramic: [.16, 0, 0], water: [.05, 0, 0], paint: [.52, 0, 0], roof: [.48, .25, 0], floor: [.45, 0, 0], glow: [.6, 0, 0], ceil: [.95, 0, 0] },
  NOISE: `float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.5+n3(p*2.03+7.)*.27+n3(p*4.1+3.)*.15+n3(p*8.2)*.08;}`,
  DETAIL: ['',
    'float d=fb(vLP*1.7);diffuseColor.rgb*=.965+.07*d;',
    'vec3 an=abs(vLN);vec3 q=an.y>an.x&&an.y>an.z?vec3(vLP.x*1.3,vLP.z*26.,1.):vec3((vLP.x+vLP.z)*26.,vLP.y*1.3,4.);float d=fb(q+fb(vLP*2.)*1.5);float fd=1.-smoothstep(.3,1.2,length(fwidth(q)));diffuseColor.rgb*=1.+(d-.5)*.55*fd;dR=(d-.5)*.35*fd;',
    'float fd=1.-smoothstep(.25,1.,length(fwidth(vLP*240.)));float d=n3(vLP*240.);diffuseColor.rgb*=.95+.05*fb(vLP*5.)*2.+(d-.5)*.2*fd;dN=(vec3(d,n3(vLP*240.+9.),n3(vLP*240.+21.))-.5)*.5*fd;',
    'float d=fb(vLP*13.);diffuseColor.rgb*=.5+1.05*d;dN=(vec3(n3(vLP*17.),n3(vLP*17.+9.),n3(vLP*17.+21.))-.5)*1.7;',
    'float d=fb(vLP*.22);float e=n3(vLP*vec3(3.1,1.,3.1));float fd=1.-smoothstep(.3,1.,length(fwidth(vLP*34.)));float g=n3(vLP*vec3(34.,1.,34.));diffuseColor.rgb*=.86+.26*d+.1*(e-.5)+.34*(g-.5)*fd;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.08,1.01,.9),smoothstep(.4,.75,d));dN=vec3(g-.5,0.,n3(vLP*vec3(34.,1.,34.)+9.)-.5)*.5*fd;',
    'float d=fb(vLP*3.+fb(vLP*6.)*2.);diffuseColor.rgb*=.93+.13*d;dR=(d-.5)*.2;'],
  ok(R) { return R.capabilities.isWebGL2 && (R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float')); },
  std(o, kind = 'wall') {
    const [r, m, dt] = Cine.KIND[kind] || Cine.KIND.wall, t = new THREE.MeshStandardMaterial({ roughness: r, metalness: m, envMapIntensity: V3.mode === 'walk' ? .55 : .8, ...o }); if (kind === 'glow') { t.emissive.set(o.color); t.emissiveIntensity = 3; } if (kind === 'ceil') { t.emissive.set(o.color); t.emissiveIntensity = .3; t.envMapIntensity = .12; }
    return Cine.hook(t, dt);
  },
  glass: () => new THREE.MeshStandardMaterial({ color: '#c4dcdf', transparent: true, opacity: .2, roughness: .03, metalness: .1, envMapIntensity: 1.5, depthWrite: false }),
  /* 地坪：高解析紋理加上接縫凹凸 */
  tex: {},
  floor(kind, col) {
    const key = kind + col; let T = Cine.tex[key];
    if (!T) {
      const N = 1024, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d'); }, x = mk(), b = mk(); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      x.fillStyle = col; x.fillRect(0, 0, N, N); b.fillStyle = '#c0c0c0'; b.fillRect(0, 0, N, N);
      const seam = (X, Y, w, h, a = .4) => { x.fillStyle = `rgba(35,20,8,${a})`; x.fillRect(X, Y, w, h); b.fillStyle = '#202020'; b.fillRect(X, Y, w, h); };
      if (kind === 'wood' || kind === 'deck') for (let i = 0; i < 8; i++) {
        const y = i * 128, off = Math.floor(rnd() * N), cuts = [0, 440 + Math.floor(rnd() * 170), N];
        for (let j = 0; j < 2; j++) for (const wrap of [0, -N]) {
          const X = off + cuts[j] + wrap, W = cuts[j + 1] - cuts[j], s0 = s; x.save(); x.beginPath(); x.rect(X, y, W, 128); x.clip();
          const tone = rnd(); x.fillStyle = tone > .5 ? `rgba(255,240,215,${(tone - .5) * .3})` : `rgba(70,35,10,${(.5 - tone) * .42})`; x.fillRect(X, y, W, 128);
          for (let k = 0; k < 46; k++) { const yy = y + rnd() * 128, a = rnd() * 7, p = rnd() * 6; x.strokeStyle = `rgba(${rnd() > .3 ? '75,40,14' : '255,235,205'},${.03 + rnd() * .11})`; x.lineWidth = .6 + rnd() * 1.8; x.beginPath(); for (let q = 0; q <= W; q += 32) x.lineTo(X + q, yy + Math.sin(q / 170 + p) * a); x.stroke(); }
          x.restore(); if (!wrap) { cuts.s = s; s = s0; } else s = cuts.s; seam(X, y, kind === 'deck' ? 5 : 2, 128, .5);
        }
        seam(0, y, N, kind === 'deck' ? 11 : 2, kind === 'deck' ? .7 : .45);
      } else if (kind === 'carpet' || kind === 'grass') for (let i = 0; i < 42000; i++) { const v = rnd(), X = rnd() * N, Y = rnd() * N; x.fillStyle = v > .5 ? `rgba(255,255,255,${v * .09})` : `rgba(0,0,0,${.16 * v + .03})`; x.fillRect(X, Y, 3, 3); b.fillStyle = v > .5 ? '#e8e8e8' : '#808080'; b.fillRect(X, Y, 3, 3); }
      else {
        for (let i = 0; i < 90; i++) { const X = rnd() * N, Y = rnd() * N, r = 60 + rnd() * 190, a = rnd() * .05; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const g = x.createRadialGradient(X + ox, Y + oy, 0, X + ox, Y + oy, r), c = i % 2 ? '255,255,255' : '90,95,95'; g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(X + ox - r, Y + oy - r, 2 * r, 2 * r); } }
        const n = kind === 'bath' ? 8 : 2, w = N / n; for (let i = 0; i < n; i++) { seam(i * w, 0, kind === 'bath' ? 6 : 4, N, .3); seam(0, i * w, N, kind === 'bath' ? 6 : 4, .3); }
      }
      T = Cine.tex[key] = [x, b].map((c, i) => { const t = new THREE.CanvasTexture(c.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.7, .7); t.anisotropy = 8; if (!i) t.colorSpace = THREE.SRGBColorSpace; return t; });
    }
    return Cine.hook(new THREE.MeshStandardMaterial({ map: T[0], bumpMap: T[1], bumpScale: 1.2, side: 2, roughness: { wood: .4, tile: .22, bath: .2, deck: .68, stone: .7 }[kind] || 1, envMapIntensity: V3.mode === 'walk' ? .5 : .75 }), 0);
  },
  /* 與方塊同形，但邊緣法線圓滑，讓稜線有自然反光 */
  bevel(w, h, d) {
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], r = Math.min(.012, Math.min(w, h, d) * .3);
    for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], e = v.map(t => Math.abs(t) > .4 ? Math.sign(t) : 0), L = Math.hypot(...e); p.setXYZ(i, ...v.map((t, a) => e[a] ? e[a] * H[a] : Math.sign(t) * (H[a] - r))); n.setXYZ(i, ...e.map(t => t / L)); }
    return g;
  },
  leaf(r, d = 5) { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + .09 * Math.sin(x * 7 + y * 4) * Math.sin(y * 8 + z * 3) + .06 * Math.sin(z * 13 + x * 11) * Math.sin(y * 15); p.setXYZ(i, x * k * r, y * k * r, z * k * r); } return g; },

  /* ---------- 天空與光線 ---------- */
  sky() {
    if (Cine.dome) return Cine.dome;
    const m = new THREE.ShaderMaterial({
      side: 1, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, disc: { value: 1 }, cc: { value: new THREE.Color() }, ridge: { value: new THREE.Color() }, cloud: { value: 1 }, star: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,hor,gnd,sunC,sun,cc,ridge;uniform float disc,cloud,star;${Cine.NOISE}
void main(){vec3 n=normalize(d);float h=max(n.y,0.),s=max(dot(n,sun),0.);vec3 c=mix(hor,top,pow(h,.5));c+=sunC*(pow(s,6.)*.22+pow(s,60.)*.5);
vec2 p=n.xz/(h+.16);float f=fb(vec3(p*1.5,2.))+.25*fb(vec3(p*5.,8.));float k=smoothstep(.56,.86,f)*smoothstep(.03,.25,h);c=mix(c,mix(hor,cc*1.25,.65)+sunC*pow(s,5.)*.5,k*cloud*(.8+.2*step(1.,cloud)));
if(star>0.){vec3 g=n*130.,b=floor(g);float e=h3(b);c+=vec3(.8,.9,1.)*step(.988,e)*smoothstep(.32,.0,length(fract(g)-.5))*fract(e*917.)*2.2*(1.-k)*smoothstep(.02,.2,h)*disc;
vec3 x=normalize(cross(sun,vec3(0.,1.,0.))),y=cross(x,sun);vec2 m=vec2(dot(n,x),dot(n,y))/.047;float r=length(m),f2=dot(n,sun)>0.?1.:0.;c+=vec3(.55,.66,1.)*(.5*exp(-r*.75)+.12*exp(-r*.16))*f2;float a=fb(vec3(m*1.6+3.,1.));c=mix(c,vec3(2.3,2.25,2.05)*(.62+.6*smoothstep(.3,.62,a))*(1.-.25*r*r),smoothstep(1.,.965,r)*f2*disc);}
else c+=sunC*smoothstep(.9994,.9998,s)*14.*disc*step(.9,length(sunC));
if(disc>.5){vec2 z=normalize(n.xz+1e-5);float r1=.015+.13*fb(vec3(z*2.6,1.)),r2=.0+.085*fb(vec3(z*5.5,6.)),lo=smoothstep(.0,.075,n.y);vec3 a=mix(hor,ridge,.38+.3*lo),b=mix(hor,ridge*.85,.5+.4*lo);c=mix(c,a,smoothstep(r1+.0015,r1-.0015,n.y));c=mix(c,b,smoothstep(r2+.0015,r2-.0015,n.y));c=mix(c,hor*.95,smoothstep(.012,-.01,n.y));}
else c=mix(c,gnd,smoothstep(.0,-.12,n.y));gl_FragColor=vec4(c,1.);}`
    });
    Cine.dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 32), m); Cine.dome.renderOrder = -5; Cine.dome.frustumCulled = false; Cine.dome.raycast = () => { }; return Cine.dome;
  },
  off() { if (Cine.dome) Cine.dome.visible = false; if (Cine.wood) Cine.wood.g.visible = false; V3.S.environment = null; V3.hemi.intensity = 1.85; },

  /* ---------- 後製 ---------- */
  pass(fs, un) { return new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;\n' + fs }); },
  setup() {
    const V = () => new THREE.Vector2(), Z = 'uniform sampler2D D;uniform vec2 nf;float vz(vec2 u){float z=texture2D(D,u).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}\n';
    Cine.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); Cine.q.frustumCulled = false; Cine.qs = new THREE.Scene(); Cine.qs.add(Cine.q); Cine.qc = new THREE.Camera();
    Cine.ao = Cine.pass(Z + `uniform vec2 T,px;uniform float rad,off;vec3 P(vec2 u){u=(floor(u/px-.25)+.5)*px;float z=vz(u);return vec3((u*2.-1.)*T*z,-z);}
void main(){vec3 p=P(v);if(-p.z-off>110.){gl_FragColor=vec4(1.);return;}
vec3 r=P(v+vec2(px.x,0.))-p,l=p-P(v-vec2(px.x,0.)),t=P(v+vec2(0.,px.y))-p,b=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
float a=6.2831*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),o=0.;vec2 R=min(.5*rad/(-p.z*T),vec2(.16));float bias=.05+.004*(-p.z-off);
for(int i=0;i<16;i++){float k=(float(i)+.5)/16.,g=a+float(i)*2.39996;vec3 s=P(v+vec2(cos(g),sin(g))*R*k)-p;float d2=dot(s,s);o+=max(0.,dot(n,s)/sqrt(d2+1e-6)-bias)*max(0.,1.-d2/(rad*rad));}
gl_FragColor=vec4(vec3(clamp(1.-o/16.*2.9,0.,1.)),1.);}`, { D: null, nf: V(), T: V(), px: V(), rad: .7, off: 0 });
    Cine.blur = Cine.pass(Z + `uniform sampler2D A;uniform vec2 dir;void main(){float z=vz(v),s=0.,w=0.;for(int i=-4;i<=4;i++){vec2 u=v+dir*float(i);float k=exp(-float(i*i)*.09)*max(0.,1.-abs(vz(u)-z)/(.03*z+.03));s+=texture2D(A,u).r*k;w+=k;}gl_FragColor=vec4(vec3(w>0.?s/w:1.),1.);}`, { D: null, A: null, nf: V(), dir: V() });
    const tap = 'uniform sampler2D A;uniform vec2 px;vec3 s(float x,float y){return min(texture2D(A,v+px*vec2(x,y)).rgb,vec3(12.));}\n';
    Cine.down = Cine.pass(tap + `uniform float th;void main(){vec3 c=s(0.,0.)*.25+(s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))*.125+(s(-2.,0.)+s(2.,0.)+s(0.,-2.)+s(0.,2.))*.0625;if(th>0.){float b=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,b);}gl_FragColor=vec4(c,1.);}`, { A: null, px: V(), th: 0 });
    Cine.up = Cine.pass(tap + `void main(){gl_FragColor=vec4((s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))/16.,1.);}`, { A: null, px: V() }); Cine.up.blending = THREE.AdditiveBlending; Cine.up.transparent = true;
    Cine.copy = Cine.pass('uniform sampler2D A;void main(){gl_FragColor=vec4(texture2D(A,v).rgb,1.);}', { A: null });
    Cine.fin = Cine.pass(Z + `uniform sampler2D C,O,B;uniform vec2 res;uniform float focus,free,blurPx,ex;
float coc(float z){return clamp((abs(1.-focus/z)-free)*1.5,0.,1.)*blurPx;}
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){float z=vz(v),r=coc(z);vec3 c=texture2D(C,v).rgb;
if(r>.6){vec3 s=c;float w=1.;for(int i=1;i<28;i++){float k=sqrt(float(i)/27.),g=float(i)*2.39996;vec2 u=v+vec2(cos(g),sin(g))*k*r/res;float rr=coc(vz(u)),a=smoothstep(k*r-1.,k*r+.5,rr);s+=min(texture2D(C,u).rgb,vec3(9.))*a;w+=a;}c=s/w;}
float o=texture2D(O,v).r;c*=mix(vec3(.05,.04,.06),vec3(1.),o);c+=texture2D(B,v).rgb*.16;
c=aces(c*ex/.6);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);
c+=mix(vec3(-.012,.004,.02),vec3(.022,.006,-.022),smoothstep(.12,.75,l))*(1.-abs(l*2.-1.)*.6);c=clamp(mix(c,c*c*(3.-2.*c),.22),0.,1.);
vec2 q=(v-.5)*vec2(min(1.25,res.x/res.y),min(1.25,res.y/res.x))*1.05;c*=1.-.36*smoothstep(.3,1.,length(q));
c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.016;gl_FragColor=vec4(c,1.);}`, { D: null, nf: V(), C: null, O: null, B: null, res: V(), focus: 10, free: .5, blurPx: 4, ex: 1 });
  },
  free() { if (Cine.rt) for (const t of [Cine.rt, Cine.a1, Cine.a2, ...Cine.bl]) { if (t.depthTexture) t.depthTexture.dispose(); t.dispose(); } if (Cine.out) Cine.out.dispose(); Cine.out = Cine.rt = null; Cine.key = ''; },
  size(w, h, touch) {
    const n = w * h, sm = Cine.scale < 1 || n > 14e6 || touch && n > 4e6 ? 0 : n > 5.5e6 || touch ? 2 : 4, key = [w, h, sm].join(); if (Cine.key === key) return; Cine.free(); Cine.key = key;
    const T = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a), Math.max(1, b), { type: THREE.HalfFloatType, depthBuffer: false, ...o }), hw = Math.ceil(w / 2), hh = Math.ceil(h / 2);
    Cine.rt = T(w, h, { depthBuffer: true, samples: sm, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); Cine.a1 = T(hw, hh, { type: THREE.UnsignedByteType }); Cine.a2 = T(hw, hh, { type: THREE.UnsignedByteType });
    Cine.bl = [0, 1, 2, 3, 4].map(i => T(hw >> i, hh >> i));
  },
  go(m, to, set) { for (const k in set) { const u = m.uniforms[k]; if (u.value && u.value.isVector2) u.value.set(...set[k]); else u.value = set[k]; } Cine.q.material = m; V3.R.setRenderTarget(to); V3.R.render(Cine.qs, Cine.qc); },
  render() {
    const { R, S, cam } = V3, b = R.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, Math.floor(b.x * Cine.scale)), h = Math.max(2, Math.floor(b.y * Cine.scale)); if (!Cine.q) Cine.setup(); Cine.size(w, h, matchMedia('(pointer:coarse)').matches);
    Cine.dome.position.copy(cam.position); const fg = Cine.sc.fog, of = V3.mode === 'walk' ? 0 : V3.D; S.fog.near = fg[0] + of; S.fog.far = fg[1] + of; R.setRenderTarget(Cine.rt); R.clear(); if (V3.D > V3.r) Cine.dome.scale.setScalar((V3.D + 60) / 300); R.render(S, cam); Cine.dome.scale.setScalar(1);
    const D = Cine.rt.depthTexture, nf = [cam.near, cam.far], t = Math.tan(cam.fov * Math.PI / 360), walk = V3.mode === 'walk', A = Cine.a1, B = Cine.a2, L = Cine.bl, ac = R.autoClear;
    Cine.go(Cine.ao, A, { D, nf, T: [t * cam.aspect, t], px: [1 / w, 1 / h], rad: walk ? .55 : .8, off: V3.D - V3.r });
    Cine.go(Cine.blur, B, { D, nf, A: A.texture, dir: [1 / A.width, 0] }); Cine.go(Cine.blur, A, { D, nf, A: B.texture, dir: [0, 1 / A.height] });
    let src = Cine.rt; L.forEach((l, i) => { Cine.go(Cine.down, l, { A: src.texture, px: [1 / src.width, 1 / src.height], th: i ? 0 : 1.15 }); src = l; });
    R.autoClear = false; for (let i = L.length - 1; i; i--) Cine.go(Cine.up, L[i - 1], { A: L[i].texture, px: [1 / L[i].width, 1 / L[i].height] }); R.autoClear = ac;
    const keep = Cine.moving && !V3.shooting; if (keep && (!Cine.out || Cine.out.width !== b.x || Cine.out.height !== b.y)) { if (Cine.out) Cine.out.dispose(); Cine.out = new THREE.WebGLRenderTarget(b.x, b.y, { depthBuffer: false }); }
    Cine.go(Cine.fin, keep ? Cine.out : null, { D, nf, C: Cine.rt.texture, O: A.texture, B: L[0].texture, res: [w, h], focus: walk ? 3.6 : V3.D, free: walk ? .75 : .42, blurPx: Cine.scale < 1 ? 0 : h / 1080 * (walk ? 3 : 5), ex: Cine.exposure }); if (keep) Cine.frame(); else Cine.over();
  }
};
