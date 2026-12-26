/* 屋外風景：8 種天氣與季節。每次進入立體時隨機換一種，輪完 8 種才會重複。
   top/hor 天空、sun 光色、si 光強度、hemi 環境亮度、fog 起訖距離、lamp 室內燈光、leaf 樹葉色（有值才染色）、lit 落在地上的顏色與密度 */
const SCENES = {
  sunny: { n: '晴天', cloud: .75, cc: '#ffffff', hemi: .28, fog: [30, 165], ridge: '#7d95a0', ex: 1 },
  dusk: { n: '黃昏彩霞', el: .2, top: '#33457c', hor: '#ff9c5e', gnd: '#6b5040', sun: '#ff7a38', si: 4.8, cloud: 1, cc: '#ff9a86', hemi: .3, fog: [25, 150], ridge: '#5b4a6b', lamp: .55, ex: 1.15 },
  rain: { n: '下雨天', top: '#596770', hor: '#96a3a8', gnd: '#4d554c', sun: '#d5e0e6', si: .7, cloud: 1, cc: '#79868c', hemi: 1.15, fog: [6, 95], ridge: '#66757b', wet: 1, lamp: .7, ex: 1.05, fx: 'rain', grass: '#6b8460' },
  moon: { n: '月圓夜', top: '#07102a', hor: '#2b3d66', gnd: '#10151f', sun: '#9fbcff', si: 2.6, back: 1, cloud: .35, cc: '#42557f', hemi: .34, fog: [20, 150], ridge: '#0c1428', star: 1, lamp: 1.25, ex: 1.15 },
  snow: { n: '下雪', top: '#8c9caf', hor: '#d3dce4', gnd: '#aab4be', sun: '#fff4e6', si: 1.7, cloud: .8, cc: '#dfe6ec', hemi: .55, fog: [10, 120], ridge: '#b4c1cd', snow: 1, lamp: .55, ex: .88, fx: 'snow' },
  maple: { n: '飄楓葉', top: '#4f86b8', hor: '#f3d3a2', gnd: '#80684c', sun: '#ffc583', si: 4.6, cloud: .6, cc: '#fff0dc', hemi: .3, fog: [30, 160], ridge: '#a8745a', leaf: ['#c22d10', '#e88a18'], lit: ['#cf4a16', .5], fx: 'maple', grass: '#8f8f5c', ex: 1 },
  sakura: { n: '飄櫻花', top: '#74aadb', hor: '#f8e0e8', gnd: '#8f8a78', sun: '#fff0e6', si: 4.1, cloud: .7, cc: '#ffffff', hemi: .4, fog: [30, 160], ridge: '#b9a5bd', leaf: ['#f3a3bd', '#ffdbe6'], lit: ['#ffc4d6', .5], fx: 'sakura', grass: '#84a06a', ex: .95 },
  fog: { n: '晨霧', el: .4, top: '#a3b3bb', hor: '#dfddd2', gnd: '#83867a', sun: '#ffe3b8', si: 2.3, cloud: .4, cc: '#eceae2', hemi: .6, fog: [-3, 52], ridge: '#a9b4b4', lamp: .35, ex: .95, grass: '#7c9070' }
};
Object.defineProperties(Cine, Object.getOwnPropertyDescriptors({
  pick: '', now: 'sunny', // pick：使用者指定的風景，空字串為隨機
  get sc() { return SCENES[Cine.now]; },
  roll() {
    if (SCENES[Cine.pick]) { Cine.now = Cine.pick; return; }
    let bag = []; try { bag = JSON.parse(localStorage.getItem('zhutu.bag')) || []; } catch (e) { } bag = Array.isArray(bag) ? bag.filter(k => SCENES[k]) : [];
    if (!bag.length) { bag = Object.keys(SCENES); for (let i = bag.length - 1; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag[bag.length - 1] === Cine.now) bag.unshift(bag.pop()); }
    Cine.now = bag.pop(); try { localStorage.setItem('zhutu.bag', JSON.stringify(bag)); } catch (e) { }
  },
  setPick(k) { Cine.pick = SCENES[k] ? k : ''; try { localStorage.setItem('zhutu.scene', Cine.pick); } catch (e) { } Cine.roll(); },

  /* 所有材質共用：積雪、潮濕、落葉、室內燈光 */
  U: { snow: { value: 0 }, wet: { value: 0 }, lamp: { value: 0 }, lit: { value: 0 }, litC: { value: new THREE.Color() }, lfA: { value: 0 }, lf1: { value: new THREE.Color() }, lf2: { value: new THREE.Color() }, bx: { value: new THREE.Vector4() }, cv: { value: new THREE.Vector4() }, topY: { value: 0 } },
  hook(t, dt) {
    t.customProgramCacheKey = () => 'cine' + dt;
    t.onBeforeCompile = s => {
      Object.assign(s.uniforms, Cine.U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP,vLN,vWP,vWN;').replace('#include <begin_vertex>', `#include <begin_vertex>
vLP=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vLN=normal;mat4 wm=modelMatrix;
#ifdef USE_INSTANCING
wm=modelMatrix*instanceMatrix;
#endif
vWP=(wm*vec4(position,1.)).xyz;vWN=normalize(mat3(wm)*(normal/max(vec3(dot(wm[0].xyz,wm[0].xyz),dot(wm[1].xyz,wm[1].xyz),dot(wm[2].xyz,wm[2].xyz)),1e-6)));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLP,vLN,vWP,vWN;uniform float snow,wet,lamp,lit,lfA,topY;uniform vec3 litC,lf1,lf2;uniform vec4 bx,cv;
float inb(vec4 b,float m,vec2 o){vec2 a=vWP.xz+o-b.xy,c=b.zw-vWP.xz-o;return smoothstep(m,m+.03,min(min(a.x,a.y),min(c.x,c.y)))*step(vWP.y,topY-.012)*step(-.03,vWP.y);}\n` + Cine.NOISE)
        .replace('#include <color_fragment>', `#include <color_fragment>
float dR=0.;vec3 dN=vec3(0.);{${Cine.DETAIL[dt]}}
float oUp=normalize(vWN).y*(gl_FrontFacing?1.:-1.),oOut=1.-inb(cv,-.06,vec2(0.));
${dt === 4 ? 'if(lfA>0.){float t=n3(vWP*.35)*.7+n3(vWP*4.)*.3;float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,mix(lf1,lf2,smoothstep(.25,.75,t))*(.55+1.6*l),lfA*oOut*smoothstep(1.,1.5,vWP.y));}' : ''}
${dt === 5 ? 'if(lit>0.){float u=smoothstep(.3,.72,fb(vec3(vWP.xz*.4,2.)));vec2 w=vWP.xz*3.6;float f=1.-smoothstep(.35,1.1,length(fwidth(w)));vec3 c0=diffuseColor.rgb;for(int i=0;i<4;i++){w=mat2(.74,.67,-.67,.74)*w*1.07+vec2(3.7,8.3);vec2 b=floor(w),q=fract(w)-.5;float e=h3(vec3(b+41.5,3.3+float(i))),e2=h3(vec3(b+17.5,9.1+float(i)));q-=(vec2(e,e2)-.5)*.62;float an=e*37.;q=mat2(cos(an),sin(an),-sin(an),cos(an))*q;diffuseColor.rgb=mix(diffuseColor.rgb,litC*(.5+.85*fract(e*7.7)),(1.-smoothstep(.13,.19,length(q*vec2(1.,1.8))))*step(fract(e2*5.3),.12+.7*u));}diffuseColor.rgb=mix(mix(c0,litC*.9,.36*u),diffuseColor.rgb,f);}' : ''}
if(wet>0.){float w=wet*oOut*smoothstep(.3,.8,oUp);diffuseColor.rgb*=1.-.4*w;dR-=w*(${dt === 5 ? '.35+.5*smoothstep(.5,.68,fb(vWP*vec3(.5,1.,.5)))' : '.3'});}
if(snow>0.){float sn=snow*oOut*smoothstep(.3,.62,oUp+(fb(vWP*3.)-.5)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9)*(.93+.12*fb(vWP*1.3)),sn);dR+=sn*.5;dN*=1.-.7*sn;}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+dR,.05,1.);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-snow*oOut*smoothstep(.3,.6,oUp);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+dN);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(lamp>0.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.36)*lamp*inb(bx,.0,normalize(vWN).xz*(gl_FrontFacing?.3:-.3))*(.6+.4*max(oUp,0.))*(.4+1.1*exp(-dot(fract(vWP.xz/3.2)-.5,fract(vWP.xz/3.2)-.5)*7.));');
    };
    return t;
  },

  /* 四周樹林 */
  woods() {
    const b = V3.box0, cx = (b.x0 + b.x1) / 200, cz = (b.y0 + b.y1) / 200, D = Math.max(b.x1 - b.x0, b.y1 - b.y0) / 100, key = [cx, cz, D].map(v => v.toFixed(1)).join(), R0 = D * 1.25 + 13; if (Cine.wood && Cine.wood.key === key) { Cine.wood.g.visible = true; return; }
    if (!Cine.wood) {
      const blob = (r, x, y, z, s) => { const m = new THREE.Mesh(Cine.leaf(r, 3)); m.position.set(x, y, z); m.scale.y = s; return m; }, tr = new THREE.Mesh(new THREE.CylinderGeometry(.1, .2, 3, 7)); tr.position.y = 1.4; const N = 64, g = new THREE.Group();
      const mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, N); m.frustumCulled = false; g.add(m); return m; };
      Cine.wood = { g, N, m: [mk(V3.merge([blob(1.7, 0, 3.7, 0, .95), blob(1.25, .85, 4.7, .35, .9), blob(1.15, -.75, 4.9, -.4, 1), blob(1, .1, 5.7, .1, 1)]), Cine.std({ color: '#5a7f45' }, 'leaf')), mk(V3.merge([tr]), Cine.std({ color: '#6b4d36' }, 'wall')), mk(new THREE.CircleGeometry(2.6, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0b1408', transparent: true, opacity: .3, depthWrite: false }))] };
      V3.S.add(g);
    }
    Cine.wood.key = key; Cine.wood.g.visible = true; let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < Cine.wood.N; i++) { const a = i * 2.39996 + rnd() * .5, r = R0 + Math.pow(rnd(), 1.4) * 55, k = .8 + rnd() * .75, p = new THREE.Vector3(cx + Math.cos(a) * r, -.17, cz + Math.sin(a) * r); q.setFromAxisAngle(Y, rnd() * 6.28); M.compose(p, q, new THREE.Vector3(k, k * (.9 + rnd() * .3), k)); Cine.wood.m[0].setMatrixAt(i, M); Cine.wood.m[1].setMatrixAt(i, M); p.y = -.155; M.compose(p, q, new THREE.Vector3(k, 1, k)); Cine.wood.m[2].setMatrixAt(i, M); }
    for (const m of Cine.wood.m) m.instanceMatrix.needsUpdate = true;
  },

  light(el) {
    const sc = Cine.sc, S = V3.S, sun = V3.sun, U = Cine.U, dome = Cine.sky(), u = dome.material.uniforms, k = Math.max(0, Math.min(1, (1 - el) * 1.15 - .1)), mix = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), k), C = c => new THREE.Color(c), T = sun.target.position;
    if (sc.el) sun.position.y = sc.el * 40; if (sc.back) { sun.position.x = 2 * T.x - sun.position.x; sun.position.z = T.z - 24; sun.position.y = Math.max(14, sun.position.y); }
    const hor = sc.hor ? C(sc.hor) : mix('#d3e2ea', '#f3bd8b'); sun.color.copy(sc.sun ? C(sc.sun) : mix('#fff0d8', '#ff9448')); sun.intensity = sc.si || 4.2 + el * 1.1; V3.hemi.intensity = sc.hemi;
    u.top.value.copy(sc.top ? C(sc.top) : mix('#3f78b3', '#46688f')); u.hor.value.copy(hor); u.gnd.value.copy(sc.gnd ? C(sc.gnd) : mix('#77785f', '#80684c')); u.sunC.value.copy(sun.color).multiplyScalar(Math.min(1, sun.intensity / 4)); u.sun.value.copy(sun.position).sub(T).normalize(); if (sc.back) { u.sun.value.y = 0; u.sun.value.normalize().setY(.135).normalize(); } // 月亮畫低一點，容易入鏡
    u.cc.value.set(sc.cc); u.cloud.value = sc.cloud; u.star.value = sc.star || 0; u.ridge.value.set(sc.ridge);
    S.background = null; if (dome.parent !== S) S.add(dome); dome.visible = true; S.fog = new THREE.Fog(hor.clone().multiplyScalar(.95), 30, 165); Cine.exposure = (V3.mode === 'walk' ? 1.2 : .92) * sc.ex;
    const b = V3.box0, f = V3.doc.floors[!V3.all && V3.mode !== 'walk' && V3.doc.floors.length > 1 ? V3.fi : 0], bd = G.wallBox(f, G.solid) || b, r = V3.doc.roof, cv = r.type !== 'none' && r.cover ? b : bd, V = q => [q.x0 / 100, q.y0 / 100, q.x1 / 100, q.y1 / 100];
    U.bx.value.set(...V(bd)); U.cv.value.set(...V(cv)); U.topY.value = V3.H; U.snow.value = sc.snow || 0; U.wet.value = sc.wet || 0; U.lamp.value = sc.lamp || 0; U.lfA.value = sc.leaf ? 1 : 0; if (sc.leaf) { U.lf1.value.set(sc.leaf[0]); U.lf2.value.set(sc.leaf[1]); } U.lit.value = sc.lit ? sc.lit[1] : 0; if (sc.lit) U.litC.value.set(sc.lit[0]);
    V3.gnd.material.color.set(sc.grass || '#7f9468'); Cine.woods(); const key = Cine.now + V3.hour;
    if (Cine.envKey !== key) { // 風景或時間改變才重算環境反射
      Cine.pm ||= new THREE.PMREMGenerator(V3.R); const E = new THREE.Scene(), at = dome.position.clone(); dome.position.set(0, 0, 0); u.disc.value = 0; E.add(dome); const t = Cine.pm.fromScene(E, .03, 1, 1000); u.disc.value = 1; S.add(dome); dome.position.copy(at); if (Cine.env) Cine.env.dispose(); Cine.env = t; Cine.envKey = key;
    }
    S.environment = Cine.env.texture;
  },

  /* ---------- 飄落物：雨、雪、楓葉、櫻花 ---------- */
  FX: { rain: { n: 2600, v: [.9, -9.5, .3], s: [.012, .5], c: ['#c9d8e0', '#eef5f8'], a: .42, k: 0, w: 0 }, snow: { n: 2400, v: [.35, -.95, .15], s: [.05, .05], c: ['#ffffff', '#eef4fb'], a: .92, k: 1, w: .35 }, maple: { n: 700, v: [.75, -.8, .2], s: [.17, .17], c: ['#d22f0c', '#f39a1c'], a: 1, k: 2, w: .7 }, sakura: { n: 1700, v: [.6, -.6, .2], s: [.1, .1], c: ['#ffb3c9', '#fff0f4'], a: .96, k: 3, w: .6 } },
  parts() {
    const N = 2600, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), sd = new Float32Array(N * 4); let s = 5; for (let i = 0; i < N * 4; i++) sd[i] = (s = s * 16807 % 2147483647) / 2147483647; g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('sd', new THREE.InstancedBufferAttribute(sd, 4));
    const V = () => new THREE.Vector3(), m = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: 2, uniforms: Object.fromEntries(Object.entries({ D: null, nf: new THREE.Vector2(), res: new THREE.Vector2(), t: 0, c: V(), b: V(), vel: V(), size: new THREE.Vector2(), pix: .001, kind: 0, sway: 0, c1: new THREE.Color(), c2: new THREE.Color(), al: 1, bx: null, topY: 0 }).map(([k, v]) => [k, { value: v }])),
      vertexShader: `attribute vec4 sd;uniform float t,pix,kind,sway,topY;uniform vec3 c,b,vel;uniform vec2 size;uniform vec4 bx;varying vec2 q;varying float dist,al2,mixc;
void main(){q=position.xy;mixc=fract(sd.w*7.3);vec3 p=sd.xyz*b+vel*t*(.75+.5*sd.w);p.x+=sway*sin(t*(.5+sd.w)+sd.y*40.);p.z+=sway*cos(t*(.4+sd.w)+sd.x*40.);p=mod(p-c+b*.5,b)+c-b*.5;
bool hid=p.x>bx.x&&p.x<bx.z&&p.z>bx.y&&p.z<bx.w&&p.y<topY;vec4 mv=viewMatrix*vec4(p,1.);dist=-mv.z;if(hid||dist<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
if(kind<.5){vec3 d=(viewMatrix*vec4(normalize(vel),0.)).xyz;vec2 a=normalize(d.xy+vec2(1e-4,0.));float w=max(size.x,dist*pix*1.3);al2=clamp(size.x/w*1.6,.3,1.);mv.xyz+=d*position.y*size.y;mv.xy+=vec2(-a.y,a.x)*position.x*w;}
else{float s=max(size.x*(.65+.7*sd.w),dist*pix*2.6),r=t*(sd.x-.5)*3.+sd.y*6.28,f=kind>1.5?.3+.7*abs(cos(t*(1.+sd.z*1.6)+sd.x*9.)):1.;al2=1.;vec2 o=vec2(position.x*f,position.y)*s;mv.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*o;}
gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform sampler2D D;uniform vec2 nf,res;uniform vec3 c1,c2;uniform float al,kind;varying vec2 q;varying float dist,al2,mixc;
void main(){float z=texture2D(D,gl_FragCoord.xy/res).r*2.-1.;if(2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x))<dist)discard;vec2 p=q*2.;float r=length(p),a=1.;vec3 c=mix(c1,c2,mixc);
if(kind<.5)a=(1.-abs(p.x)*.7)*smoothstep(1.,.4,abs(p.y));else if(kind<1.5)a=smoothstep(1.,.35,r);
else if(kind<2.5){float g=atan(p.x,p.y),e=.3+.66*pow(abs(cos(g*2.5)),1.3)*(.82+.18*cos(g));a=1.-smoothstep(e-.08,e+.08,r);a=max(a,step(abs(p.x),.06)*step(p.y,0.)*step(-.95,p.y));c*=.78+.3*smoothstep(.0,.14,abs(sin(g*2.5)));}
else{p.y+=.1;float w=.62*sqrt(max(0.,1.-p.y*p.y))*(.75+.3*p.y);a=1.-smoothstep(w-.1,w+.08,abs(p.x));a*=1.-smoothstep(.0,.12,p.y-.62-abs(p.x)*.9);c*=.88+.14*(p.y*.5+.5);}
a*=al*al2*smoothstep(.5,1.3,dist);if(a<.02)discard;gl_FragColor=vec4(c,a);}`
    });
    Cine.fxm = new THREE.Mesh(g, m); Cine.fxm.frustumCulled = false; Cine.fxs = new THREE.Scene(); Cine.fxs.add(Cine.fxm);
  },
  still: matchMedia('(prefers-reduced-motion:reduce)').matches,
  get moving() { return Cine.on && !!Cine.sc.fx && !Cine.still && !!Cine.rt; },
  /* 房屋畫面沒變時只重疊一次飄落物，不必整個重算 */
  over() {
    const { R, cam } = V3, f = Cine.FX[Cine.sc.fx]; if (!f) return; if (!Cine.fxm) Cine.parts(); const u = Cine.fxm.material.uniforms, walk = V3.mode === 'walk', w = R.getDrawingBufferSize(new THREE.Vector2());
    const S = walk ? [26, 10, 26] : [Math.max(34, V3.r * 2), Math.max(16, V3.r * .95), Math.max(34, V3.r * 2)], cs = Math.cos(cam.rotation.y); u.D.value = Cine.rt.depthTexture; u.nf.value.set(cam.near, cam.far); u.res.value.copy(w); u.t.value = Cine.still ? 20 : performance.now() / 1000 % 3600; u.b.value.set(...S);
    if (walk) u.c.value.set(cam.position.x, V3.y + 4.6, cam.position.z); else u.c.value.set(V3.tx, S[1] / 2 - .17, V3.tz); u.vel.value.set(...f.v); u.size.value.set(...f.s); u.pix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / V3.el.clientHeight; u.kind.value = f.k; u.sway.value = f.w; u.c1.value.set(f.c[0]).convertLinearToSRGB(); u.c2.value.set(f.c[1]).convertLinearToSRGB(); u.al.value = f.a; u.bx.value = Cine.U.cv.value; u.topY.value = V3.H + .3;
    Cine.fxm.geometry.instanceCount = f.n; const ac = R.autoClear; R.autoClear = false; R.setRenderTarget(null); R.render(Cine.fxs, cam); R.autoClear = ac;
  },
  frame() { if (!Cine.out) return; Cine.go(Cine.copy, null, { A: Cine.out.texture }); Cine.over(); }
}));
