import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import model, { ao as aoURL } from './model.js';
import { tune, STEPS } from './tune.js';
const A = Math.PI * 2 / STEPS, X0 = -1.9, SP = .2, V = (a) => new THREE.Vector3(...a), UP = V([0, 1, 0]);
const C = (h) => new THREE.Color(h);
export class Stage {
  constructor(canvas, low) {
    this.low = low; this.canvas = canvas;
    const r = this.r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
    r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 1, .1, 120);
    this.ptr = { x: 0, y: 0, sx: 0, sy: 0 };
    this.view = { px: 0, py: 8, pz: 22, tx: 0, ty: 3, tz: 0, fov: 24, ap: 0, fx: 0, fy: 1.35, fz: 1, sx: 0, sy: 0 };
    this.s = { lid: 0, drop: 0, ex: 0, floor: 1, night: 0, bed: 0, par: 1 };
    this.tone = { wall: C('#cf2409'), k: 1 }; this.lastWall = C('#000');
    /* studio: a tinted room with softboxes, re-captured for reflections as the colour field changes */
    const E = this.env = new THREE.Scene(), box = (w, h, x, y, z, i, c = '#fff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); E.add(m); return m; };
    this.wall = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: { value: C('#fff') } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 c;void main(){float h=normalize(p).y;gl_FragColor=vec4(c*mix(.06,1.,smoothstep(-.35,.85,h)),1.);}' })); E.add(this.wall);
    this.boxes = [box(9, 5, -4, 11, 5, 5.2, '#fff4e4'), box(3, 11, -13, 4, 2, 4.2, '#fff1dc'), box(2.2, 10, 13, 5, 3, 3.6, '#eaf1ff'), box(12, 1.4, 0, 3.4, 14, 1.6), box(10, 3, 2, 9, -11, 2.6), box(.8, 12, -7, 4, 12, 0), box(1.4, 12, 7.5, 4, 11, 0), box(16, 1.1, 0, 7.2, 13, 0)];
    this.boxBase = this.boxes.map(b => b.material.color.clone());
    this.pm = new THREE.PMREMGenerator(r);
    const L = this.sun = new THREE.DirectionalLight('#fff2df', 2.1); L.position.set(-6, 13, 8); L.castShadow = true; L.shadow.mapSize.setScalar(low ? 1024 : 2048); Object.assign(L.shadow.camera, { left: -8, right: 8, top: 9, bottom: -8, near: 2, far: 34 }); L.shadow.radius = 5; L.shadow.bias = -.0006; L.shadow.normalBias = .02; this.scene.add(L, L.target);
    this.warm = new THREE.PointLight('#ffb05a', 0, 12, 1.6); this.warm.position.set(-3.2, 3, 2.6); this.cool = new THREE.PointLight('#5f86ff', 0, 14, 1.6); this.cool.position.set(3.6, 3, 2.8); this.scene.add(this.warm, this.cool);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .3, color: '#1a0200' })); this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = -.34; this.floor.receiveShadow = true; this.scene.add(this.floor);
    this.rig = new THREE.Group(); this.scene.add(this.rig);
    this.post();
    this.teeth = Array.from({ length: 20 }, () => ({ t: 9, a: 0, lift: 0 })); this.flash = new Float32Array(960); this.lit = new Float32Array(960);
  }
  post() {
    const u = this.u = { c: { value: null }, d: { value: null }, r: { value: new THREE.Vector2() }, ap: { value: 0 }, f: { value: 10 }, n: { value: .1 }, fr: { value: 120 }, N: { value: this.low ? 20 : 36 } };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: u, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 v;uniform sampler2D c,d;uniform vec2 r;uniform float ap,f,n,fr;uniform int N;
      float z(vec2 p){float x=texture2D(d,p).x;return n*fr/(fr-x*(fr-n));}
      float coc(float z){if(z>fr*.98)return 0.;return min(ap*abs(1./f-1./z)*r.y,r.y*.022);}
      vec3 neutral(vec3 x){float m=min(x.r,min(x.g,x.b)),o=m<.08?m-6.25*m*m:.04;x-=o;float p=max(x.r,max(x.g,x.b));if(p<.76)return x;float e=.24,q=1.-e*e/(p+e-.76);x*=q/p;float g=1.-1./(.15*(p-q)+1.);return mix(x,vec3(q),g);}
      void main(){vec4 o=texture2D(c,v);
        if(ap>.001){float zc=z(v),cc=coc(zc);vec4 s=o;float w=1.;float R=r.y*.022;
          for(int i=1;i<40;i++){if(i>=N)break;float k=float(i);float a=k*2.39996,q=sqrt(k/float(N))*R;vec2 p=v+vec2(cos(a),sin(a))*q/r;float zs=z(p),cs=coc(zs);if(zs>zc)cs=min(cs,cc*1.5);float m=smoothstep(q-1.5,q+1.5,cs);s+=texture2D(c,p)*m;w+=m;}
          o=s/w;}
        vec3 x=neutral(max(o.rgb,0.));x=mix(12.92*x,1.055*pow(max(x,1e-5),vec3(1./2.4))-.055,step(.0031308,x));/* premultiplied output: light added over clear pixels needs its own alpha, or real compositors clip it */ float al=clamp(o.a,0.,1.);al=max(al,clamp(max(x.r,max(x.g,x.b)),0.,1.));gl_FragColor=vec4(min(x,vec3(al)),al);}` }));
    this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
  }
  async load(base, onp) {
    onp(.3); await new Promise(r => setTimeout(r, 30)); const bin = atob(model), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); const buf = u8.buffer; onp(.6);
    const g = await new GLTFLoader().parseAsync(buf, '');
    const ao = await new THREE.TextureLoader().loadAsync(aoURL); ao.flipY = false; ao.channel = 0;
    const S = (o) => new THREE.MeshStandardMaterial(o), M = this.M = {
      brass: S({ color: '#f0b04c', metalness: 1, roughness: .2 }), satin: S({ color: '#e3a552', metalness: 1, roughness: .4 }), steel: S({ color: '#dfe2e6', metalness: 1, roughness: .2 }),
      blued: S({ color: '#3157b8', metalness: 1, roughness: .2 }), lacquer: new THREE.MeshPhysicalMaterial({ color: '#d92a0d', roughness: .38, clearcoat: 1, clearcoatRoughness: .06 }), felt: S({ color: '#f4c3b2', roughness: .95 }),
      etch: S({ color: '#4a2a0c', roughness: .6, metalness: .4 }), ivory: new THREE.MeshPhysicalMaterial({ color: '#fbf0dc', roughness: .35, clearcoat: .7, clearcoatRoughness: .15 }), lead: S({ color: '#7d8087', metalness: 1, roughness: .5 })
    };
    /* lathe marks: fine rings along the cylinder axis that fade before they can shimmer */
    M.turned = M.brass.clone(); M.turned.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLx=(modelMatrix*vec4(position,1.)).x;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLx;float hsh(float x){return fract(sin(x*91.7)*437.5);}').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat q=vLx*150.,fw=clamp(1.-fwidth(q)*.8,0.,1.);roughnessFactor+=(mix(hsh(floor(q)),hsh(floor(q)+1.),smoothstep(0.,1.,fract(q)))-.5)*.08*fw;');
    };
    const aod = {}; const N = this.n = {};
    g.scene.traverse(o => {
      N[o.name] = o;
      if (o.isMesh) {
        const m = o.material.name, st = /^(Box|Bed|CombBase)_/.test(o.name); o.castShadow = !/etch|felt/.test(m) && !(o.name === 'Lid_brass'); o.receiveShadow = true;
        if (st) { aod[m] ||= Object.assign(M[m].clone(), { aoMap: ao, aoMapIntensity: m === 'felt' ? .9 : .9 }); o.material = aod[m]; } else o.material = o.name === 'Cylinder_brass' ? M.turned : /^Lid_(felt|brass)/.test(o.name) ? (this.lidM ||= []).push(Object.assign(M[m].clone(), { emissive: M[m].color.clone(), emissiveIntensity: 0 })) && this.lidM.at(-1) : M[m];
      }
    });
    this.lac = [aod.lacquer, M.lacquer]; this.rig.add(g.scene); this.home = {}; for (const k of ['Box', 'Bed', 'CombBase', 'Cylinder', 'Crank', 'Lid']) this.home[k] = N[k].position.clone();
    /* teeth ride with the comb */
    this.T = Array.from({ length: 20 }, (_, i) => N['T' + String(i).padStart(2, '0')]); this.T.forEach(t => N.CombBase.attach(t)); N.Bed.attach(N.CombBase_satin);
    const pg = new THREE.CylinderGeometry(.021, .024, .12, 10); pg.translate(0, .055, 0); this.pinM = S({ color: '#fff0d0', metalness: 1, roughness: .18, emissive: '#ffab45', emissiveIntensity: 0 });
    this.pinMesh = new THREE.InstancedMesh(pg, this.pinM, 960); this.pinMesh.castShadow = true; this.pinMesh.frustumCulled = false; N.Cylinder.add(this.pinMesh);
    /* halos, one per pin, plus stars */
    const hg = new THREE.BufferGeometry(); this.hp = new Float32Array(960 * 3); this.hs = new Float32Array(960); hg.setAttribute('position', new THREE.BufferAttribute(this.hp, 3)); hg.setAttribute('s', new THREE.BufferAttribute(this.hs, 1));
    const pm = (c) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { k: { value: 0 }, h: { value: 900 }, c: { value: C(c) }, t: { value: 0 } }, vertexShader: 'attribute float s;uniform float h;varying float a;void main(){vec4 m=modelViewMatrix*vec4(position,1.);a=s;gl_Position=projectionMatrix*m;gl_PointSize=min(160.,h*.32*(.4+.6*min(s,1.6))/-m.z)*step(.001,s);}', fragmentShader: 'uniform vec3 c;uniform float k;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),3.)*.8+smoothstep(.2,.0,d)*1.6;gl_FragColor=vec4(c*g*a*k,0.);}' });
    this.halo = new THREE.Points(hg, pm('#ff9d3a')); this.halo.frustumCulled = false; N.Cylinder.add(this.halo);
    const sg = new THREE.BufferGeometry(), n = 520, sp = new Float32Array(n * 3), ss = new Float32Array(n); for (let i = 0; i < n; i++) { const a = (Math.random() - .5) * 2.6, y = Math.random() ** 1.5; sp.set([Math.sin(a) * 42, 2 + y * 30, -Math.cos(a) * 42], i * 3); ss[i] = .25 + Math.random() ** 4 * 1.2; }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('s', new THREE.BufferAttribute(ss, 1)); this.stars = new THREE.Points(sg, pm('#bcd0ff')); this.stars.material.uniforms.h.value = 2600; this.stars.frustumCulled = false; this.scene.add(this.stars);
    /* flecks thrown off each pluck */
    this.F = Array.from({ length: 150 }, () => ({ l: 0 })); this.fi = 0; this.fm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .045, .012, 14), M.brass, 150); this.fm.frustumCulled = false; this.scene.add(this.fm);
    this.setPins(); onp(1);
  }
  setPins() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), X = V([1, 0, 0]), p = V([0, 0, 0]), one = V([1, 1, 1]); this.lit.fill(0);
    tune.pins.forEach(([s, t], i) => { const a = -s * A; p.set(X0 + t * SP, Math.sin(a) * 1.0, Math.cos(a) * 1.0); q.setFromAxisAngle(X, Math.PI / 2 - a); m.compose(p, q, one); this.pinMesh.setMatrixAt(i, m); this.hp.set([p.x, p.y * 1.125, p.z * 1.125], i * 3); });
    this.pinMesh.count = tune.pins.length; this.pinMesh.instanceMatrix.needsUpdate = true; this.halo.geometry.setDrawRange(0, tune.pins.length); this.halo.geometry.attributes.position.needsUpdate = true;
  }
  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); const W = Math.round(w * dpr), H = Math.round(h * dpr);
    this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    this.u.c.value = this.rt.texture; this.u.d.value = this.rt.depthTexture; this.u.r.value.set(W, H); this.cam.aspect = w / h; if (this.halo) this.halo.material.uniforms.h.value = H;
  }
  pluck(t, i = -1, v = 1) {
    const k = this.teeth[t]; k.t = 0; k.a = .05 * v; if (i >= 0) { this.flash[i] = 1; this.lit[i] = 1; }
    const n = this.low ? 2 : 4, o = this.n?.CombBase?.position; if (!o) return;
    for (let j = 0; j < n; j++) { const f = this.F[this.fi++ % this.F.length]; f.l = 1; f.p = V([X0 + t * SP + (Math.random() - .5) * .1, 1.5 + o.y, 1.08 + o.z]); f.v = V([(Math.random() - .5) * 1.6, 2.6 + Math.random() * 2.2, .5 + Math.random() * 1.6]); f.r = Math.random() * 6; f.w = 6 + Math.random() * 14; f.ax = V([Math.random() - .5, Math.random() - .5, Math.random() - .5]).normalize(); f.s = .5 + Math.random() * .9; }
  }
  captureEnv(force) {
    const w = this.tone.wall, l = this.lastWall, d = Math.abs(w.r - l.r) + Math.abs(w.g - l.g) + Math.abs(w.b - l.b) + Math.abs(this.s.night - (this.lastN || 0)); if (d < .05 && !force) return; l.copy(w); this.lastN = this.s.night;
    const n = this.s.night; this.wall.material.uniforms.c.value.copy(w).lerp(C('#fff0dc'), .55 * (1 - n)).multiplyScalar(.75 - .25 * n);
    this.boxes.forEach((b, i) => { b.material.color.copy(this.boxBase[i]).multiplyScalar(1 - n * ([.93, .55, .5, .9, .8][i] || 0)); if (n) { if (i === 1) b.material.color.multiply(C('#ffffff').lerp(C('#ffb35c'), n)); if (i === 2) b.material.color.multiply(C('#ffffff').lerp(C('#7f9dff'), n)); } });
    const t = this.pm.fromScene(this.env, .025); this.envT?.dispose(); this.envT = t; this.scene.environment = t.texture;
  }
  /* pos is the beat under the comb; the whole mechanism is a function of it */
  pose(pos, dt, time) {
    const N = this.n, s = this.s, H = this.home, lerp = THREE.MathUtils.lerp; if (!N) return;
    N.Cylinder.rotation.x = -pos * A; N.Crank.rotation.x = pos * A * 6;
    const e = (d) => { const x = Math.min(1, Math.max(0, (s.ex * 1.3 - d) / 1)); return x * x * (3 - 2 * x); };
    N.Box.visible = s.drop < .995; N.Bed.visible = s.bed < .995; N.Box.position.y = H.Box.y - s.drop * 22 - e(0) * 2.9; N.Lid.position.y = H.Lid.y + e(.1) * 6.9; N.Lid.position.z = H.Lid.z + e(.1) * .4; N.Lid.rotation.x = -s.lid * THREE.MathUtils.degToRad(127) * (1 - e(.0) * .5);
    N.Bed.position.y = H.Bed.y - e(.25) * .9 - s.bed * 12; N.CombBase.position.y = H.CombBase.y + e(.2) * .9; N.CombBase.position.z = H.CombBase.z + e(.2) * .6; N.Cylinder.position.y = H.Cylinder.y + e(.05) * 2.9; N.Crank.position.x = H.Crank.x + e(.15) * 1.0; N.Crank.position.y = H.Crank.y + e(.15) * 2.9;
    for (const m of this.lidM) m.emissiveIntensity = s.ex * (m.metalness ? .75 : .3);
    this.floor.material.opacity = .34 * s.floor;
    const dir = this.dir || 1;
    for (let t = 0; t < 20; t++) { const k = this.teeth[t]; k.t += dt; k.lift = 0; }
    const b0 = Math.floor(pos); for (let o = 0; o <= 1; o++) { const st = ((b0 + o) % STEPS + STEPS) % STEPS, d = dir > 0 ? (b0 + o) - pos : pos - (b0 + o); if (d > 0 && d < .42) for (const { t } of tune.bySteps[st]) this.teeth[t].lift = (1 - d / .42) * .05; }
    this.T.forEach((o, t) => { const k = this.teeth[t]; o.rotation.x = k.lift + k.a * Math.cos(k.t * (55 + t * 3)) * Math.exp(-k.t * (3.2 + t * .12)); });
    let hd = false; const n = tune.pins.length; for (let i = 0; i < n; i++) { this.flash[i] *= Math.exp(-dt * 2.2); this.hs[i] = s.night > .01 ? this.lit[i] * (.34 + .05 * Math.sin(time * 2 + i * 1.7)) + this.flash[i] * 1.3 : this.flash[i] * .5; } this.halo.geometry.attributes.s.needsUpdate = true;
    this.halo.material.uniforms.k.value = .25 + s.night * .85; this.stars.material.uniforms.k.value = s.night * .75; this.stars.visible = s.night > .01; this.pinM.emissiveIntensity = s.night * .5;
    this.sun.intensity = lerp(2.1, .12, s.night); this.warm.intensity = s.night * 26; this.cool.intensity = s.night * 30;
    const m = this._m ||= new THREE.Matrix4(), q = this._q ||= new THREE.Quaternion(), sc = this._s ||= V([0, 0, 0]);
    this.F.forEach((f, i) => { if (f.l > 0) { f.l -= dt * .62; f.v.y -= dt * 5.4; f.p.addScaledVector(f.v, dt); f.r += f.w * dt; q.setFromAxisAngle(f.ax, f.r); sc.setScalar(f.s * Math.min(1, Math.max(0, f.l) * 3)); m.compose(f.p, q, sc); } else m.makeScale(0, 0, 0); this.fm.setMatrixAt(i, m); }); this.fm.instanceMatrix.needsUpdate = true;
  }
  render(dt) {
    const v = this.view, c = this.cam, p = this.ptr; p.sx += (p.x - p.sx) * Math.min(1, dt * 4); p.sy += (p.y - p.sy) * Math.min(1, dt * 4);
    const a = p.sx * .09 * this.s.par, b = p.sy * .05 * this.s.par, dx = v.px - v.tx, dz = v.pz - v.tz, R = Math.hypot(dx, dz);
    c.position.set(v.tx + dx * Math.cos(a) + dz * Math.sin(a), v.py + b * R * .7, v.tz - dx * Math.sin(a) + dz * Math.cos(a)); c.up.copy(UP); c.lookAt(v.tx, v.ty, v.tz);
    c.fov = v.fov; c.setViewOffset(this.w, this.h, -v.sx * this.w, -v.sy * this.h, this.w, this.h); c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.u.ap.value = v.ap; const f = this._f ||= V([0, 0, 0]); f.set(v.fx, v.fy, v.fz).applyMatrix4(c.matrixWorldInverse); this.u.f.value = Math.max(.3, -f.z);
    this.captureEnv(); const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, c); r.setRenderTarget(null); r.render(this.qs, this.qc);
  }
  project(x, y, z) { const p = V([x, y, z]).project(this.cam); return [(p.x * .5 + .5) * this.w, (-p.y * .5 + .5) * this.h]; }
  toothAt(cx, cy) {
    const rc = this._rc ||= new THREE.Raycaster(); rc.setFromCamera({ x: cx / this.w * 2 - 1, y: -(cy / this.h) * 2 + 1 }, this.cam); const o = this.n.CombBase.position, y = 1.43 + o.y, t = (y - rc.ray.origin.y) / rc.ray.direction.y; if (t < 0) return -1;
    const h = rc.ray.at(t, V([0, 0, 0])); if (h.z < .95 + o.z || h.z > 2.75 + o.z) return -1; const i = Math.round((h.x - X0) / SP); return i >= 0 && i < 20 ? i : -1;
  }
}
