(function () {
'use strict';
const $ = id => document.getElementById(id);
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (isTouch) document.body.classList.add('touch');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

/* ---------- save ---------- */
const SAVE = Object.assign({ coins: 0, cars: ['volt'], car: 'volt', paint: 0, glow: 'none', glows: ['none'], best: {}, bestLap: {}, wins: 0, track: 'neon', mode: 'race' }, JSON.parse(localStorage.getItem('boltrush') || '{}'));
SAVE.set = Object.assign({ vol: 1, cam: 1, units: 'kmh', tsize: 1, sens: 1, mini: true }, SAVE.set || {});
const save = () => { try { localStorage.setItem('boltrush', JSON.stringify(SAVE)); } catch (e) {} try { cloudSoon(); } catch (e) {} };

/* ---------- data ---------- */
const CARS = {
  volt:    { n: 'Volt GT',    d: 'Balanced all-rounder',   price: 0,    top: 58, acc: 26, grip: 7.5, turn: 2.3, drift: 1.0, w: 1.9, l: 4.2 },
  sparrow: { n: 'Sparrow',    d: 'Light, quick off the line', price: 800,  top: 55, acc: 32, grip: 8.5, turn: 2.6, drift: 0.9, w: 1.7, l: 3.7 },
  drift:   { n: 'Drift King', d: 'Slides forever, huge nitro', price: 1500, top: 57, acc: 25, grip: 5.5, turn: 2.5, drift: 1.6, w: 1.9, l: 4.3 },
  brute:   { n: 'Brute',      d: 'Highest top speed, heavy',  price: 2500, top: 64, acc: 22, grip: 7.0, turn: 2.0, drift: 1.0, w: 2.1, l: 4.6 },
};
const PAINTS = [0xffd23f, 0xff4f6d, 0x3ae0ff, 0x6aff7a, 0xb06aff, 0xff8a2a, 0xf2efe8, 0x22242c, 0x00b894, 0xd63031, 0x0984e3, 0xfd79a8, 0x6c5ce7, 0x8e5a3c, 0xb2bec3, 0x1e3a2a];
// underglow: a neon light under your car. Bought with coins, or ⏱ earned free by playing (seconds)
const GLOWS = { none: { n: 'None', c: 0, p: 0 }, cyan: { n: 'Cyan', c: 0x3ae0ff, p: 600 }, pink: { n: 'Hot pink', c: 0xff3ad0, p: 600 }, lime: { n: 'Lime', c: 0x9dff3a, p: 800 },
  red: { n: 'Red', c: 0xff2a2a, p: 900 }, purple: { n: 'Purple', c: 0x8a5aff, p: 1200 }, white: { n: 'White', c: 0xf4f8ff, p: 1500 },
  fire: { n: 'Fire', c: 0xff7a1a, play: 1800 }, ocean: { n: 'Deep ocean', c: 0x1a6aff, play: 7200 }, toxic: { n: 'Toxic', c: 0x3aff8a, play: 18000 }, gold: { n: 'Gold', c: 0xffc93c, play: 43200 },
  // 🎄 free during the Christmas event, yours to keep
  xmas: { n: 'Candy Cane 🎄', c: 0xff2a3a, c2: 0x3aff6a, xmas: true },
  ny27: { n: '2027 Gold 🎆', c: 0xffc93c, c2: 0xfff2c0, ny: true } };
const TRACKS = {
  neon:   { n: 'Neon Harbor', d: 'City at night', sky: 0x0a0c18, fog: 0x0e1022, ground: 0x15171f, light: 0.55, sun: 0.5, road: '#26283a', edge: 0x3ae0ff, scen: 'city',
            pts: [[0,0],[120,10],[200,60],[230,150],[180,230],[90,250],[30,200],[-20,140],[-110,170],[-200,120],[-210,30],[-150,-40],[-60,-30]] },
  canyon: { n: 'Dust Canyon', d: 'Desert at sunset', sky: 0xffb070, fog: 0xe0a070, ground: 0xc8894a, light: 1.0, sun: 1.5, road: '#4a3c32', edge: 0xff8a2a, scen: 'desert',
            pts: [[0,0],[90,-30],[170,10],[200,90],[150,150],[60,130],[0,190],[-90,220],[-170,160],[-160,70],[-230,0],[-200,-90],[-110,-100],[-40,-60]] },
  docks:  { n: 'Sunset Docks', d: 'Harbor jump at golden hour', sky: 0xffa45a, fog: 0xf2b88a, ground: 0x6c7078, light: 1.0, sun: 1.45, road: '#34363e', edge: 0xffc93c, scen: 'docks', bigJump: true,
            pts: [[0,0],[130,-20],[230,10],[250,100],[180,150],[210,230],[110,270],[10,225],[-80,250],[-170,190],[-150,100],[-225,40],[-175,-50],[-75,-45]] },
  frost:  { n: 'Frost Peak', d: 'Snowy mountain pass', sky: 0xbcd0e6, fog: 0xd6e2ee, ground: 0xe8eef4, light: 1.0, sun: 1.3, road: '#3a3e46', edge: 0xff4f6d, scen: 'snow', hills: true,
            pts: [[0,0],[110,20],[190,-30],[260,20],[250,120],[170,170],[120,110],[40,150],[-40,220],[-140,190],[-150,100],[-90,60],[-170,-10],[-120,-80],[-30,-60]] },
  jungle: { n: 'Jungle Ruins', d: 'Ancient temple in the rainforest', sky: 0x7fc4a8, fog: 0x9fd0b0, ground: 0x3e6a32, light: 0.95, sun: 1.25, road: '#4a4438', edge: 0x6aff7a, scen: 'jungle', hills: true,
            pts: [[0,0],[110,-25],[210,0],[270,80],[240,170],[160,190],[110,260],[20,280],[-70,240],[-120,160],[-210,150],[-250,70],[-200,-10],[-100,-30]] },
};
const MODES = { race: { n: 'Race', d: '7 rivals · 3 laps' }, elim: { n: 'Elimination', d: 'Last place is out every 20s' }, trial: { n: 'Time Trial', d: 'Solo · race your 👻 ghost' }, tut: { n: 'Tutorial', d: 'Learn the moves · ◎ 250' } };
const RIVALS = ['Blaze', 'Nova', 'Jinx', 'Rook', 'Vex', 'Kira', 'Dash', 'Moss', 'Echo', 'Zed'];
const LAPS = 3, HALFW = 7.5;

/* ---------- renderer ---------- */
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !isTouch; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, 1, 0.1, 1600);
const hemi = new THREE.HemisphereLight(0xffffff, 0x404040, 0.8); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(80, 160, 60); sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 400 }); sun.shadow.mapSize.set(1024, 1024); scene.add(sun); scene.add(sun.target);
function resize() { const fast = SAVE.gfx === 'fast', dpr = Math.min(window.devicePixelRatio || 1, fast ? 1 : isTouch ? 1.5 : 2); renderer.shadowMap.enabled = !isTouch && !fast; renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); if (window.__gfxC) { const c = window.__gfxC; c.setPixelRatio(dpr); c.setSize(innerWidth, innerHeight); } if (false) { GFX.composer.setPixelRatio(dpr); GFX.composer.setSize(innerWidth, innerHeight); } camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const loadJs = src => new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.async = true; sc.onload = ok; sc.onerror = () => no(new Error('load')); document.head.appendChild(sc); });
/* glow (bloom) + colour grade. Loads after the game starts; if it can't load, the game just renders normally */
const GFX = { composer: null, bloom: null, loading: false, slowT: 0, avg: 1 / 60 };
const gfxHi = () => SAVE.gfx !== 'fast';
function setupBloom() {
  if (!gfxHi() || GFX.composer || GFX.loading || !window.THREE) return; GFX.loading = true;
  const base = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
  ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js']
    .reduce((pr, f) => pr.then(() => loadJs(base + f)), Promise.resolve()).then(() => {
      const gl2 = renderer.capabilities.isWebGL2, half = gl2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
      const sz = renderer.getDrawingBufferSize(new THREE.Vector2()), opt = { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType };
      const rt = gl2 && THREE.WebGLMultisampleRenderTarget ? new THREE.WebGLMultisampleRenderTarget(sz.x, sz.y, opt) : new THREE.WebGLRenderTarget(sz.x, sz.y, opt); if (rt.isWebGLMultisampleRenderTarget) rt.samples = isTouch ? 2 : 4;
      const comp = new THREE.EffectComposer(renderer, rt); comp.addPass(new THREE.RenderPass(scene, camera));
      const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.45, 0.8); comp.addPass(bloom);
      comp.addPass(new THREE.ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec3 c = clamp(texture2D(tDiffuse, vUv).rgb, 0.0, 1.0); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 1.12);' +
          ' c = mix(1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); c *= mix(0.7, 1.0, smoothstep(0.9, 0.3, length(vUv - 0.5))); gl_FragColor = vec4(c, 1.0); }' }));
      GFX.composer = window.__gfxC = comp; GFX.bloom = bloom; resize(); tuneBloom();
    }).catch(() => {}).finally(() => { GFX.loading = false; });
}
function tuneBloom() { if (!GFX.bloom || !TR) return; const night = TR.id === 'neon'; GFX.bloom.strength = night ? 0.7 : 0.3; GFX.bloom.threshold = night ? 0.72 : 0.86; GFX.bloom.radius = night ? 0.5 : 0.35; }
function renderFrame(dt) {
  if (GFX.composer && gfxHi()) {
    // auto-lower if the device can't keep up during a race
    GFX.avg = GFX.avg * 0.95 + dt * 0.05; if (state === 'race' && GFX.avg > 1 / 32) { GFX.slowT += dt; if (GFX.slowT > 4) { SAVE.gfx = 'fast'; save(); gfxLabel(); resize(); toast('Graphics lowered for smoother racing'); } } else GFX.slowT = 0;
    GFX.composer.render(dt);
  } else renderer.render(scene, camera);
}
function gfxLabel() { const b = $('gfxBtn'); if (b) b.textContent = '✨ Graphics: ' + (gfxHi() ? 'High' : 'Fast'); }
const col = hex => new THREE.Color(hex).convertSRGBToLinear();
const GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; }

/* ---------- track ---------- */
const world = new THREE.Group(); scene.add(world);
/* ---------- 🎄 Christmas event (Dec 14 – Jan 2, Central time): falling snow, decorated trees with presents, and a free holiday item that stays yours ---------- */
const XMAS = (() => { try { const q = new URLSearchParams(location.search).get('xmas'); if (q) return q === '1'; } catch (e) {} const d = new Date(Date.now() - 6 * 3600e3), m = d.getUTCMonth(), day = d.getUTCDate(); return (m === 11 && day >= 14) || (m === 0 && day <= 2); })();
const XM = (() => {
  const lit = [0xff3a4a, 0x3aff6a, 0xffd23f, 0x3ac8ff].map(c => new THREE.MeshBasicMaterial({ color: c })), base = lit.map(m => m.color.clone());
  const green = new THREE.MeshStandardMaterial({ color: 0x1e6a34, roughness: 0.85 }), trunk = new THREE.MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.9 }), star = new THREE.MeshBasicMaterial({ color: 0xffe36a });
  const gift = [0xd02a2a, 0x2a8a3a, 0x3a6ad0, 0xf4f1e8, 0xb06aff].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })), ribbon = new THREE.MeshStandardMaterial({ color: 0xffc93c, roughness: 0.4, metalness: 0.4 });
  const snowM = new THREE.MeshStandardMaterial({ color: 0xf6f9ff, roughness: 0.8 }), coal = new THREE.MeshStandardMaterial({ color: 0x15161c }), carrot = new THREE.MeshStandardMaterial({ color: 0xff7a1a });
  const G = { cone: new THREE.ConeGeometry(1, 1, 9), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), orb: new THREE.SphereGeometry(1, 8, 6), ball: new THREE.SphereGeometry(1, 14, 10), box: new THREE.BoxGeometry(1, 1, 1), star: new THREE.OctahedronGeometry(1, 0) };
  const add = (g, geo, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); g.add(o); return o; };
  // a decorated tree with lights, a star and presents; s = scale (1 is about 6 units tall)
  function tree(s = 1, gifts = true) {
    const g = new THREE.Group(); add(g, G.cyl, trunk, 0, 0.4 * s, 0, 0.25 * s, 0.8 * s, 0.25 * s);
    for (let k = 0; k < 3; k++) { const r = (1.5 - k * 0.38) * s, h = 1.7 * s, y = (0.8 + k * 0.95) * s; add(g, G.cone, green, 0, y + h / 2, 0, r, h, r).castShadow = true;
      const n = 8 - k * 2; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + k; add(g, G.orb, lit[(i + k) % 4], Math.cos(a) * r * 0.72, y + h * 0.28, Math.sin(a) * r * 0.72, 0.1 * s); } }
    add(g, G.star, star, 0, 4.4 * s, 0, 0.26 * s, 0.34 * s, 0.12 * s).userData.spin = 1;
    if (gifts) for (let i = 0; i < 3; i++) { const w = (0.42 + (i % 2) * 0.2) * s, a = i * 2.1 + 0.5, b = new THREE.Group(); add(b, G.box, gift[(i * 2 + (s * 10 | 0)) % gift.length], 0, 0, 0, w);
      add(b, G.box, ribbon, 0, 0, 0, w * 1.03, w * 1.03, w * 0.18); add(b, G.box, ribbon, 0, 0, 0, w * 0.18, w * 1.03, w * 1.03); b.position.set(Math.cos(a) * 1.55 * s, w / 2, Math.sin(a) * 1.55 * s); b.rotation.y = a; g.add(b); }
    return g;
  }
  function snowman(s = 1) {
    const g = new THREE.Group(); add(g, G.ball, snowM, 0, 0.6 * s, 0, 0.6 * s).castShadow = true; add(g, G.ball, snowM, 0, 1.45 * s, 0, 0.42 * s); add(g, G.ball, snowM, 0, 2.1 * s, 0, 0.3 * s);
    for (const x of [-0.1, 0.1]) add(g, G.orb, coal, x * s, 2.18 * s, 0.26 * s, 0.04 * s); const n = add(g, G.cone, carrot, 0, 2.1 * s, 0.38 * s, 0.05 * s, 0.24 * s, 0.05 * s); n.rotation.x = Math.PI / 2;
    add(g, G.cyl, coal, 0, 2.42 * s, 0, 0.2 * s, 0.26 * s, 0.2 * s); add(g, G.cyl, coal, 0, 2.3 * s, 0, 0.32 * s, 0.03 * s, 0.32 * s); add(g, G.cyl, lit[0], 0, 1.78 * s, 0, 0.3 * s, 0.07 * s, 0.3 * s);
    return g;
  }
  // a present on its own (s = size)
  function present(s = 1, i = 0) { const b = new THREE.Group(); add(b, G.box, gift[i % gift.length], 0, s / 2, 0, s); add(b, G.box, ribbon, 0, s / 2, 0, s * 1.03, s * 1.03, s * 0.18); add(b, G.box, ribbon, 0, s / 2, 0, s * 0.18, s * 1.03, s * 1.03); return b; }
  // falling snow that wraps around the camera (in world space, so it doesn't move with you)
  let snow = null;
  function addSnow(range = 45, n = 1400, size = 0.3) {
    if (snow || typeof GLOW === 'undefined') return; const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() * 2 - 1) * range; p[i * 3 + 1] = Math.random() * range; p[i * 3 + 2] = (Math.random() * 2 - 1) * range; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    snow = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: GLOW, transparent: true, depthWrite: false, color: 0xffffff, opacity: 0.9 })); snow.frustumCulled = false; snow.userData.r = range; scene.add(snow);
  }
  let t = 0;
  function tick(dt, cam) {
    t += dt; lit.forEach((m, i) => m.color.copy(base[i]).multiplyScalar(0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.7))));
    if (!snow || !cam) return; const a = snow.geometry.attributes.position.array, r = snow.userData.r, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, r2 = r * 2;
    for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (1.6 + (i % 7) * 0.25); a[i] += Math.sin(t * 0.8 + i) * dt * 0.5;
      if (a[i + 1] < cy - r * 0.5) a[i + 1] += r; else if (a[i + 1] > cy + r * 0.5) a[i + 1] -= r;
      if (a[i] < cx - r) a[i] += r2; else if (a[i] > cx + r) a[i] -= r2; if (a[i + 2] < cz - r) a[i + 2] += r2; else if (a[i + 2] > cz + r) a[i + 2] -= r2; }
    snow.geometry.attributes.position.needsUpdate = true;
  }
  return { tree, snowman, present, addSnow, tick, lit };
})();
// 🎆 New Year event: Dec 31 – Jan 2 (Central). ?ny=1 / ?ny=0 to force.
const NY = (() => { try { const q = new URLSearchParams(location.search).get('ny'); if (q) return q === '1'; } catch (e) {} const d = new Date(Date.now() - 6 * 3600e3), m = d.getUTCMonth(), day = d.getUTCDate(); return (m === 11 && day === 31) || (m === 0 && day <= 2); })();
const FW = (() => {
  const MAX = 1800, rp = new Float32Array(MAX * 3), pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), base = new Float32Array(MAX * 3), life = new Float32Array(MAX), life0 = new Float32Array(MAX);
  for (let i = 0; i < MAX; i++) pos[i * 3 + 1] = -1e5;
  const PAL = [[1, 0.12, 0.22], [1, 0.72, 0.05], [0.15, 0.65, 1], [0.2, 1, 0.3], [0.75, 0.25, 1], [1, 0.4, 0.05], [1, 0.2, 0.75]];
  let pts = null, geo = null, head = 0, next = 0.6, R = 60, H = 40, S = 1, rockets = [], el = null, elT = 0, ctx = null;
  const take = () => { const i = head; head = (head + 1) % MAX; return i; };
  function spawn(x, y, z, vx, vy, vz, c, l) { const i = take(), j = i * 3; rp[j] = x; rp[j + 1] = y; rp[j + 2] = z; vel[j] = vx; vel[j + 1] = vy; vel[j + 2] = vz; base[j] = c[0]; base[j + 1] = c[1]; base[j + 2] = c[2]; life[i] = life0[i] = l; return i; }
  function boom(x, y, z) {
    const c = PAL[Math.random() * PAL.length | 0], c2 = Math.random() < 0.35 ? PAL[Math.random() * PAL.length | 0] : c, n = 60 + (Math.random() * 40 | 0), sp = (9 + Math.random() * 6) * S, ring = Math.random() < 0.25;
    for (let k = 0; k < n; k++) { let u = Math.random() * 2 - 1, a = Math.random() * 6.283; if (ring) u = (Math.random() - 0.5) * 0.12; const r = Math.sqrt(1 - u * u), s = sp * (ring ? 1 : 0.6 + Math.random() * 0.4); spawn(x, y, z, Math.cos(a) * r * s, u * s, Math.sin(a) * r * s, k % 2 ? c : c2, 1.3 + Math.random() * 0.9); }
    pop(0.05 + Math.random() * 0.03);
  }
  function pop(v) { try { if (!ctx) return; if (ctx.state !== 'running') return; const len = 0.35, b = ctx.createBuffer(1, ctx.sampleRate * len | 0, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = v; s.buffer = b; s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(); } catch (e) {} }
  const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _r = new THREE.Vector3();
  function launch(cam) { const d = R * (0.8 + Math.random() * 0.5); let x, y, z; if (cam && cam.isPerspectiveCamera) { cam.getWorldDirection(_f); _u.set(0, 1, 0).applyQuaternion(cam.quaternion); _r.crossVectors(_f, _u).normalize(); const vh = 2 * d * Math.tan(cam.fov * Math.PI / 360), vw = vh * (cam.aspect || 1.6), up = vh * (0.08 + Math.random() * 0.3), sd = vw * (Math.random() - 0.5) * 0.8; x = cam.position.x + _f.x * d + _u.x * up + _r.x * sd; y = cam.position.y + _f.y * d + _u.y * up + _r.y * sd; z = cam.position.z + _f.z * d + _u.z * up + _r.z * sd; } else { const a = Math.random() * 6.283; x = Math.cos(a) * d; z = Math.sin(a) * d; y = H; } const t = 0.9 + Math.random() * 0.2, rise = H * 0.6, vy = rise / t, i = spawn(x, y - rise, z, (Math.random() - 0.5) * 2 * S, vy, (Math.random() - 0.5) * 2 * S, [1, 0.85, 0.6], t + 0.3); rockets.push({ i, t, vy }); }
  function target() { const d = new Date(Date.now() - 6 * 3600e3), y = d.getUTCFullYear(), ny = d.getUTCMonth() === 11 ? y + 1 : y; return { ny, ms: Date.UTC(ny, 0, 1) + 6 * 3600e3 - Date.now() }; }
  function label() { if (!el) return; const { ny, ms } = target(); if (ms > 0) { const s = Math.ceil(ms / 1000), d = s / 86400 | 0, h = s % 86400 / 3600 | 0, m = s % 3600 / 60 | 0, ss = s % 60, p = n => String(n).padStart(2, '0'); el.textContent = '🎆 ' + ny + ' in ' + (d ? d + 'd ' : '') + (d || h ? h + 'h ' : '') + p(m) + 'm ' + p(ss) + 's'; el.classList.toggle('nyBig', s <= 60); } else { el.textContent = ms > -600e3 ? '🎉 HAPPY NEW YEAR ' + ny + '! 🎉' : '🎆 Happy New Year ' + ny + '!'; el.classList.toggle('nyBig', ms > -600e3); } }
  function init(scene, o = {}) {
    if (pts) return; R = o.r || R; H = o.h || H; S = o.s || S;
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
    const mat = new THREE.PointsMaterial({ size: o.size || 1.2, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, fog: false });
    pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
    try { const st = document.createElement('style'); st.textContent = '#nyPill{position:fixed;left:50%;top:' + (o.top || 'calc(env(safe-area-inset-top,0px) + 6px)') + ';transform:translateX(-50%);z-index:60;pointer-events:none;padding:4px 12px;border-radius:999px;background:rgba(10,10,20,.62);color:#ffe08a;font:700 12px/1.3 system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap;box-shadow:0 0 14px rgba(255,200,80,.35);transition:font-size .3s}#nyPill.nyBig{font-size:20px;padding:8px 18px;top:18%;color:#fff;background:rgba(40,20,60,.7);box-shadow:0 0 30px rgba(255,90,200,.6)}'; document.head.appendChild(st); el = document.createElement('div'); el.id = 'nyPill'; document.body.appendChild(el); label(); addEventListener('pointerdown', () => { try { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (A) ctx = new A(); } if (ctx && ctx.state !== 'running') ctx.resume(); } catch (e) {} }, { passive: true }); } catch (e) {}
  }
  function tick(dt, cam) {
    if (!pts) return; dt = Math.min(dt, 0.05);
    if ((elT -= dt) <= 0) { elT = 0.25; label(); }
    const ms = target().ms, fin = ms <= 0 && ms > -600e3 || ms > 0 && ms < 10e3;
    if ((next -= dt) <= 0) { launch(cam); if (fin || Math.random() < 0.2) launch(cam); next = fin ? 0.15 + Math.random() * 0.2 : 0.5 + Math.random() * 1.1; }
    for (let k = rockets.length - 1; k >= 0; k--) { const r = rockets[k]; vel[r.i * 3 + 1] = r.vy / Math.pow(0.35, dt) + 5 * S * dt; if ((r.t -= dt) <= 0) { const j = r.i * 3; boom(rp[j], rp[j + 1], rp[j + 2]); life[r.i] = 0; pos[j + 1] = -1e5; rockets.splice(k, 1); } }
    const g = 5 * S * dt, drag = Math.pow(0.35, dt);
    for (let i = 0; i < MAX; i++) { const j = i * 3; if (life[i] <= 0) { if (pos[j + 1] > -1e4) pos[j + 1] = -1e5; continue; } life[i] -= dt; vel[j] *= drag; vel[j + 1] = vel[j + 1] * drag - g; vel[j + 2] *= drag; rp[j] += vel[j] * dt; rp[j + 1] += vel[j + 1] * dt; rp[j + 2] += vel[j + 2] * dt; const f = life[i] / life0[i]; if (life[i] <= 0 || f < 0.4 && Math.random() < 0.5) { pos[j + 1] = -1e5; continue; } pos[j] = rp[j]; pos[j + 1] = rp[j + 1]; pos[j + 2] = rp[j + 2]; col[j] = base[j]; col[j + 1] = base[j + 1]; col[j + 2] = base[j + 2]; }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  return { init, tick, boom, get live() { let n = 0; for (let i = 0; i < MAX; i++) if (life[i] > 0) n++; return n; } };
})();
try { window.__fw = FW; } catch (e) {}
/* ---------- FX: particles + skid marks ---------- */
function makePool(n, color, size, grav, drag) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), ca = new Float32Array(n * 3), vel = new Float32Array(n * 3), life = new Float32Array(n), max = new Float32Array(n), c = new THREE.Color(color);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: GLOW, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts);
  let head = 0, alive = 1; for (let i = 0; i < n; i++) pos[i * 3 + 1] = -999;
  return {
    emit(x, y, z, vx, vy, vz, l) { const i = head; head = (head + 1) % n; pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); life[i] = max[i] = l; alive = 1; },
    update(dt) { if (!alive) return; let any = 0; const dr = Math.exp(-drag * dt);
      for (let i = 0, o = 0; i < n; i++, o += 3) { if (life[i] <= 0) continue; life[i] -= dt; if (life[i] <= 0) { pos[o + 1] = -999; ca[o] = ca[o + 1] = ca[o + 2] = 0; continue; } any = 1;
        vel[o] *= dr; vel[o + 2] *= dr; vel[o + 1] = vel[o + 1] * dr - grav * dt; pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt; const k = life[i] / max[i]; ca[o] = c.r * k; ca[o + 1] = c.g * k; ca[o + 2] = c.b * k; }
      alive = any; geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; },
    clear() { life.fill(0); ca.fill(0); for (let i = 0; i < n; i++) pos[i * 3 + 1] = -999; alive = 1; }
  };
}
const smoke = makePool(isTouch ? 160 : 320, 0x2a2a30, 2.2, -0.8, 1.4), sparks = makePool(220, 0xffa838, 0.5, 18, 0.6), zap = makePool(160, 0x5ae0ff, 0.8, 0, 2);
const SKN = 1200, skidPos = new Float32Array(SKN * 18), skidGeo = new THREE.BufferGeometry(); skidGeo.setAttribute('position', new THREE.BufferAttribute(skidPos, 3));
const skidMesh = new THREE.Mesh(skidGeo, new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide })); skidMesh.frustumCulled = false; skidMesh.renderOrder = 1; scene.add(skidMesh);
let skidHead = 0, skidDirty = false;
function addSkid(ax, az, bx, bz, y) { const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz); if (d < 0.05 || d > 5) return; const nx = -dz / d * 0.17, nz = dx / d * 0.17; skidPos.set([ax - nx, y, az - nz, ax + nx, y, az + nz, bx + nx, y, bz + nz, ax - nx, y, az - nz, bx + nx, y, bz + nz, bx - nx, y, bz - nz], skidHead * 18); skidHead = (skidHead + 1) % SKN; skidDirty = true; }
function clearFx() { skidPos.fill(0); skidGeo.attributes.position.needsUpdate = true; smoke.clear(); sparks.clear(); zap.clear(); }
function burst(pool, x, y, z, n, sp, up, l) { for (let k = 0; k < n; k++) pool.emit(x, y, z, (Math.random() - .5) * sp, Math.random() * up, (Math.random() - .5) * sp, l * (0.6 + Math.random() * 0.6)); }
let TR = null, PMREM = null; // { samples:[{x,y,z,tx,tz}], N, len, pads:[] }
function clearWorld() { for (const o of [...world.children]) { world.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); } }
/* ---------- performance: merge everything that never moves into one mesh per material (far fewer draw calls) ---------- */
function concatGeo(gs) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) { if (!gs.every(g => g.attributes[name])) continue; const size = gs[0].attributes[name].itemSize; let n = 0; for (const g of gs) n += g.attributes[name].array.length;
    const arr = new Float32Array(n); let off = 0; for (const g of gs) { arr.set(g.attributes[name].array, off); off += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(arr, size)); }
  out.computeBoundingSphere(); return out;
}
function mergeStatic(root) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), buckets = new Map(), skip = new Set();
  root.traverse(o => { if (o.userData.keep) o.traverse(c => skip.add(c)); });
  root.traverse(o => { if (o === root || !o.isMesh || o.isInstancedMesh || skip.has(o) || Array.isArray(o.material) || o.material.transparent || !o.geometry.attributes.normal) return;
    const key = o.material.uuid + '|' + (o.geometry.attributes.uv ? 1 : 0) + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0); if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(o); });
  for (const list of buckets.values()) { if (list.length < 2) continue;
    const parts = list.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); return g; });
    const m = new THREE.Mesh(concatGeo(parts), list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; root.add(m);
    for (const o of list) { o.parent.remove(o); } parts.forEach(g => g.dispose()); }
}
function buildTrack(id) {
  clearWorld(); const T = TRACKS[id];
  scene.background = col(T.sky); scene.fog = new THREE.Fog(col(T.fog), 120, 700);
  // v2 graphics: gradient sky dome + reflections on the cars
  const skyT = canvasTex(512, 256, (g, w, h) => { const top = '#' + new THREE.Color(T.sky).offsetHSL(0, 0, -0.18).getHexString(), hor = '#' + new THREE.Color(T.fog).getHexString();
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.48, hor); gr.addColorStop(0.52, hor); gr.addColorStop(1, '#' + new THREE.Color(T.ground).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (T.scen === 'city') for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.8).toFixed(2) + ')'; g.fillRect(Math.random() * w, Math.random() * h * 0.45, 1, 1); }
    const sx = w * 0.7, sy = h * (T.scen === 'desert' ? 0.44 : 0.3), rg = g.createRadialGradient(sx, sy, 0, sx, sy, 70); rg.addColorStop(0, T.scen === 'city' ? 'rgba(220,230,255,.9)' : 'rgba(255,250,220,1)'); rg.addColorStop(0.12, T.scen === 'city' ? 'rgba(200,210,255,.4)' : 'rgba(255,230,170,.6)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); });
  skyT.mapping = THREE.EquirectangularReflectionMapping;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false, depthWrite: false })); world.add(dome);
  try { if (!PMREM) PMREM = new THREE.PMREMGenerator(renderer); if (scene.environment) scene.environment.dispose(); scene.environment = PMREM.fromEquirectangular(skyT).texture; } catch (e) {}
  hemi.intensity = T.light; sun.intensity = T.sun;
  const pts = T.pts.map(([x, z], i) => new THREE.Vector3(x * 1.6, T.hills ? Math.sin(i * 1.3) * 6 + 6 : 0, z * 1.6));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
  const len = curve.getLength(), N = Math.round(len / 1.5), S = [];
  for (let i = 0; i < N; i++) { const p = curve.getPointAt(i / N), t = curve.getTangentAt(i / N); const l = Math.hypot(t.x, t.z) || 1; S.push({ x: p.x, y: p.y, z: p.z, tx: t.x / l, tz: t.z / l }); }
  // road ribbon
  const road = (w0, w1, yOff, mat, vScale) => {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const s = S[i % N], nx = -s.tz, nz = s.tx, v = i * 1.5 / vScale;
      pos.push(s.x + nx * w0, s.y + yOff, s.z + nz * w0, s.x + nx * w1, s.y + yOff, s.z + nz * w1); uv.push(0, v, 1, v);
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; world.add(m); return m;
  };
  const asphalt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = T.road; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(w / 2 - 3, 0, 6, h * 0.5); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(8, 0, 4, h); g.fillRect(w - 12, 0, 4, h); });
  road(-HALFW, HALFW, 0.02, new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.85 }), 16);
  const curb = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#d02a2a'; g.fillRect(0, 0, w, h / 2); });
  const curbM = new THREE.MeshStandardMaterial({ map: curb, roughness: 0.7 });
  road(HALFW, HALFW + 1.4, 0.04, curbM, 3); road(-HALFW - 1.4, -HALFW, 0.04, curbM, 3);
  // glowing barriers
  const barM = new THREE.MeshStandardMaterial({ color: col(0x2a2c36), emissive: col(T.edge), emissiveIntensity: id === 'neon' ? 0.9 : 0.25, roughness: 0.5, side: THREE.DoubleSide });
  for (const sd of [-1, 1]) { const pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const s = S[i % N], o = (HALFW + 1.6) * sd, x = s.x - s.tz * o, z = s.z + s.tx * o; pos.push(x, s.y, z, x, s.y + 1.0, z); if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); world.add(new THREE.Mesh(g, barM)); }
  // start line
  const chk = canvasTex(128, 32, (g, w, h) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 8, y * 8, 8, 8); } });
  const yaw0 = Math.atan2(S[0].tx, S[0].tz), slg = new THREE.Group(); const sl = new THREE.Mesh(new THREE.PlaneGeometry(HALFW * 2, 2.4), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.8 })); sl.rotation.x = -Math.PI / 2; slg.add(sl); slg.rotation.y = yaw0; slg.position.set(S[0].x, S[0].y + 0.05, S[0].z); world.add(slg);
  const arch = new THREE.Group(); const am = new THREE.MeshStandardMaterial({ color: col(0x1c1e28), emissive: col(0xffd23f), emissiveIntensity: 0.5 });
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7, 0.6), am); p.position.set(sd * (HALFW + 2), 3.5, 0); arch.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(HALFW * 2 + 5, 1.2, 0.6), am); top.position.y = 7; arch.add(top);
  arch.position.set(S[0].x, S[0].y, S[0].z); arch.rotation.y = yaw0; world.add(arch);
  // boost pads
  const padT = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#062a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3ae0ff'; g.lineWidth = 8; for (let y = 10; y < h; y += 36) { g.beginPath(); g.moveTo(8, y + 24); g.lineTo(w / 2, y); g.lineTo(w - 8, y + 24); g.stroke(); } });
  const pads = [], N_ = N;
  const P = (i, off) => { i = ((i % N_) + N_) % N_; const q = S[i]; return { x: q.x - q.tz * off, y: q.y, z: q.z + q.tx * off, yaw: Math.atan2(q.tx, q.tz), i }; };
  const padM = new THREE.MeshBasicMaterial({ map: padT, transparent: true, opacity: 0.95 });
  const addPad = (i, off) => { const q = P(i, off), m = new THREE.Mesh(new THREE.PlaneGeometry(4, 7), padM); m.rotation.x = -Math.PI / 2; const pg = new THREE.Group(); pg.add(m); pg.rotation.y = q.yaw + Math.PI; pg.position.set(q.x, q.y + 0.06, q.z); world.add(pg); pads.push({ x: q.x, z: q.z, i: q.i }); };
  for (const f of [0.18, 0.42, 0.63, 0.86]) addPad(Math.round(N * f), (Math.random() - 0.5) * 6);
  // ⚡ item boxes
  const boxT = canvasTex(64, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#7a3cff'); gr.addColorStop(1, '#ff4f6d'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(37, 8); g.lineTo(17, 36); g.lineTo(30, 36); g.lineTo(25, 57); g.lineTo(47, 26); g.lineTo(34, 26); g.lineTo(41, 8); g.closePath(); g.fill(); });
  const boxM = new THREE.MeshStandardMaterial({ map: boxT, emissive: col(0x5a2cff), emissiveIntensity: 0.45, roughness: 0.3, transparent: true, opacity: 0.93 }), boxG = new THREE.BoxGeometry(1.5, 1.5, 1.5), boxes = [];
  const addBoxRow = i => { for (const off of [-5, 0, 5]) { const q = P(i, off), m = new THREE.Mesh(boxG, boxM); m.position.set(q.x, q.y + 1.2, q.z); m.rotation.x = 0.4; m.castShadow = true; world.add(m); boxes.push({ m, x: q.x, z: q.z, y: q.y + 1.2, t: 0 }); } };
  for (const f of [0.1, 0.5, 0.78]) addBoxRow(Math.round(N * f));
  // ramps
  const rampT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.fillStyle = '#15161c'; for (let k = -3; k < 4; k++) { g.beginPath(); g.moveTo(k * 24, 0); g.lineTo(k * 24 + 12, 0); g.lineTo(k * 24 + 12 + h, h); g.lineTo(k * 24 + h, h); g.fill(); } });
  const rampM = new THREE.MeshStandardMaterial({ map: rampT, roughness: 0.6 }), ramps = [];
  const addRamp = (i, off, wd) => { const q = P(i, off), m = new THREE.Mesh(new THREE.BoxGeometry(wd, 0.25, 5.5), rampM); m.rotation.x = -0.21; m.position.y = 0.55; m.castShadow = m.receiveShadow = true; const rg = new THREE.Group(); rg.add(m); rg.rotation.y = q.yaw; rg.position.set(q.x, q.y, q.z); world.add(rg); ramps.push({ x: q.x, z: q.z, tx: S[q.i].tx, tz: S[q.i].tz, w: wd / 2, big: wd > 8 }); };
  for (const f of [0.3, 0.7]) addRamp(Math.round(N * f), (Math.random() - 0.5) * 6, 5);
  let water = null;
  if (T.bigJump) {
    // a full-width launch ramp, then a water channel across the road: make the jump or splash down
    const i0 = Math.round(N * 0.47); addRamp(i0, 0, HALFW * 2 - 0.5);
    const w0 = i0 + 6, w1 = i0 + 24, pos = [], uvs = [];
    for (let i = w0; i < w1; i++) { const a = P(i, -(HALFW + 9)), b = P(i, HALFW + 9), c2 = P(i + 1, -(HALFW + 9)), d2 = P(i + 1, HALFW + 9); pos.push(a.x, a.y + 0.06, a.z, b.x, b.y + 0.06, b.z, d2.x, d2.y + 0.06, d2.z, a.x, a.y + 0.06, a.z, d2.x, d2.y + 0.06, d2.z, c2.x, c2.y + 0.06, c2.z); uvs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); wg.computeVertexNormals();
    const wt = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#1e6f9e'; g.fillRect(0, 0, w, h); for (let k = 0; k < 90; k++) { g.strokeStyle = 'rgba(255,220,170,' + (0.1 + Math.random() * 0.25) + ')'; g.lineWidth = 2; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 3, x + 16, y); g.stroke(); } });
    const wm = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ map: wt, roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.95, polygonOffset: true, polygonOffsetFactor: -4 })); wm.userData.keep = true; world.add(wm);
    // concrete edges either side of the channel
    for (const i of [w0, w1]) { const q = P(i, 0), e = new THREE.Mesh(new THREE.BoxGeometry(HALFW * 2 + 18, 0.5, 0.8), new THREE.MeshStandardMaterial({ color: col(0x8a8e96), roughness: 0.9 })); e.position.set(q.x, q.y - 0.1, q.z); e.rotation.y = q.yaw; world.add(e); }
    water = { a: w0, b: w1 };
  }
  // cones + barrels that go flying
  const coneM = new THREE.MeshStandardMaterial({ color: col(0xff7a1a), roughness: 0.5 }), brlM = new THREE.MeshStandardMaterial({ color: col(0xd02a2a), roughness: 0.35, metalness: 0.3 });
  const coneG = new THREE.ConeGeometry(0.32, 0.85, 10), brlG = new THREE.CylinderGeometry(0.45, 0.45, 1.1, 12), props = [];
  for (let k = 0; k < 14; k++) { const i = Math.round(N * (0.06 + k / 14 * 0.84)), sd = Math.random() < 0.5 ? -1 : 1, heavy = k % 3 === 0;
    for (let j = 0; j < (heavy ? 2 : 4); j++) { const q = P(i + j * 2, sd * (HALFW - 1.2 - (j % 2) * 1.4)), m = new THREE.Mesh(heavy ? brlG : coneG, heavy ? brlM : coneM), h = heavy ? 0.55 : 0.42; m.position.set(q.x, q.y + h, q.z); m.castShadow = true; world.add(m);
      props.push({ m, hx: q.x, hy: q.y + h, hz: q.z, x: q.x, y: q.y + h, z: q.z, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, live: false, t: 0, r: heavy ? 1.6 : 1.2, heavy }); } }
  // ground
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: col(T.ground), roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.y = -0.05; gr.receiveShadow = true; world.add(gr);
  // street lamps along the whole track
  const night = id === 'neon', poleM = new THREE.MeshStandardMaterial({ color: col(0x2a2c34), roughness: 0.5, metalness: 0.6 }), poleG = new THREE.CylinderGeometry(0.12, 0.16, 7, 6), armG = new THREE.BoxGeometry(0.12, 0.12, 2.2);
  const lampCols = night ? [0x3ae0ff, 0xff4f6d, 0xffd23f] : [0xfff2d0];
  for (let i = 10, k = 0; i < N - 10; i += 40, k++) { const sd = k % 2 ? 1 : -1, q = P(i, sd * (HALFW + 2.4)), lg = new THREE.Group(), c = lampCols[k % lampCols.length];
    const pole = new THREE.Mesh(poleG, poleM); pole.position.y = 3.5; lg.add(pole); const arm = new THREE.Mesh(armG, poleM); arm.position.set(0, 7, 1); lg.add(arm);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.9), new THREE.MeshBasicMaterial({ color: c })); bulb.position.set(0, 6.9, 1.9); lg.add(bulb);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: night ? 0.9 : 0.35 })); gl.scale.set(night ? 5 : 3, night ? 5 : 3, 1); gl.position.copy(bulb.position); lg.add(gl);
    if (night) { const pool = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), new THREE.MeshBasicMaterial({ map: GLOW, color: c, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.07, 3.2); lg.add(pool); }
    lg.rotation.y = Math.atan2(-sd * S[q.i].tz, sd * S[q.i].tx) + Math.PI; lg.position.set(q.x, q.y, q.z); world.add(lg); }
  // billboards
  const ads = [['BOLTRUSH', '#ffd23f', '#12131a'], ['ASHFALL · PLAY FREE', '#ff6a2a', '#140d0a'], ['NINEBOLT STUDIOS', '#3ae0ff', '#0a1418'], ['DRIFT = NITRO', '#ff4f6d', '#180a10']];
  ads.forEach(([txt, fg, bg], k) => { const q = P(Math.round(N * (0.12 + k * 0.22)), (k % 2 ? 1 : -1) * (HALFW + 7));
    const tex = canvasTex(512, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = fg; g.font = '900 ' + (txt.length > 12 ? 44 : 64) + 'px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4); });
    const bb = new THREE.Group(), board = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: col(0xffffff), emissiveIntensity: night ? 0.9 : 0.35, side: THREE.DoubleSide })); board.position.y = 6; bb.add(board);
    for (const sx of [-5, 5]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.5, 0.3), poleM); leg.position.set(sx, 2.25, -0.1); bb.add(leg); }
    { const t = S[q.i], sd = k % 2 ? 1 : -1, nx = -t.tx * 0.8 + sd * t.tz * 0.6, nz = -t.tz * 0.8 - sd * t.tx * 0.6; bb.rotation.y = Math.atan2(nx, nz); } bb.position.set(q.x, q.y, q.z); world.add(bb); });
  // grandstand + crowd by the finish line
  { const crowd = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#1a1c24'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = ['#ffd23f', '#ff4f6d', '#3ae0ff', '#f2efe8', '#6aff7a', '#b06aff', '#ff8a2a'][(Math.random() * 7) | 0]; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1.6, 0, 7); g.fill(); } });
    const q = P(N - 8, -(HALFW + 6)), gs = new THREE.Group(), seatM = new THREE.MeshStandardMaterial({ map: crowd, emissiveMap: crowd, emissive: col(0xffffff), emissiveIntensity: night ? 0.5 : 0.15, roughness: 0.9 });
    for (let r = 0; r < 4; r++) { const st = new THREE.Mesh(new THREE.BoxGeometry(30, 1, 1.6), [poleM, poleM, seatM, poleM, seatM, poleM]); st.position.set(0, 0.5 + r * 1.1, -r * 1.6); gs.add(st); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(31, 0.3, 7.5), new THREE.MeshStandardMaterial({ color: col(0xffd23f), emissive: col(0xffd23f), emissiveIntensity: night ? 0.3 : 0 })); roof.position.set(0, 7.5, -2.5); gs.add(roof);
    for (const sx of [-15, 15]) { const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.5, 0.4), poleM); c2.position.set(sx, 3.75, -5.5); gs.add(c2); }
    gs.rotation.y = Math.atan2(-S[q.i].tz, S[q.i].tx); gs.position.set(q.x, q.y, q.z); world.add(gs); }
  TR = { S, N, len, pads, id, boxes, ramps, props, addPad, addBoxRow, addRamp, water };
  if (XMAS) for (let i = 0, k = 0; i < N; i += 24, k++) { const s = S[i], side = k % 2 ? 1 : -1, off = HALFW + 9 + (k % 3) * 3, x = s.x - s.tz * side * off, z = s.z + s.tx * side * off; if (nearDist(x, z) < HALFW + 6) continue; const o = k % 5 === 4 ? XM.snowman(1.4) : XM.tree(1.2 + (k % 3) * 0.3); o.position.set(x, 0, z); o.rotation.y = k; world.add(o); }
  scenery(T); for (const p of TR.props) p.m.userData.keep = true; for (const b of TR.boxes) b.m.userData.keep = true; mergeStatic(world); try { tuneBloom(); } catch (e) {}
}
function nearDist(x, z) { let best = 1e9; for (let i = 0; i < TR.N; i += 4) { const s = TR.S[i], d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < best) best = d; } return Math.sqrt(best); }
function scenery(T) {
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const place = (n, minD, maxD, make) => { let k = 0; for (let tries = 0; tries < n * 30 && k < n; tries++) { const s = TR.S[(rnd() * TR.N) | 0], a = rnd() * Math.PI * 2, r = minD + rnd() * (maxD - minD), x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (nearDist(x, z) < minD) continue; const o = make(x, z, rnd); o.position.x = x; o.position.z = z; world.add(o); k++; } };
  if (T.scen === 'city') {
    const win = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#0a0c16'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) { const r = Math.random(); g.fillStyle = r < .3 ? '#ffd88a' : r < .38 ? '#7adfff' : '#151a28'; g.fillRect(x, y, 5, 5); } });
    const mats = [0x3ae0ff, 0xff4f6d, 0xb06aff].map(c => new THREE.MeshStandardMaterial({ map: win, emissiveMap: win, emissive: col(0xffffff), emissiveIntensity: 0.9, roughness: 0.6 }));
    place(70, 28, 130, (x, z, r) => { const w = 10 + r() * 16, h = 20 + r() * 70; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mats[(r() * 3) | 0]); m.position.y = h / 2; return m; });
    place(30, 12, 40, (x, z, r) => { const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 8, 6), new THREE.MeshStandardMaterial({ color: col(0x22242c) })); p.position.y = 4; g.add(p); const l = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 2), new THREE.MeshBasicMaterial({ color: [0x3ae0ff, 0xff4f6d][(r() * 2) | 0] })); l.position.y = 8; g.add(l); return g; });
  } else if (T.scen === 'desert') {
    const rock = new THREE.MeshStandardMaterial({ color: col(0xb0603a), roughness: 1, flatShading: true });
    place(80, 32, 170, (x, z, r) => { const h = 6 + r() * 40, m = new THREE.Mesh(new THREE.CylinderGeometry(3 + r() * 8, 6 + r() * 12, h, 7), rock); m.position.y = h / 2; m.rotation.y = r() * 6; m.castShadow = true; return m; });
    const cac = new THREE.MeshStandardMaterial({ color: col(0x3f7a3a), roughness: 0.9 });
    place(60, 12, 50, (x, z, r) => { const g = new THREE.Group(), h = 2 + r() * 3; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, h, 8), cac); t.position.y = h / 2; g.add(t); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.4, 8), cac); a.position.set(0.6, h * 0.6, 0); g.add(a); return g; });
  } else if (T.scen === 'jungle') { // 🌴 Jungle Ruins: palms, crumbling stone pillars and arches, mossy boulders, a temple far off
    const trunkM = new THREE.MeshStandardMaterial({ color: col(0x6a4a2a), roughness: 0.9 }), leafM = new THREE.MeshStandardMaterial({ color: col(0x2f8a3a), roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
    const stoneM = new THREE.MeshStandardMaterial({ color: col(0x8a8676), roughness: 1, flatShading: true }), mossM = new THREE.MeshStandardMaterial({ color: col(0x4a7a3a), roughness: 1, flatShading: true });
    const leafG = new THREE.ConeGeometry(0.9, 4.2, 4, 1, true); leafG.translate(0, 2.1, 0); leafG.rotateX(Math.PI / 2);
    place(150, 12, 110, (x, z, r) => { const g = new THREE.Group(), h = 7 + r() * 7, lean = (r() - 0.5) * 0.35, t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, h, 7), trunkM); t.position.y = h / 2; t.rotation.z = lean; t.castShadow = true; g.add(t);
      const top = new THREE.Group(); top.position.set(-Math.sin(lean) * h, h, 0); for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(leafG, leafM); l.rotation.y = k / 7 * Math.PI * 2; l.rotation.x = 0.45; l.scale.setScalar(0.9 + r() * 0.4); top.add(l); } g.add(top); g.rotation.y = r() * 6; return g; });
    place(26, 13, 40, (x, z, r) => { const g = new THREE.Group(), h = 4 + r() * 6; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, h, 8), stoneM); c.position.y = h / 2; c.castShadow = true; g.add(c);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 2.4), stoneM); cap.position.y = h + 0.3; g.add(cap); const ms = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.25, 2.45), mossM); ms.position.y = h + 0.7; g.add(ms); g.rotation.set((r() - 0.5) * 0.25, r() * 6, (r() - 0.5) * 0.25); return g; });
    place(10, 20, 70, (x, z, r) => { const g = new THREE.Group(); for (const sx of [-3.5, 3.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7, 1.6), stoneM); p.position.set(sx, 3.5, 0); p.castShadow = true; g.add(p); }
      const lin = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.4, 2), stoneM); lin.position.y = 7.6; g.add(lin); const ms = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.3, 2.1), mossM); ms.position.y = 8.4; g.add(ms); g.rotation.y = r() * 6; return g; });
    place(50, 16, 140, (x, z, r) => { const s = 2 + r() * 5, m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), r() < 0.5 ? mossM : stoneM); m.position.y = s * 0.5; m.rotation.set(r() * 3, r() * 3, r() * 3); m.castShadow = true; return m; });
    { const tp = new THREE.Group(); for (let k = 0; k < 6; k++) { const w = 70 - k * 11, st = new THREE.Mesh(new THREE.BoxGeometry(w, 8, w), k % 2 ? mossM : stoneM); st.position.y = 4 + k * 8; tp.add(st); }
      const shrine = new THREE.Mesh(new THREE.BoxGeometry(10, 9, 10), stoneM); shrine.position.y = 52; tp.add(shrine); const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffb040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fire.scale.set(18, 18, 1); fire.position.y = 62; tp.add(fire);
      tp.position.set(-40, 0, 640); world.add(tp); }
  } else if (T.scen === 'docks') {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1200), new THREE.MeshStandardMaterial({ color: col(0x2a6f9a), roughness: 0.2, metalness: 0.3 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.02, 1050); world.add(sea);
    const cols = [0xd8343c, 0x2a7fd8, 0xf0a020, 0x3aa860, 0x8a4ad8, 0xe0e4ea].map(c => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.6, metalness: 0.2 }));
    const cg = new THREE.BoxGeometry(12, 2.6, 2.5);
    place(40, 14, 70, (x, z, r) => { const g = new THREE.Group(), stacks = 1 + (r() * 3 | 0), rows = 1 + (r() * 2 | 0); for (let a = 0; a < rows; a++) for (let b = 0; b < stacks; b++) { const m = new THREE.Mesh(cg, cols[(r() * cols.length) | 0]); m.position.set(0, 1.3 + b * 2.6, a * 2.6); m.castShadow = true; g.add(m); } g.rotation.y = r() * Math.PI; return g; });
    const yel = new THREE.MeshStandardMaterial({ color: col(0xffc93c), roughness: 0.5, metalness: 0.4 }), bar = new THREE.BoxGeometry(1, 1, 1);
    place(7, 40, 110, (x, z, r) => { const g = new THREE.Group(), h = 34 + r() * 14; for (const sx of [-4, 4]) for (const sz of [-4, 4]) { const leg = new THREE.Mesh(bar, yel); leg.scale.set(1, h, 1); leg.position.set(sx, h / 2, sz); g.add(leg); }
      const boom = new THREE.Mesh(bar, yel); boom.scale.set(2, 2, 46); boom.position.set(0, h + 1, 12); g.add(boom); const cab = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4), new THREE.MeshStandardMaterial({ color: col(0x2a2c34) })); cab.position.set(0, h - 1, 0); g.add(cab); g.rotation.y = r() * Math.PI * 2; return g; });
    const bolM = new THREE.MeshStandardMaterial({ color: col(0x2a2c34), roughness: 0.5 }); place(60, 11, 18, (x, z, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.9, 8), bolM); m.position.y = 0.45; return m; });
    { const lh = new THREE.Group(), m1 = new THREE.MeshStandardMaterial({ color: col(0xf4f1e8) }), m2 = new THREE.MeshStandardMaterial({ color: col(0xd8343c) }); for (let k = 0; k < 6; k++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(3.4 - k * 0.3, 3.6 - k * 0.3, 5, 14), k % 2 ? m2 : m1); seg.position.y = 2.5 + k * 5; lh.add(seg); }
      const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xfff0b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); lamp.scale.set(14, 14, 1); lamp.position.y = 33; lh.add(lamp); lh.position.set(260, 0, 520); world.add(lh); }
  } else {
    const pine = new THREE.MeshStandardMaterial({ color: col(0x1e3a2a), roughness: 0.9 }), snowM = new THREE.MeshStandardMaterial({ color: col(0xf4f8fc), roughness: 0.8 }), trunk = new THREE.MeshStandardMaterial({ color: col(0x4a3420) });
    place(160, 12, 120, (x, z, r) => { const g = new THREE.Group(), s = 0.8 + r() * 1.2; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * s, 0.4 * s, 2 * s, 6), trunk); t.position.y = s; g.add(t);
      for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry((2.4 - k * 0.6) * s, 3 * s, 8), pine); c.position.y = (2.4 + k * 1.6) * s; c.castShadow = true; g.add(c); }
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 1.2 * s, 8), snowM); cap.position.y = 6.4 * s; g.add(cap); return g; });
    const mtn = new THREE.MeshStandardMaterial({ color: col(0x9aa8b8), roughness: 1, flatShading: true });
    place(24, 160, 320, (x, z, r) => { const h = 80 + r() * 120, m = new THREE.Mesh(new THREE.ConeGeometry(60 + r() * 60, h, 7), mtn); m.position.y = h / 2 - 2; return m; });
  }
}

/* ---------- cars ---------- */
function makeCar(spec, paint, glow) {
  const g = new THREE.Group(), gl = GLOWS[glow];
  if (gl && gl.c) { for (const [sx, sz, y, ci] of [[2.8, 1.9, 0.06, 0], [1.6, 1.25, 0.065, 1]]) { const u = new THREE.Mesh(new THREE.PlaneGeometry(spec.w * sx, spec.l * sz), new THREE.MeshBasicMaterial({ map: GLOW, color: ci && gl.c2 ? gl.c2 : gl.c, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending })); u.rotation.x = -Math.PI / 2; u.position.y = y; u.renderOrder = 2; g.add(u); } }
  const body = isTouch ? new THREE.MeshStandardMaterial({ color: col(paint), roughness: 0.28, metalness: 0.25, envMapIntensity: 1.1 }) : new THREE.MeshPhysicalMaterial({ color: col(paint), roughness: 0.3, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 }), dark = new THREE.MeshStandardMaterial({ color: col(0x15161c), roughness: 0.6 }), glass = new THREE.MeshStandardMaterial({ color: col(0x182030), roughness: 0.1, metalness: 0.8 });
  const W = spec.w, L = spec.l;
  const b = new THREE.Mesh(new THREE.BoxGeometry(W, 0.55, L), body); b.position.y = 0.6; b.castShadow = true; g.add(b);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(W * 0.96, 0.3, L * 0.3), body); nose.position.set(0, 0.42, L * 0.42); g.add(nose);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(W * 0.8, 0.5, L * 0.42), glass); cab.position.set(0, 1.1, -L * 0.05); g.add(cab);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 0.08, L * 0.32), body); roof.position.set(0, 1.38, -L * 0.07); g.add(roof);
  const sp = new THREE.Mesh(new THREE.BoxGeometry(W * 0.95, 0.08, 0.45), dark); sp.position.set(0, 1.2, -L * 0.47); g.add(sp);
  for (const sd of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.3), dark); st.position.set(sd * W * 0.35, 1.0, -L * 0.47); g.add(st); }
  const wheels = [];
  const rimM = new THREE.MeshStandardMaterial({ color: col(0xc9ced8), metalness: 0.9, roughness: 0.25 }), rimG = new THREE.CylinderGeometry(0.27, 0.27, 0.37, 10), spokeG = new THREE.BoxGeometry(0.5, 0.38, 0.07);
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 14), dark); w.rotation.z = Math.PI / 2; w.position.set(sx * (W / 2), 0.42, sz * L * 0.32); w.add(new THREE.Mesh(rimG, rimM)); for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(spokeG, dark); sp.rotation.y = k * Math.PI / 3; w.add(sp); } g.add(w); wheels.push(w); }
  // side skirts, splitter + diffuser
  for (const sd of [-1, 1]) { const sk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, L * 0.42), dark); sk.position.set(sd * W * 0.5, 0.36, 0); g.add(sk); }
  const spl = new THREE.Mesh(new THREE.BoxGeometry(W * 1.02, 0.06, 0.3), dark); spl.position.set(0, 0.3, L / 2 - 0.05); g.add(spl);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.5, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: 0x0a0a0e })); grille.position.set(0, 0.5, L / 2 + 0.02); g.add(grille);
  const hl = new THREE.MeshBasicMaterial({ color: 0xfff6d0 }), tl = new THREE.MeshBasicMaterial({ color: 0xff2a3a }), tails = [];
  for (const sd of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.05), hl); h.position.set(sd * W * 0.32, 0.62, L / 2 + 0.01); g.add(h); const t = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.05), tl); t.position.set(sd * W * 0.32, 0.7, -L / 2 - 0.01); g.add(t); }
  for (const sd of [-1, 1]) { const tg = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xff2a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); tg.scale.set(0.9, 0.6, 1); tg.position.set(sd * W * 0.32, 0.7, -L / 2 - 0.15); g.add(tg); tails.push(tg);
    const hg = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xfff0c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); hg.scale.set(0.9, 0.6, 1); hg.position.set(sd * W * 0.32, 0.62, L / 2 + 0.15); g.add(hg); }
  const shield = new THREE.Mesh(new THREE.SphereGeometry(Math.max(W, L) * 0.65, 18, 12), new THREE.MeshBasicMaterial({ color: 0x3ae0ff, transparent: true, opacity: 0.22, depthWrite: false })); shield.position.y = 0.8; shield.visible = false; g.add(shield);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.4, 8), new THREE.MeshBasicMaterial({ color: 0x5ae0ff, transparent: true, opacity: 0.85 })); flame.rotation.x = -Math.PI / 2; flame.position.set(0, 0.55, -L / 2 - 0.7); flame.visible = false; g.add(flame);
  const fg = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0x5ae0ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 })); fg.scale.set(2.2, 2.2, 1); fg.position.set(0, -0.4, 0); flame.add(fg);
  const beams = new THREE.Group(); for (const sd of [-1, 1]) { const bm = new THREE.Mesh(new THREE.ConeGeometry(1.7, 10, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); bm.rotation.x = -Math.PI / 2; bm.position.set(sd * W * 0.32, 0.55, L / 2 + 5); beams.add(bm); } beams.visible = false; g.add(beams);
  for (const w of wheels) { mergeStatic(w); w.userData.keep = true; } flame.userData.keep = shield.userData.keep = beams.userData.keep = true; mergeStatic(g);
  g.rotation.order = 'YXZ';
  return { g, wheels, flame, shield, tails, beams };
}

/* ---------- race state ---------- */
let state = 'menu', R = null, menuT = 0;
const input = { gas: 0, brake: 0, steer: 0, drift: false, nitro: false, keys: {} };
function trackPoint(i, off) { const s = TR.S[((i % TR.N) + TR.N) % TR.N]; return { x: s.x - s.tz * off, y: s.y, z: s.z + s.tx * off, tx: s.tx, tz: s.tz }; }
function newRacer(name, spec, paint, ai, slot, glow) {
  const v = makeCar(spec, paint, glow); world.add(v.g); v.beams.visible = TR.id === 'neon';
  const row = Math.floor(slot / 2), off = (slot % 2 ? 3 : -3), sp = trackPoint(TR.N - 6 - row * 5, off);
  return { name, spec, ai, v, x: sp.x, y: sp.y, z: sp.z, yaw: Math.atan2(sp.tx, sp.tz), vx: 0, vz: 0, si: TR.N - 6 - row * 5, lap: 0, half: true, prog: 0, nitro: ai ? 0.5 : 0.3, boostT: 0, drifting: false, finished: false, time: 0,
    lane: off, laneT: 0, skill: ai ? 0.86 + Math.random() * 0.12 : 1, nitroCd: 3 + Math.random() * 5, lapStart: 0, bestLap: 0, wallT: 0,
    spinT: 0, spinA: 0, spinDur: 1, spinDir: 1, shieldT: 0, air: false, vy: 0, airT: 0, item: null, itemRoll: 0, itemCd: 0, slipT: 0, skP: null, vf: 0, vl: 0 };
}
function startRace(net) {
  if (net) { if (TRACKS[net.track]) SAVE.track = net.track; SAVE.mode = 'race'; NET.snaps = {}; NET.sendT = 0; }
  buildTrack(SAVE.track);
  const tut = !net && SAVE.mode === 'tut';
  let me = null, racers = [];
  if (net) { // 🌐 online: real racers from the room, plus rivals that the host drives
    for (const m of net.roster || []) { const mine = m.pid === NET.myPid, c = newRacer(mine ? 'You' : String(m.name || 'Racer').slice(0, 14), CARS[m.car] || CARS.volt, PAINTS[m.paint | 0] ?? PAINTS[0], false, clamp(m.slot | 0, 0, 7), mine ? SAVE.glow : (GLOWS[m.glow] ? m.glow : 'none')); if (mine) me = c; else c.net = m.pid; racers.push(c); }
    for (const b of net.bots || []) { const host = NET.role === 'host', c = newRacer(String(b.name || 'Rival').slice(0, 14), CARS[b.car] || CARS.volt, PAINTS[b.paint | 0] ?? PAINTS[0], host, clamp(b.slot | 0, 0, 7)); if (host) c.bid = b.pid; else c.net = b.pid; racers.push(c); }
    if (!me) { me = newRacer('You', CARS[SAVE.car], PAINTS[SAVE.paint] ?? PAINTS[0], false, 0, SAVE.glow); racers.unshift(me); }
  } else { me = newRacer('You', CARS[SAVE.car], PAINTS[SAVE.paint] ?? PAINTS[0], false, SAVE.mode === 'race' || SAVE.mode === 'elim' ? 7 : 0, SAVE.glow); racers.push(me); }
  if (!net && (SAVE.mode === 'race' || SAVE.mode === 'elim')) { const names = RIVALS.slice().sort(() => Math.random() - 0.5); const keys = Object.keys(CARS);
    for (let i = 0; i < 7; i++) racers.push(newRacer(names[i], CARS[keys[i % keys.length]], PAINTS[(i + 1 + SAVE.paint) % PAINTS.length], true, i)); }
  R = { online: !!net, racers, me, t: tut ? -2.5 : -3.5, done: false, fin: 0, dScore: 0, dMul: 1, dT: 0, dIdle: 0, driftBank: 0, dShowT: 0, smash: 0, tut: tut ? { i: 0, p: 0, started: false } : null, elim: !net && SAVE.mode === 'elim' ? { t: 20, warn: false } : null };
  clearFx(); setupGhost(); $('tutBox').classList.toggle('hide', !tut); $('hItem').classList.add('hide'); $('drift').textContent = ''; $('hLap').style.visibility = tut ? 'hidden' : ''; $('big').textContent = '';
  state = 'race'; $('menu').classList.add('hide'); $('hud').classList.remove('hide'); if (isTouch) $('touch').classList.remove('hide');
  $('resOv').classList.add('hide'); $('pauseOv').classList.add('hide');
  $('againBtn').textContent = net ? '🌐 BACK TO ROOM' : '↻ RACE AGAIN';
  audio(); camSnap = true;
}
function quitToMenu() { setTimeout(() => { try { window.__nbUpd && window.__nbUpd(); } catch (e) {} }, 1200); state = 'menu'; R = null; clearWorld(); buildTrack(SAVE.track); $('menu').classList.remove('hide'); $('hud').classList.add('hide'); $('touch').classList.add('hide'); $('resOv').classList.add('hide'); $('pauseOv').classList.add('hide'); renderMenu(); engineVol(0); }

/* ---------- physics ---------- */
function nearestSample(c) { let best = c.si, bd = 1e9; for (let k = -20; k <= 20; k++) { const i = ((c.si + k) % TR.N + TR.N) % TR.N, s = TR.S[i], d = (s.x - c.x) ** 2 + (s.z - c.z) ** 2; if (d < bd) { bd = d; best = i; } } return best; }
const NOCTL = { steer: 0, gas: 0, brake: 0, drift: false, nitro: false };
function stepCar(c, dt, ctl) {
  const sp = c.spec, spinning = c.spinT > 0;
  if (spinning) { c.spinT = Math.max(0, c.spinT - dt); c.spinA = c.spinDir * Math.PI * 4 * (1 - c.spinT / c.spinDur); ctl = NOCTL; } else c.spinA = 0;
  c.shieldT = Math.max(0, c.shieldT - dt);
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = fz, rz = -fx;
  let vf = c.vx * fx + c.vz * fz, vl = c.vx * rx + c.vz * rz;
  const boosting = !spinning && (c.boostT > 0 || (ctl.nitro && c.nitro > 0.02));
  if (ctl.nitro && c.nitro > 0.02 && c.boostT <= 0) c.nitro = Math.max(0, c.nitro - dt * 0.32);
  if (!c.ai && ADM.nitro) c.nitro = 1;
  c.boostT = Math.max(0, c.boostT - dt);
  const top = sp.top * (boosting ? 1.32 : 1) * (c.slipT > 0.4 ? 1.08 : 1) * (c.wallT > 0 ? 0.85 : 1) * (c.ai && c.rb ? c.rb : 1);
  if (spinning) { vf *= Math.exp(-1.4 * dt); vl *= Math.exp(-2.5 * dt); c.drifting = false; }
  else {
    if (ctl.gas > 0 && !c.air) vf += sp.acc * (c.ai && c.rb ? Math.max(0.8, c.rb) : 1) * ctl.gas * (boosting ? 1.6 : 1) * (vf < top ? 1 : 0) * dt * (1 - Math.max(0, vf) / (top * 1.05));
    if (ctl.brake > 0 && !c.air) vf -= (vf > 1 ? 45 : 14) * ctl.brake * dt;
    if (!ctl.gas && !ctl.brake) vf *= Math.exp(-0.35 * dt);
    vf = Math.max(-14, vf); if (vf > top) vf = lerp(vf, top, Math.min(1, dt * 2));
    c.drifting = !c.air && ctl.drift && Math.abs(vf) > 12 && Math.abs(ctl.steer) > 0.2;
    const grip = c.air ? 0.3 : c.drifting ? 1.4 / sp.drift : sp.grip;
    vl *= Math.exp(-grip * dt);
    const sMul = Math.min(1, Math.abs(vf) / 8) * Math.sign(vf || 1) * (c.air ? 0.35 : 1);
    c.yaw -= ctl.steer * (c.ai ? 1 : SAVE.set.sens) * sp.turn * (c.drifting ? 1.35 : 1) * sMul * dt * (1 - Math.min(0.35, Math.abs(vf) / 160));
    if (c.drifting) { vl += ctl.steer * Math.abs(vf) * 0.9 * dt; if (Math.abs(vl) > 3) c.nitro = Math.min(1, c.nitro + dt * 0.22 * sp.drift); }
  }
  const nfx = Math.sin(c.yaw), nfz = Math.cos(c.yaw), nrx = nfz, nrz = -nfx;
  c.vx = nfx * vf + nrx * vl; c.vz = nfz * vf + nrz * vl;
  c.x += c.vx * dt; c.z += c.vz * dt;
  const near = c === R.me || (c.x - R.me.x) ** 2 + (c.z - R.me.z) ** 2 < 6400;
  // stay on the track: walls at the edge
  c.si = nearestSample(c); const s = TR.S[c.si], ox = c.x - s.x, oz = c.z - s.z, lat = ox * -s.tz + oz * s.tx, lim = HALFW + 1.0;
  if (Math.abs(lat) > lim) { const push = Math.abs(lat) - lim, sg = Math.sign(lat); c.x -= -s.tz * sg * push; c.z -= s.tx * sg * push;
    const vn = c.vx * -s.tz * sg + c.vz * s.tx * sg; if (vn > 0) { c.vx -= -s.tz * sg * vn * 1.4; c.vz -= s.tx * sg * vn * 1.4; } c.vx *= 0.97; c.vz *= 0.97;
    if (vn > 2 || Math.abs(vf) > 20) { c.wallT = 0.4; if (near) burst(sparks, c.x - s.tz * sg * sp.w * 0.5, c.y + 0.4, c.z + s.tx * sg * sp.w * 0.5, vn > 6 ? 14 : 2, 8, 5, 0.45); }
    if (c === R.me && vn > 6) { thud(); shake = 0.35; } }
  c.wallT = Math.max(0, c.wallT - dt);
  // ramps + airtime
  let gy = s.y;
  if (!c.air) for (const r of TR.ramps) { const dx = c.x - r.x, dz = c.z - r.z, al = dx * r.tx + dz * r.tz, la = dx * -r.tz + dz * r.tx;
    if (Math.abs(la) < r.w + 0.4 && al > -2.75 && al < 2.75 && vf > 10) { gy = s.y + (al + 2.75) / 5.5 * 1.15; if (al > 2.1) { c.air = true; c.vy = r.big ? 5 + vf * 0.23 : 3 + vf * 0.17; c.airT = 0; c.y = gy; if (c === R.me) whoosh(); } } }
  if (c.air) { c.vy -= 30 * dt; c.y += c.vy * dt; c.airT += dt; if (c.y <= s.y) { c.y = s.y; c.air = false; landed(c, near); } }
  else c.y = lerp(c.y, gy, Math.min(1, dt * (gy > s.y + 0.05 ? 30 : 10)));
  // Sunset Docks: missed the jump? you're in the water
  if (TR.water && !c.air && c.si >= TR.water.a && c.si < TR.water.b) { vf *= Math.exp(-2.6 * dt); const k2 = Math.exp(-2.6 * dt); c.vx *= k2; c.vz *= k2; if (near && Math.random() < 0.6) smoke.emit(c.x + (Math.random() - .5) * 2, c.y + 0.3, c.z + (Math.random() - .5) * 2, (Math.random() - .5) * 3, 2 + Math.random() * 3, (Math.random() - .5) * 3, 0.6); if (c === R.me && !c.splashed) { c.splashed = true; toast('💦 SPLASH! Hit the ramp to jump it'); thud(); } }
  else if (c.splashed && !(TR.water && c.si >= TR.water.a && c.si < TR.water.b)) c.splashed = false;
  // boost pads
  if (!c.air) for (const p of TR.pads) if ((p.x - c.x) ** 2 + (p.z - c.z) ** 2 < 6) { if (c.boostT <= 0 && c === R.me) { whoosh(); toast('BOOST!'); R.padHit = true; } c.boostT = Math.max(c.boostT, 1.2); }
  // laps
  const prev = c.prevSi == null ? c.si : c.prevSi; c.prevSi = c.si;
  if (Math.abs(c.si - TR.N / 2) < 20) c.half = true;
  if (prev > TR.N - 40 && c.si < 40 && c.half) { c.half = false; c.lap++; const lt = R.t - c.lapStart; if (c === R.me) ghostLap(c.lap, lt); if (c.lap > 1 && lt > 5) c.bestLap = c.bestLap ? Math.min(c.bestLap, lt) : lt; c.lapStart = R.t; }
  c.prog = c.lap * TR.N + c.si;
  // visuals
  c.v.g.position.set(c.x, c.y, c.z); c.v.g.rotation.y = c.yaw + c.spinA + (c.drifting ? -ctl.steer * 0.25 : 0); c.v.g.rotation.x = c.air ? clamp(-c.vy * 0.025, -0.35, 0.35) : 0;
  const spin = vf * dt / 0.42; for (const w of c.v.wheels) w.rotation.x += spin;
  const brk = ctl.brake > 0.1 && !spinning; if (brk !== c.brk) { c.brk = brk; for (const t of c.v.tails) { t.material.opacity = brk ? 1 : 0.8; t.scale.set(brk ? 1.6 : 0.9, brk ? 1 : 0.6, 1); } }
  c.v.flame.visible = boosting; if (boosting) c.v.flame.scale.set(1, 0.7 + Math.random() * 0.6, 1);
  const sh = c.v.shield; sh.visible = c.shieldT > 0 && (c.shieldT > 1.5 || Math.floor(c.shieldT * 8) % 2 === 0); if (sh.visible) sh.scale.setScalar(1 + Math.sin(R.t * 8) * 0.04);
  // skid marks + tyre smoke
  const skid = near && !c.air && (c.drifting || spinning || (ctl.brake > 0.5 && vf > 14) || Math.abs(vl) > 4.5);
  if (skid) { const bx = c.x - nfx * sp.l * 0.32, bz = c.z - nfz * sp.l * 0.32, wx = nrx * sp.w * 0.45, wz = nrz * sp.w * 0.45, cur = [bx - wx, bz - wz, bx + wx, bz + wz];
    if (!c.skP) c.skP = cur; else if ((cur[0] - c.skP[0]) ** 2 + (cur[1] - c.skP[1]) ** 2 > 0.5) { addSkid(c.skP[0], c.skP[1], cur[0], cur[1], c.y + 0.04); addSkid(c.skP[2], c.skP[3], cur[2], cur[3], c.y + 0.04); c.skP = cur; }
    if (Math.random() < 0.7) for (const k of [0, 2]) smoke.emit(cur[k], c.y + 0.3, cur[k + 1], c.vx * 0.15 + (Math.random() - .5) * 2, 0.5 + Math.random(), c.vz * 0.15 + (Math.random() - .5) * 2, 0.7 + Math.random() * 0.6); }
  else c.skP = null;
  c.vf = vf; c.vl = vl;
  return vf;
}
function landed(c, near) {
  if (near) burst(sparks, c.x, c.y + 0.2, c.z, c.airT > 0.6 ? 16 : 6, 9, 4, 0.4);
  if (c !== R.me) return; R.airHit = true;
  if (c.airT > 0.65) { META.bump('bigair'); c.nitro = Math.min(1, c.nitro + 0.25); R.driftBank += 300; shake = 0.45; thud(); toast('🚀 BIG AIR! +NITRO'); } else shake = 0.2;
}
function spinOut(c, dur, fromItem) {
  if (c.shieldT > 0) { if (fromItem) c.shieldT = 0; return false; }
  if (c.spinT > 0) return false;
  c.spinT = c.spinDur = dur; c.spinDir = Math.random() < 0.5 ? -1 : 1; c.boostT = 0;
  if (c === R.me) { shake = 0.5; tone(160, 0.35, 'sawtooth', 0.08); if (R.dScore) { R.dScore = 0; R.dMul = 1; R.dShowT = 1; R.dShowTxt = 'DRIFT LOST'; } }
  return true;
}
/* ---------- items ---------- */
const ITEMS = { turbo: '🚀', shock: '⚡', shield: '🛡️' }, ITEMK = Object.keys(ITEMS);
function giveItem(c) { c.item = ITEMK[(Math.random() * 3) | 0]; c.itemRoll = c === R.me ? 0.8 : 0; c.itemCd = 1 + Math.random() * 4; if (c === R.me) tone(660, 0.12, 'triangle', 0.1); }
function useItem(c) {
  if (!R || state !== 'race' || !c.item || c.itemRoll > 0 || R.t < 0 || c.spinT > 0 || c.finished) return;
  const it = c.item; c.item = null; if (c === R.me) R.usedItem = true;
  if (it === 'turbo') { c.boostT = Math.max(c.boostT, 2.2); if (c === R.me) { whoosh(); toast('🚀 TURBO!'); } }
  else if (it === 'shield') { c.shieldT = 7; if (c === R.me) { tone(520, 0.3, 'sine', 0.15); toast('🛡️ SHIELD UP'); } }
  else { let tgt = null, bd = 1e9;
    for (const o of R.racers) { if (o === c || o.finished) continue; const d = o.prog - c.prog, sc = d > 0 ? d : 40 - d * 3; if (Math.abs(d) < TR.N * 0.4 && sc < bd) { bd = sc; tgt = o; } }
    if (tgt) { const hit = R.online && tgt.net ? (sendZap(tgt, c === R.me ? myInfo().name : c.name), true) : spinOut(tgt, 1.3, true); if (hit && c === R.me) META.bump('shocks'); for (let k = 0; k < 40; k++) zap.emit(tgt.x + (Math.random() - .5) * 2, tgt.y + 0.3 + Math.random() * 2.5, tgt.z + (Math.random() - .5) * 2, (Math.random() - .5) * 8, Math.random() * 6, (Math.random() - .5) * 8, 0.5 + Math.random() * 0.4);
      if (c === R.me) toast(hit ? '⚡ SHOCKED ' + tgt.name.toUpperCase() + '!' : '🛡️ ' + tgt.name + ' blocked it'); else if (tgt === R.me) toast(hit ? '⚡ ' + c.name.toUpperCase() + ' SHOCKED YOU!' : '🛡️ BLOCKED ' + c.name.toUpperCase() + '!');
      if (c === R.me || tgt === R.me) tone(1200, 0.25, 'sawtooth', 0.07); }
    else if (c === R.me) toast('⚡ nobody close enough'); }
}
function aiItem(c, dt) { if (!c.item || c.finished) return; c.itemCd -= dt; if (c.itemCd > 0) return;
  if (c.item === 'shock' && !R.racers.some(o => o !== c && !o.finished && o.prog > c.prog && o.prog - c.prog < 90)) { c.itemCd = 0.6; return; } useItem(c); }
function aiControl(c, dt) {
  c.laneT -= dt; if (c.laneT <= 0) { c.laneT = 2 + Math.random() * 3; c.lane = (Math.random() - 0.5) * 9; }
  const spd = Math.hypot(c.vx, c.vz), look = 10 + Math.floor(spd * 0.35), tp = trackPoint(c.si + look, c.lane);
  const want = Math.atan2(tp.x - c.x, tp.z - c.z), d = angDiff(c.yaw, want);
  const a = TR.S[c.si], b = TR.S[(c.si + 35) % TR.N], curv = Math.abs(angDiff(Math.atan2(a.tx, a.tz), Math.atan2(b.tx, b.tz)));
  // adaptive rivals: if you're ahead of a rival it pushes harder (up to ~18% faster) to catch you,
  // if it's way ahead of you it eases off (down to ~25% slower) so you can get back in the race
  const gapM = (R.me.prog - c.prog) * 1.5, rbWant = 1 + clamp(gapM / 350, -0.25, 0.18);
  c.rb = lerp(c.rb || 1, rbWant, Math.min(1, dt * 0.8)); const rb = c.rb;
  if (gapM > 120) { c.nitro = Math.min(1, c.nitro + dt * 0.04); c.nitroCd -= dt; } // far behind you: extra nitro
  const target = c.spec.top * c.skill * rb * (1 - clamp(curv * 0.55, 0, 0.45));
  c.nitroCd -= dt; let nitro = false; if (c.nitroCd <= 0 && curv < 0.15 && c.nitro > 0.3) { nitro = true; if (c.nitroCd < -1.6) c.nitroCd = 6 + Math.random() * 6; }
  return { steer: clamp(-d * 2.2, -1, 1), gas: spd < target ? 1 : 0, brake: spd > target + 6 ? 0.6 : 0, drift: curv > 0.5 && spd > 30, nitro };
}
const circ = c => { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), o = c.spec.l * 0.26, r = c.spec.w * 0.6; return [[c.x + fx * o, c.z + fz * o, r], [c.x - fx * o, c.z - fz * o, r]]; };
function collideCars() { const rs = R.racers;
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], b = rs[j];
    if (a.out || b.out || (b.x - a.x) ** 2 + (b.z - a.z) ** 2 > 40 || Math.abs(a.y - b.y) > 1.3) continue;
    let best = null; for (const A of circ(a)) for (const B of circ(b)) { const dx = B[0] - A[0], dz = B[1] - A[1], d = Math.hypot(dx, dz), m = A[2] + B[2]; if (d > 0 && d < m && (!best || m - d > best.p)) best = { p: m - d, nx: dx / d, nz: dz / d, px: (A[0] + B[0]) / 2, pz: (A[1] + B[1]) / 2 }; }
    if (!best) continue; const { p, nx, nz } = best;
    a.x -= nx * p / 2; a.z -= nz * p / 2; b.x += nx * p / 2; b.z += nz * p / 2;
    const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rv < 0) { let ka = 0.65, kb = 0.65; if (a.shieldT > 0 && b.shieldT <= 0) { ka = 0.2; kb = 1.4; } else if (b.shieldT > 0 && a.shieldT <= 0) { ka = 1.4; kb = 0.2; } a.vx += nx * rv * ka; a.vz += nz * rv * ka; b.vx -= nx * rv * kb; b.vz -= nz * rv * kb; }
    const me = a === R.me || b === R.me;
    if (rv < -3 && (me || (a.x - R.me.x) ** 2 + (a.z - R.me.z) ** 2 < 6400)) burst(sparks, best.px, (a.y + b.y) / 2 + 0.5, best.pz, Math.min(24, Math.round(-rv * 1.5)), 10, 5, 0.45);
    if (rv < -11) { const sa = Math.abs(Math.sin(a.yaw) * nx + Math.cos(a.yaw) * nz), sb = Math.abs(Math.sin(b.yaw) * nx + Math.cos(b.yaw) * nz);
      let v = sa < sb ? a : b; if (a.shieldT > 0 && b.shieldT <= 0) v = b; else if (b.shieldT > 0 && a.shieldT <= 0) v = a;
      if ((v === a ? sa : sb) < 0.6 || v.shieldT <= 0 && (a.shieldT > 0 || b.shieldT > 0)) { if (spinOut(v, 0.9) && me) toast(v === R.me ? 'SPUN OUT!' : '💥 TAKEDOWN!'); } }
    if (me && rv < -4) { thud(); shake = Math.max(shake, Math.min(0.6, -rv * 0.03)); } } }

/* ---------- loop ---------- */
let last = performance.now(), camSnap = true, shake = 0;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function placeOrdinal(n) { return n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : (n % 10 < 4 ? n % 10 : 0)]); }
function fmt(t) { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); }
function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  pollPad();
  if (state === 'race' && R) stepRace(dt);
  if (XMAS) XM.tick(dt, camera); if (NY) FW.tick(dt, camera);
  else if (state === 'menu' && TR) { menuT += dt * 0.05; const i = Math.floor((menuT % 1) * TR.N), s = TR.S[i]; camera.position.set(s.x - s.tx * 18 + s.tz * 10, s.y + 9, s.z - s.tz * 18 - s.tx * 10); camera.lookAt(s.x, s.y + 1, s.z); }
  renderFrame(dt);
}
function stepRace(dt) {
  R.t += dt; const me = R.me;
  // countdown
  if (R.t < 0) { const n = Math.ceil(-R.t); $('big').textContent = n <= 3 ? n : ''; if (n !== R.cd) { R.cd = n; if (n <= 3) beep(n === 0 ? 880 : 440); } }
  else if (!R.go) { R.go = true; $('big').textContent = 'GO!'; beep(880, 0.4); for (const c of R.racers) c.lapStart = 0; setTimeout(() => { if ($('big').textContent === 'GO!') $('big').textContent = ''; }, 900); }
  const racing = R.t >= 0;
  // slipstream: tuck in behind a car for extra top speed + nitro
  for (const c of R.racers) { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); let tuck = false;
    if (c.vf > 22 && !c.air) for (const o of R.racers) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, d2 = dx * dx + dz * dz; if (d2 < 9 || d2 > 420) continue; if ((dx * fx + dz * fz) / Math.sqrt(d2) > 0.96) { tuck = true; break; } }
    c.slipT = tuck ? c.slipT + dt : Math.max(0, c.slipT - dt * 2); if (tuck && c.slipT > 0.4) c.nitro = Math.min(1, c.nitro + dt * 0.06); }
  if (me.slipT > 0.4 && !R.slipOn) { R.slipOn = true; toast('💨 SLIPSTREAM'); } else if (me.slipT === 0) R.slipOn = false;
  if (me.itemRoll > 0) me.itemRoll -= dt;
  for (const c of R.racers) {
    if (c.net) { stepNetCar(c, dt); continue; }
    if (c.ai && racing) aiItem(c, dt);
    let ctl = { steer: 0, gas: 0, brake: 0, drift: false, nitro: false };
    if (racing && !c.finished) ctl = c.ai ? aiControl(c, dt) : { steer: input.steer, gas: input.gas, brake: input.brake, drift: input.drift, nitro: input.nitro };
    if (c.out) ctl = NOCTL; else if (c.finished) ctl = c.ai ? Object.assign(aiControl(c, dt), { gas: 0.5, nitro: false }) : { steer: 0, gas: 0, brake: 0.2, drift: false, nitro: false };
    const vf = stepCar(c, dt, ctl);
    if (!R.tut && !R.elim && !c.finished && c.lap > LAPS) { c.finished = true; c.time = R.t; R.fin++; c.place = R.fin; if (c === me) finishRace(); }
    if (c === me) R.meVf = vf;
  }
  if (R.elim && racing) stepElim(dt);
  collideCars(); if (R.online && NET.role !== 'off') netTick(dt);
  stepWorldBits(dt); stepGhost(dt);
  // drift score combo
  if (racing && !me.finished) {
    if (me.drifting && Math.abs(me.vl) > 2.5) { R.dT += dt; R.dIdle = 0; R.dScore += Math.abs(me.vl) * dt * 22 * R.dMul; if (R.dT > 1.4 * R.dMul && R.dMul < 5) { R.dMul++; tone(500 + R.dMul * 120, 0.08, 'triangle', 0.08); } }
    else if (R.dScore > 0) { R.dIdle += dt;
      if (me.wallT > 0.35) { R.dShowTxt = 'DRIFT LOST'; R.dShowT = 1; R.dScore = 0; R.dMul = 1; R.dT = 0; }
      else if (R.dIdle > 0.6) { const n = Math.round(R.dScore); R.driftBank += n; if (n >= 2000) META.unlock('drift'); R.dShowTxt = '+' + n.toLocaleString() + (n > 2500 ? ' INSANE DRIFT!' : n > 1000 ? ' GREAT DRIFT' : ''); R.dShowT = 1.2; R.dScore = 0; R.dMul = 1; R.dT = 0; } } }
  R.dShowT = Math.max(0, R.dShowT - dt);
  const dtxt = R.dScore > 0 ? Math.round(R.dScore).toLocaleString() + (R.dMul > 1 ? ' ×' + R.dMul : '') + '<small>DRIFT</small>' : R.dShowT > 0 ? R.dShowTxt : '';
  if (dtxt !== R.dLast) { $('drift').innerHTML = dtxt; R.dLast = dtxt; }
  // item HUD
  const itxt = me.item ? (me.itemRoll > 0 ? ITEMS[ITEMK[Math.floor(R.t * 14) % 3]] : ITEMS[me.item]) + '|' + (me.itemRoll > 0 ? '…' : padActive ? 'Ⓨ' : isTouch ? 'TAP ⚡' : 'PRESS E') : '';
  if (itxt !== R.iLast) { R.iLast = itxt; $('hItem').classList.toggle('hide', !itxt); if (itxt) { const [ic, tx] = itxt.split('|'); $('itemIco').textContent = ic; $('itemTxt').textContent = tx; } $('tItem').style.opacity = me.item ? 1 : 0.35; }
  if (R.tut) stepTut(dt);
  // HUD
  const order = R.racers.slice().sort((a, b) => (b.finished - a.finished) || (a.finished && b.finished ? a.place - b.place : b.prog - a.prog));
  const pos = order.indexOf(me) + 1;
  $('hPos').innerHTML = R.tut ? '🎓' : (SAVE.mode === 'trial' ? '⏱' : placeOrdinal(pos)) + (SAVE.mode === 'trial' ? '' : '<small>/' + R.racers.length + '</small>');
  if (R.elim) { $('lapN').textContent = Math.max(1, me.lap); $('lapT').textContent = '💥 next out in ' + Math.ceil(Math.max(0, R.elim.t)) + 's · ' + R.racers.filter(c => !c.out).length + ' left'; }
  else { $('lapN').textContent = clamp(me.lap, 1, LAPS); $('lapT').textContent = fmt(Math.max(0, R.t)) + (me.bestLap ? ' · best ' + fmt(me.bestLap) : ''); }
  const kmh = Math.abs(Math.round((R.meVf || 0) * 3.6)); $('spd').textContent = SAVE.set.units === 'mph' ? Math.round(kmh * 0.621) : kmh; $('nitro').firstElementChild.style.width = Math.round(me.nitro * 100) + '%';
  engine(kmh, input.gas);
  if (SAVE.set.mini) drawMini();
  // camera
  const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw), boost = me.boostT > 0 || (input.nitro && me.nitro > 0.02), dist = (7.5 + Math.min(3, kmh / 80)) * SAVE.set.cam;
  const want = new THREE.Vector3(me.x - fx * dist, me.y + 3.2 * Math.sqrt(SAVE.set.cam), me.z - fz * dist), look = new THREE.Vector3(me.x + fx * 6, me.y + 1, me.z + fz * 6);
  if (camSnap) { camPos.copy(want); camLook.copy(look); camSnap = false; } else { camPos.lerp(want, Math.min(1, dt * 6)); camLook.lerp(look, Math.min(1, dt * 10)); }
  shake = Math.max(0, shake - dt * 2); camera.position.copy(camPos).add(new THREE.Vector3((Math.random() - .5) * shake, (Math.random() - .5) * shake, 0)); camera.lookAt(camLook);
  const fov = 66 + Math.min(16, kmh / 14) + (boost ? 8 : 0); if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = lerp(camera.fov, fov, Math.min(1, dt * 4)); camera.updateProjectionMatrix(); }
  sun.position.set(me.x + 60, 140, me.z + 40); sun.target.position.set(me.x, 0, me.z);
}
function stepWorldBits(dt) {
  for (const p of TR.props) {
    if (p.live) { p.t += dt; p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < p.hy && p.vy < 0) { p.y = p.hy; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; p.wx *= 0.6; p.wz *= 0.6; }
      p.m.rotation.x += p.wx * dt; p.m.rotation.z += p.wz * dt; p.m.position.set(p.x, p.y, p.z);
      if (p.t > 7) { p.live = false; p.x = p.hx; p.y = p.hy; p.z = p.hz; p.m.rotation.set(0, 0, 0); p.m.position.set(p.x, p.y, p.z); } continue; }
    for (const c of R.racers) { if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 > p.r * p.r || c.y - p.hy > 1.5) continue; const spd = Math.hypot(c.vx, c.vz); if (spd < 3) continue;
      p.live = true; p.t = 0; p.vx = c.vx * 1.15 + (Math.random() - .5) * 5; p.vz = c.vz * 1.15 + (Math.random() - .5) * 5; p.vy = 4 + spd * 0.18; p.wx = (Math.random() - .5) * 14; p.wz = (Math.random() - .5) * 14;
      const k = p.heavy ? 0.88 : 0.97; c.vx *= k; c.vz *= k;
      if (c === R.me) { tone(p.heavy ? 90 : 200, 0.12, 'triangle', 0.18); R.smash++; META.bump('cones'); if (p.heavy) { shake = Math.max(shake, 0.25); burst(sparks, p.x, p.y, p.z, 10, 8, 5, 0.4); } }
      break; } }
  for (const b of TR.boxes) {
    if (b.t > 0) { b.t -= dt; b.m.visible = b.t < 0.5; b.m.scale.setScalar(clamp(1 - b.t * 2, 0.01, 1)); continue; }
    b.m.rotation.y += dt * 1.6; b.m.position.y = b.y + Math.sin(R.t * 3 + b.x) * 0.15;
    for (const c of R.racers) { if ((c.x - b.x) ** 2 + (c.z - b.z) ** 2 > 5 || Math.abs(c.y - b.y) > 2.5) continue; b.t = 4; b.m.visible = false; burst(zap, b.x, b.y, b.z, 14, 6, 4, 0.5); if (!c.item || (c === R.me && ADM.items)) giveItem(c); break; } }
  smoke.update(dt); sparks.update(dt); zap.update(dt);
  if (skidDirty) { skidGeo.attributes.position.needsUpdate = true; skidDirty = false; }
}
/* ---------- tutorial ---------- */
const TK = (k, t) => isTouch ? t : k;
const TUT = [
  { t: () => TK('Hold W or ↑ to hit the gas', 'Hold GAS to speed up'), need: 2, f: (me, dt) => input.gas > 0 && me.vf > 6 ? dt : 0 },
  { t: () => TK('Steer with A / D (or ← →)', 'Steer with ◀ ▶'), need: 2.5, f: (me, dt) => Math.abs(input.steer) > 0.2 && me.vf > 6 ? dt : 0 },
  { t: () => TK('Hold SPACE while turning to DRIFT', 'Hold DRIFT while steering to slide'), need: 1.8, f: (me, dt) => me.drifting ? dt : 0 },
  { t: () => TK('Drifting fills NITRO — hold SHIFT to blast off', 'Drifting fills NITRO — hold NITRO to blast off'), need: 1.5, start: me => { me.nitro = 1; }, f: (me, dt) => input.nitro && me.nitro > 0.02 ? dt : 0 },
  { t: () => 'Drive through a ⚡ item box just ahead', need: 1, start: me => TR.addBoxRow(me.si + 55), f: me => me.item ? 1 : 0 },
  { t: () => TK('Press E to use your item (🚀 turbo · ⚡ shock · 🛡️ shield)', 'Tap ⚡ to use your item (🚀 turbo · ⚡ shock · 🛡️ shield)'), need: 1, start: me => { R.usedItem = false; if (!me.item) giveItem(me); }, f: () => R.usedItem ? 1 : 0 },
  { t: () => 'Drive over the glowing blue boost pads ahead', need: 1, start: me => { R.padHit = false; for (const o of [-4.5, 0, 4.5]) TR.addPad(me.si + 55, o); }, f: () => R.padHit ? 1 : 0 },
  { t: () => 'Hit the ramp ahead at full speed — BIG AIR!', need: 1, start: me => { R.airHit = false; TR.addRamp(me.si + 75, 0, HALFW * 2 - 1); }, f: () => R.airHit ? 1 : 0 },
  { t: () => TK('Tap S or ↓ to brake', 'Hold BRAKE to slow down'), need: 0.8, f: (me, dt) => input.brake > 0 && me.vf > 3 ? dt : 0 },
];
function stepTut(dt) {
  const T = R.tut, st = TUT[T.i]; if (!st || R.done) return;
  if (!T.started) { T.started = true; T.p = 0; if (st.start) st.start(R.me); $('tutStep').textContent = 'STEP ' + (T.i + 1) + ' / ' + TUT.length; $('tutTxt').textContent = st.t(); $('tutBar').style.width = '0%'; }
  if (R.t < 0) return;
  T.p += st.f(R.me, dt); $('tutBar').style.width = Math.min(100, T.p / st.need * 100) + '%';
  if (T.p >= st.need) { tone(880, 0.15, 'triangle', 0.12); T.i++; T.started = false; if (T.i >= TUT.length) tutDone(); }
}
function tutDone() {
  const first = !SAVE.tutDone; SAVE.tutDone = true; if (first) SAVE.coins += 250; SAVE.mode = 'race'; save(); R.done = true;
  $('tutBox').classList.add('hide'); $('big').textContent = '🎓'; beep(880, 0.4);
  setTimeout(() => { if (!R) return; $('resList').textContent = ''; $('resTitle').textContent = '🎓 Tutorial complete!';
    $('resInfo').textContent = (first ? '+◎ 250 coins · ' : '') + "You're ready! Drift for nitro, grab ⚡ boxes, smash cones and go win some races."; $('resOv').classList.remove('hide'); $('big').textContent = ''; }, 1200);
}
function stepElim(dt) {
  const E = R.elim, me = R.me, live = R.racers.filter(c => !c.out); if (live.length < 2) return;
  live.sort((a, b) => a.prog - b.prog); E.t -= dt;
  if (E.t < 4 && !E.warn && live[0] === me && !me.finished) { E.warn = true; toast('⚠️ You\'re in last! Pass someone!'); tone(330, 0.15, 'square', 0.1); }
  if (E.t > 0) return;
  const out = live[0]; out.out = true; out.finished = true; out.place = live.length; out.time = R.t; out.v.g.visible = false; E.t = 20; E.warn = false;
  burst(sparks, out.x, out.y + 0.6, out.z, 40, 16, 9, 0.8); burst(zap, out.x, out.y + 0.6, out.z, 24, 10, 6, 0.7);
  toast('💥 ' + (out === me ? 'You\'re' : out.name + ' is') + ' OUT! · ' + (live.length - 1) + ' left'); tone(120, 0.25, 'sawtooth', 0.14);
  if (out === me) { shake = Math.max(shake, 0.4); finishRace(); return; }
  if (live.length === 2) { const w = live[1]; w.finished = true; w.place = 1; w.time = R.t; if (w === me) finishRace(); else if (me.out) {} }
}
function finishRace() {
  const me = R.me, place = me.place, trial = SAVE.mode === 'trial';
  if (R.dScore > 0) { R.driftBank += Math.round(R.dScore); R.dScore = 0; }
  const dc = Math.min(200, Math.floor(R.driftBank / 150)), earn = (trial ? 20 : [0, 130, 85, 60, 35, 25, 20, 15, 10][place] || 10) + Math.floor(dc / 2); // tuned down: coins were too easy
  SAVE.coins += earn; if (!trial && place === 1) SAVE.wins++;
  const key = SAVE.track; const newBest = !R.elim && !!me.time && (!SAVE.best[key] || me.time < SAVE.best[key]); if (newBest) SAVE.best[key] = me.time; if (me.bestLap && (!SAVE.bestLap[key] || me.bestLap < SAVE.bestLap[key])) SAVE.bestLap[key] = me.bestLap; SAVE.stats.races++; if (!SAVE.stats.tracks.split(',').includes(key)) SAVE.stats.tracks += (SAVE.stats.tracks ? ',' : '') + key; save(); META.check();
  $('big').textContent = trial ? 'FINISH' : placeOrdinal(place) + '!';
  setTimeout(() => {
    if (!R) return; const list = $('resList'); list.textContent = '';
    const ek = c => c.out ? c.place : c.place === 1 ? 1 : 1.5, order = R.racers.slice().sort(R.elim ? (a, b) => ek(a) - ek(b) || b.prog - a.prog : (a, b) => (a.finished && b.finished ? a.place - b.place : b.finished - a.finished || b.prog - a.prog));
    order.forEach((c, i) => { const d = document.createElement('div'); if (c === me) d.className = 'me'; d.innerHTML = '<span></span><span></span><span></span>'; d.children[0].textContent = (i + 1) + '.'; d.children[1].textContent = c.name; d.children[2].textContent = R.elim ? (c.out ? '💥 Out' : c.place === 1 ? '🏆 Last one standing' : 'Still racing') : c.finished ? fmt(c.time) : 'Lap ' + clamp(c.lap, 1, LAPS); list.appendChild(d); });
    $('resTitle').textContent = trial ? 'Time Trial' : place === 1 ? (R.elim ? '🏆 Last car standing!' : '🏆 You won!') : R.elim ? '💥 Knocked out in ' + placeOrdinal(place) : 'You finished ' + placeOrdinal(place);
    $('resInfo').textContent = '+◎ ' + earn + ' coins' + (dc ? ' (◎ ' + dc + ' drift bonus)' : '') + (R.smash ? ' · 🧡 ' + R.smash + ' cones smashed' : '') + ' · ' + (R.elim ? '💥 Elimination · ' + TRACKS[key].n + ' ' : newBest ? 'NEW best time on ' + TRACKS[key].n + '! ' : SAVE.best[key] ? 'Best: ' + fmt(SAVE.best[key]) + ' ' : '') + (me.bestLap ? '· best lap ' + fmt(me.bestLap) : '');
    $('resOv').classList.remove('hide'); $('big').textContent = '';
  }, 1800);
}
function drawMini() {
  const cv = $('mini'), g = cv.getContext('2d'), W = cv.width; g.clearRect(0, 0, W, W);
  if (!TR.mini) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const s of TR.S) { a = Math.min(a, s.x); b = Math.max(b, s.x); c = Math.min(c, s.z); d = Math.max(d, s.z); } const sc = (W - 40) / Math.max(b - a, d - c); TR.mini = { a, c, sc, ox: (W - (b - a) * sc) / 2, oz: (W - (d - c) * sc) / 2 }; }
  const m = TR.mini, P = (x, z) => [m.ox + (x - m.a) * m.sc, W - (m.oz + (z - m.c) * m.sc)];
  g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineJoin = 'round'; g.beginPath(); TR.S.forEach((s, i) => { const [x, y] = P(s.x, s.z); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.stroke();
  for (const c of R.racers) { const [x, y] = P(c.x, c.z); g.fillStyle = c === R.me ? '#ffd23f' : '#ff4f6d'; g.beginPath(); g.arc(x, y, c === R.me ? 9 : 6, 0, 7); g.fill(); }
}
let toastT = 0; function toast(t) { $('toast').textContent = t; clearTimeout(toastT); toastT = setTimeout(() => $('toast').textContent = '', 900); }

/* ---------- audio ---------- */
let AC = null, eng = null, engG = null, MGAIN = null;
function MASTER() { if (!MGAIN) { MGAIN = AC.createGain(); MGAIN.gain.value = SAVE.set.vol; MGAIN.connect(AC.destination); } return MGAIN; }
function audio() {
  try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); eng = AC.createOscillator(); eng.type = 'sawtooth'; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; engG = AC.createGain(); engG.gain.value = 0; eng.connect(f); f.connect(engG); engG.connect(MASTER()); eng.start(); }
    if (AC.state === 'suspended') AC.resume(); } catch (e) {}
}
function engine(kmh, thr) { if (!eng) return; eng.frequency.setTargetAtTime(48 + kmh * 0.9 + (thr ? 12 : 0), AC.currentTime, 0.05); engG.gain.setTargetAtTime(state === 'race' ? 0.035 + thr * 0.025 : 0, AC.currentTime, 0.1); }
function engineVol(v) { if (engG) engG.gain.setTargetAtTime(v, AC.currentTime, 0.1); }
function tone(f, d, type = 'sine', v = 0.12) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + d); o.connect(g); g.connect(MASTER()); o.start(); o.stop(AC.currentTime + d); }
function beep(f, d = 0.18) { tone(f, d, 'square', 0.08); }
function whoosh() { if (!AC) return; const n = AC.createBufferSource(), b = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length); n.buffer = b; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200; const g = AC.createGain(); g.gain.value = 0.25; n.connect(f); f.connect(g); g.connect(MASTER()); n.start(); }
function thud() { tone(70, 0.2, 'sine', 0.3); }

/* ---------- input ---------- */
const K = input.keys;
function keyCtl() { if (padActive) return; input.gas = (K.KeyW || K.ArrowUp) ? 1 : (isTouch && touchGas ? 1 : 0); input.brake = (K.KeyS || K.ArrowDown) ? 1 : 0; input.steer = ((K.KeyA || K.ArrowLeft) ? -1 : 0) + ((K.KeyD || K.ArrowRight) ? 1 : 0); input.drift = !!K.Space; input.nitro = !!(K.ShiftLeft || K.ShiftRight || K.KeyN); }
addEventListener('keydown', e => { if (e.target && e.target.tagName === 'INPUT') return; K[e.code] = true; if (e.code === 'Space') e.preventDefault(); if (e.code === 'Escape' || e.code === 'KeyP') togglePause(); if (e.code === 'KeyR' && state === 'race' && R) resetToTrack(R.me); if (e.code === 'KeyE' && R) useItem(R.me); keyCtl(); });
addEventListener('keyup', e => { K[e.code] = false; keyCtl(); });
function resetToTrack(c) { const s = TR.S[c.si]; c.x = s.x; c.z = s.z; c.y = s.y; c.air = false; c.spinT = 0; c.yaw = Math.atan2(s.tx, s.tz); c.vx = c.vz = 0; toast('BACK ON TRACK'); }
// touch
let touchGas = false;
function bindHold(id, on, off) { const el = $(id); const s = e => { e.preventDefault(); el.classList.add('on'); on(); audio(); }, t = e => { e.preventDefault(); el.classList.remove('on'); off(); }; el.addEventListener('touchstart', s, { passive: false }); el.addEventListener('touchend', t); el.addEventListener('touchcancel', t); el.addEventListener('mousedown', s); el.addEventListener('mouseup', t); el.addEventListener('mouseleave', t); }
let tl = false, tr = false; const tSteer = () => { input.steer = (tl ? -1 : 0) + (tr ? 1 : 0); };
bindHold('tL', () => { tl = true; tSteer(); }, () => { tl = false; tSteer(); });
bindHold('tR', () => { tr = true; tSteer(); }, () => { tr = false; tSteer(); });
bindHold('tGas', () => { touchGas = true; input.gas = 1; }, () => { touchGas = false; input.gas = 0; });
bindHold('tBrake', () => { input.brake = 1; }, () => { input.brake = 0; });
bindHold('tDrift', () => { input.drift = true; }, () => { input.drift = false; });
bindHold('tNitro', () => { input.nitro = true; }, () => { input.nitro = false; });
bindHold('tItem', () => { if (R) useItem(R.me); }, () => {});
// controller
let padActive = false, padPrev = [];
function pollPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; let g = null; for (const p of pads) if (p && p.connected) { g = p; break; } if (!g) { padActive = false; return; }
  const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.3)), val = i => g.buttons[i] ? g.buttons[i].value : 0, down = i => b(i) && !padPrev[i];
  const ax = Math.abs(g.axes[0]) > 0.12 ? g.axes[0] : 0, any = ax || b(7) || b(6) || b(0) || b(2);
  if (any) padActive = true;
  if (padActive && state === 'race') { input.steer = ax; input.gas = Math.max(val(7), b(7) ? 1 : 0); input.brake = Math.max(val(6), b(6) ? 1 : 0); input.drift = b(0); input.nitro = b(2) || b(1); }
  if (down(3) && state === 'race' && R) useItem(R.me);
  if (down(9)) togglePause();
  if (state === 'menu' && down(0) && $('lobbyOv').classList.contains('hide')) $('raceBtn').click();
  if (!$('resOv').classList.contains('hide') && down(0)) $('againBtn').click();
  for (let i = 0; i < g.buttons.length; i++) padPrev[i] = b(i);
}

/* ---------- menu ---------- */
function renderMenu() {
  try { checkPlaytime(); } catch (e) {}
  if (window.__META) window.__META.renderDaily();
  $('mCoins').textContent = '◎ ' + SAVE.coins.toLocaleString(); $('tutCard').classList.toggle('hide', !!SAVE.tutDone);
  const tl = $('trackList'); tl.textContent = '';
  for (const [k, t] of Object.entries(TRACKS)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (SAVE.track === k ? ' on' : ''); b.innerHTML = '<span></span><small></small>'; b.children[0].textContent = t.n; b.children[1].textContent = t.d; b.onclick = () => { SAVE.track = k; save(); buildTrack(k); renderMenu(); }; tl.appendChild(b); }
  $('bestTxt').textContent = SAVE.best[SAVE.track] ? 'Your best on ' + TRACKS[SAVE.track].n + ': ' + fmt(SAVE.best[SAVE.track]) + (SAVE.bestLap[SAVE.track] ? ' · best lap ' + fmt(SAVE.bestLap[SAVE.track]) : '') : 'No time set on this track yet';
  const ml = $('modeList'); ml.textContent = '';
  for (const [k, m] of Object.entries(MODES)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (SAVE.mode === k ? ' on' : ''); b.innerHTML = '<span></span><small></small>'; b.children[0].textContent = m.n; b.children[1].textContent = m.d; b.onclick = () => { SAVE.mode = k; save(); renderMenu(); }; ml.appendChild(b); }
  const cl = $('carList'); cl.textContent = ''; const mx = { top: 64, acc: 32, grip: 8.5, drift: 1.6 };
  for (const [k, c] of Object.entries(CARS)) { const own = SAVE.cars.includes(k), b = document.createElement('button'); b.type = 'button'; b.className = 'car' + (SAVE.car === k ? ' on' : '');
    b.innerHTML = '<b></b><small></small><div class="bars">' + [['Speed', c.top / mx.top], ['Accel', c.acc / mx.acc], ['Grip', c.grip / mx.grip], ['Drift', c.drift / mx.drift]].map(([n, v]) => '<span>' + n + '</span><i><b style="width:' + Math.round(v * 100) + '%"></b></i>').join('') + '</div>';
    b.children[0].textContent = c.n; b.children[1].textContent = own ? c.d : '🔒 ◎ ' + c.price.toLocaleString() + ' · ' + c.d;
    b.onclick = () => { if (!own) { if (SAVE.coins < c.price) { toastMenu('Need ◎ ' + (c.price - SAVE.coins).toLocaleString() + ' more · win races to earn coins'); return; } SAVE.coins -= c.price; SAVE.cars.push(k); META.check(); } SAVE.car = k; save(); renderMenu(); showGarageCar(); };
    cl.appendChild(b); }
  const pl = $('paintList'); pl.textContent = '';
  PAINTS.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (SAVE.paint === i ? ' on' : ''); b.style.background = '#' + p.toString(16).padStart(6, '0'); b.setAttribute('aria-label', 'Paint ' + (i + 1)); b.onclick = () => { SAVE.paint = i; save(); renderMenu(); showGarageCar(); }; pl.appendChild(b); });
  const gl = $('glowList'); gl.textContent = '';
  for (const [k, g] of Object.entries(GLOWS)) { const own = SAVE.glows.includes(k), b = document.createElement('button'); b.type = 'button'; b.className = 'glow' + (SAVE.glow === k ? ' on' : '') + (g.play ? ' playitem' : '');
    b.innerHTML = '<i></i><span></span><small></small>'; b.children[0].style.background = g.c ? '#' + g.c.toString(16).padStart(6, '0') : 'transparent'; if (g.c) b.children[0].style.boxShadow = '0 0 14px #' + g.c.toString(16).padStart(6, '0');
    b.children[1].textContent = g.n; b.children[2].textContent = own ? (SAVE.glow === k ? 'Using' : 'Owned') : g.ny ? '🎆 New Year only' : g.xmas ? '🎄 Christmas only' : g.play ? '⏱ ' + fmtT(g.play - (SAVE.playT || 0)) + ' left' : '◎ ' + g.p.toLocaleString();
    b.onclick = () => { if (!own && g.ny) { toastMenu('🎆 Free during the New Year event (Dec 31 – Jan 2)'); return; } if (!own && g.xmas) { toastMenu('🎄 Free during the Christmas event (Dec 14 – Jan 2)'); return; } if (!own && g.play) { toastMenu('⏱ Play ' + fmtT(g.play) + ' to unlock ' + g.n); return; } if (!own) { if (SAVE.coins < g.p) { toastMenu('Need ◎ ' + (g.p - SAVE.coins).toLocaleString() + ' more · win races to earn coins'); return; } SAVE.coins -= g.p; SAVE.glows.push(k); } SAVE.glow = k; save(); renderMenu(); showGarageCar(); };
    gl.appendChild(b); }
  $('playTime').textContent = '⏱ Time racing: ' + fmtT(SAVE.playT || 0) + ' · dashed underglows unlock free the longer you play';
}
/* ---------- playtime rewards: time spent racing, saved to your account ---------- */
function fmtT(sec) { sec = Math.max(0, sec | 0); const h = sec / 3600 | 0, m = (sec % 3600) / 60 | 0; return h ? h + 'h' + (m ? ' ' + m + 'm' : '') : Math.max(1, m) + 'm'; }
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' },
  { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' }, { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' }, { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }] };
/* ---------- 🌐 online races: up to 8 players in a room, empty spots filled with rivals (host runs the rivals) ---------- */
const ROOM_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ', NETMAX = 8;
const peerLib = () => window.Peer ? Promise.resolve() : loadJs('https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js');
const NET = { role: 'off', peer: null, code: '', conns: new Map(), host: null, members: [], cfg: { track: 'neon', bots: 1 }, myPid: '', snaps: {}, sendT: 0, items: [] };
const myInfo = () => ({ name: String(SAVE.name || 'Racer').slice(0, 14), car: CARS[SAVE.car] ? SAVE.car : 'volt', paint: SAVE.paint | 0, glow: GLOWS[SAVE.glow] ? SAVE.glow : 'none' });
const netMsg = t => { const m = $('netMsg'); if (m) m.textContent = t; };
function netSend(o) { if (NET.role !== 'host') return; for (const c of NET.conns.values()) { try { if (c.open) c.send(o); } catch (e) {} } }
function lobbyBroadcast() { netSend({ t: 'lobby', members: NET.members, cfg: NET.cfg, code: NET.code }); }
setInterval(() => { if (NET.role === 'host' && state === 'menu') lobbyBroadcast(); }, 2000);
async function hostRoom(tries = 0) {
  audio(); netMsg('Opening a room…'); try { await peerLib(); } catch (e) { netMsg('Could not load online play. Check your internet.'); return; }
  let code = ''; for (let i = 0; i < 4; i++) code += ROOM_CH[(Math.random() * ROOM_CH.length) | 0];
  const peer = new Peer('nbbr-' + code, { debug: 0, config: ICE });
  peer.on('error', e => { if (e && e.type === 'unavailable-id' && tries < 4) { try { peer.destroy(); } catch (x) {} hostRoom(tries + 1); } else if (NET.role !== 'host') netMsg('Could not open a room (' + (e && e.type || 'error') + '). Try again.'); });
  peer.on('open', () => {
    Object.assign(NET, { role: 'host', peer, code, conns: new Map(), myPid: 'host', snaps: {}, members: [Object.assign({ pid: 'host' }, myInfo())] }); NET.cfg = { track: SAVE.track, bots: 1 };
    peer.on('connection', c => {
      c.on('data', d => {
        if (!d || typeof d !== 'object') return;
        if (d.t === 'qc') { qcHost(c.peer, d.k); return; }
        if (d.t === 'hi') { if (NET.members.length >= NETMAX) { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); return; } if (state !== 'menu') { c.send({ t: 'busy' }); setTimeout(() => c.close(), 300); return; }
          NET.conns.set(c.peer, c); NET.members = NET.members.filter(m => m.pid !== c.peer);
          NET.members.push({ pid: c.peer, name: String(d.name || 'Racer').slice(0, 14), car: CARS[d.car] ? d.car : 'volt', paint: clamp(d.paint | 0, 0, PAINTS.length - 1), glow: GLOWS[d.glow] ? d.glow : 'none' });
          lobbyBroadcast(); renderLobby(); tone(880, 0.1, 'triangle', 0.08); }
        else if (d.t === 'c' && Array.isArray(d.s)) NET.snaps[c.peer] = d.s;
        else if (d.t === 'zap') { netSend({ t: 'zap', to: String(d.to), n: String(d.n || '').slice(0, 14) }); onZap(String(d.to), String(d.n || '')); }
      });
      c.on('close', () => dropPeer(c.peer)); c.on('error', () => dropPeer(c.peer));
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
    openLobby(); netMsg('');
  });
}
function dropPeer(pid) { if (!NET.conns.has(pid)) return; NET.conns.delete(pid); const m = NET.members.find(x => x.pid === pid); NET.members = NET.members.filter(x => x.pid !== pid); delete NET.snaps[pid];
  if (R && R.online) { const c = R.racers.find(x => x.net === pid); if (c) { c.gone = true; c.v.g.visible = false; } toast((m ? m.name : 'A racer') + ' left'); }
  lobbyBroadcast(); renderLobby(); }
async function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z]/g, ''); if (code.length !== 4) { netMsg('Room codes are 4 letters.'); return; }
  if (NET.role !== 'off') return; audio(); netMsg('Joining ' + code + '…'); try { await peerLib(); } catch (e) { netMsg('Could not load online play. Check your internet.'); return; }
  const peer = new Peer(undefined, { debug: 0, config: ICE }); let opened = false;
  const fail = t => { if (NET.role === 'client' && opened) return; netMsg(t); try { peer.destroy(); } catch (e) {} };
  const to = setTimeout(() => { if (!opened) fail('Could not find room ' + code + '. Check the code, or ask the host to open it again.'); }, 12000);
  peer.on('error', e => { if (e && e.type === 'peer-unavailable') { clearTimeout(to); fail('No room called ' + code + '. Check the code.'); } else if (!opened) { clearTimeout(to); fail('Could not connect (' + (e && e.type || 'error') + ').'); } });
  peer.on('open', id => { const c = peer.connect('nbbr-' + code, { reliable: false, serialization: 'json' });
    c.on('open', () => { opened = true; clearTimeout(to); Object.assign(NET, { role: 'client', peer, code, host: c, myPid: id, snaps: {} }); c.send(Object.assign({ t: 'hi' }, myInfo())); netMsg(''); openLobby(); });
    c.on('data', d => clientData(d));
    c.on('close', () => { if (NET.role === 'client') { netLeave(true); if (state !== 'menu') quitToMenu(); $('lobbyOv').classList.add('hide'); netMsg('The host closed the room.'); } }); });
}
function clientData(d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'qc') { qcShow(d.n, d.k); return; }
  if (d.t === 'lobby') { NET.members = Array.isArray(d.members) ? d.members : []; NET.cfg = d.cfg || NET.cfg; NET.code = d.code || NET.code; renderLobby(); }
  else if (d.t === 'full') { netLeave(); netMsg('That room is full (' + NETMAX + ' racers).'); $('lobbyOv').classList.add('hide'); }
  else if (d.t === 'busy') { netLeave(); netMsg('That room is racing right now. Try again in a minute.'); $('lobbyOv').classList.add('hide'); }
  else if (d.t === 'start') { $('lobbyOv').classList.add('hide'); startRace(d); }
  else if (d.t === 's' && d.c && typeof d.c === 'object') { for (const k in d.c) if (k !== NET.myPid && Array.isArray(d.c[k])) NET.snaps[k] = d.c[k]; }
  else if (d.t === 'zap') onZap(String(d.to), String(d.n || ''));
}
function netLeave(quiet) { const p = NET.peer; Object.assign(NET, { role: 'off', peer: null, conns: new Map(), host: null, members: [], snaps: {}, code: '' }); try { p && p.destroy(); } catch (e) {} if (!quiet) netMsg(''); try { presencePut(); } catch (e) {} }
function openLobby() { $('lobbyOv').classList.remove('hide'); renderLobby(); try { presencePut(); } catch (e) {} }
function renderLobby() {
  if ($('lobbyOv').classList.contains('hide')) return; $('lobCode').textContent = NET.code || '----';
  const l = $('lobList'); l.textContent = ''; for (const m of NET.members) { const d = document.createElement('div'), i = document.createElement('i'), s = document.createElement('span'); i.style.background = '#' + (PAINTS[m.paint | 0] || PAINTS[0]).toString(16).padStart(6, '0'); s.textContent = m.name + (m.pid === NET.myPid ? ' (you)' : '') + (m.pid === 'host' ? ' 👑' : '') + ' · ' + ((CARS[m.car] || CARS.volt).n || m.car); d.appendChild(i); d.appendChild(s); l.appendChild(d); }
  const host = NET.role === 'host'; $('lobHost').classList.toggle('hide', !host); $('lobWait').classList.toggle('hide', host);
  $('lobInfo').textContent = 'Share this code. Friends tap Join and type it in.' + (host ? '' : ' Track: ' + ((TRACKS[NET.cfg.track] || {}).n || '?'));
  if (host) { const tl = $('lobTrack'); tl.textContent = ''; for (const [k, t] of Object.entries(TRACKS)) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (NET.cfg.track === k ? ' on' : ''); b.textContent = t.n; b.onclick = () => { NET.cfg.track = k; lobbyBroadcast(); renderLobby(); }; tl.appendChild(b); }
    const bl = $('lobBots'); bl.textContent = ''; for (const [v, n] of [[1, 'Yes, fill to 8'], [0, 'No, just us']]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (NET.cfg.bots === v ? ' on' : ''); b.textContent = n; b.onclick = () => { NET.cfg.bots = v; lobbyBroadcast(); renderLobby(); }; bl.appendChild(b); }
    $('lobStart').textContent = NET.members.length < 2 && !NET.cfg.bots ? 'Waiting for racers…' : '🏁 START RACE (' + NET.members.length + ' ' + (NET.members.length === 1 ? 'racer' : 'racers') + ')'; }
}
function hostStart() {
  if (NET.role !== 'host' || state !== 'menu') return; if (NET.members.length < 2 && !NET.cfg.bots) return;
  const roster = NET.members.slice(0, NETMAX).map((m, i) => Object.assign({}, m, { slot: NETMAX - 1 - i })), bots = [];
  if (NET.cfg.bots) { const names = RIVALS.slice().sort(() => Math.random() - 0.5), keys = Object.keys(CARS); for (let i = 0; i < NETMAX - roster.length; i++) bots.push({ pid: 'b' + i, name: names[i], car: keys[i % keys.length], paint: (i + 3) % PAINTS.length, slot: i }); }
  const msg = { t: 'start', track: NET.cfg.track, roster, bots }; netSend(msg); $('lobbyOv').classList.add('hide'); startRace(msg);
}
// a ⚡ shock across the network: `to` is the pid of the car that got hit
function onZap(to, from) {
  if (!R || !R.online) return; const tgt = to === NET.myPid ? R.me : R.racers.find(c => c.net === to || c.bid === to); if (!tgt) return;
  for (let k = 0; k < 30; k++) zap.emit(tgt.x + (Math.random() - .5) * 2, tgt.y + 0.3 + Math.random() * 2.5, tgt.z + (Math.random() - .5) * 2, (Math.random() - .5) * 8, Math.random() * 6, (Math.random() - .5) * 8, 0.5 + Math.random() * 0.4);
  if (tgt === R.me) { const hit = spinOut(R.me, 1.3, true); toast(hit ? '⚡ ' + from.toUpperCase() + ' SHOCKED YOU!' : '🛡️ BLOCKED ' + from.toUpperCase() + '!'); tone(1200, 0.25, 'sawtooth', 0.07); }
  else if (tgt.bid && NET.role === 'host') spinOut(tgt, 1.3, true);
}
function sendZap(tgt, from) { const to = tgt.net || tgt.bid; if (NET.role === 'host') { netSend({ t: 'zap', to, n: from }); onZap(to, from); } else { try { NET.host.send({ t: 'zap', to, n: from }); } catch (e) {} } }
// car state on the wire: x, y, z, yaw, speed, lap, prog, finish time, spinning, boosting, shield
const packCar = c => [+c.x.toFixed(2), +c.y.toFixed(2), +c.z.toFixed(2), +c.yaw.toFixed(3), +(c.vf || 0).toFixed(1), c.lap, c.prog, c.finished ? +c.time.toFixed(2) : 0, c.spinT > 0 ? 1 : 0, c.boostT > 0 ? 1 : 0, c.shieldT > 0 ? 1 : 0];
function netTick(dt) {
  NET.sendT -= dt; if (NET.sendT > 0) return; NET.sendT = 1 / 15;
  if (NET.role === 'client') { try { NET.host.send({ t: 'c', s: packCar(R.me) }); } catch (e) {} return; }
  const all = { host: packCar(R.me) }; for (const k in NET.snaps) all[k] = NET.snaps[k]; for (const c of R.racers) if (c.bid) all[c.bid] = packCar(c); netSend({ t: 's', c: all });
}
// other players' cars: glide toward the latest state we heard about
function stepNetCar(c, dt) {
  const s = NET.snaps[c.net]; if (!s || c.gone) return;
  const k = Math.min(1, dt * 12), fx = Math.sin(s[3]), fz = Math.cos(s[3]), tx = s[0] + fx * s[4] * 0.05, tz = s[2] + fz * s[4] * 0.05;
  if ((tx - c.x) ** 2 + (tz - c.z) ** 2 > 900) { c.x = tx; c.z = tz; } else { c.x += (tx - c.x) * k; c.z += (tz - c.z) * k; } c.y += (s[1] - c.y) * k; c.yaw += angDiff(c.yaw, s[3]) * k;
  c.vf = s[4]; c.vx = fx * s[4]; c.vz = fz * s[4]; c.lap = s[5]; c.prog = s[6]; c.si = ((s[6] % TR.N) + TR.N) % TR.N; c.spinT = s[8] ? 0.5 : 0; c.boostT = s[9] ? 0.3 : 0; c.shieldT = s[10] ? 1 : 0;
  if (s[7] && !c.finished) { c.finished = true; c.time = s[7]; R.fin++; c.place = R.fin; }
  c.v.g.position.set(c.x, c.y, c.z); c.v.g.rotation.y = c.yaw + (s[8] ? R.t * 14 : 0); for (const w of c.v.wheels) w.rotation.x += c.vf * dt / 0.42;
  c.v.flame.visible = !!s[9]; c.v.shield.visible = !!s[10];
}
// the host keeps the race (and the rivals) going even when its tab is in the background, so it never freezes for everyone else
{ let bgLast = performance.now(); setInterval(() => { const now = performance.now(), dt = Math.min(1, (now - bgLast) / 1000); bgLast = now;
  if (now - last < 250 || NET.role !== 'host' || !R || !R.online || (state !== 'race' && state !== 'paused')) return; const n = Math.ceil(dt / 0.033); for (let i = 0; i < n; i++) stepRace(dt / n); }, 100); }
setTimeout(() => { try {
  $('hostBtn').onclick = () => { if (NET.role === 'off') hostRoom(); else openLobby(); };
  $('joinBtn').onclick = () => joinRoom($('codeJoin').value);
  $('codeJoin').addEventListener('keydown', e => { if (e.key === 'Enter') joinRoom($('codeJoin').value); });
  $('lobStart').onclick = hostStart;
  $('lobLeave').onclick = () => { netLeave(); $('lobbyOv').classList.add('hide'); };
  $('onName').value = SAVE.name || ''; $('onName').addEventListener('change', () => { SAVE.name = $('onName').value.trim().slice(0, 14); save(); try { $('nameIn').value = SAVE.name; } catch (e) {} });
} catch (e) {} }, 0);
const SOC = { game: 'Boltrush', pre: 'br', rooms: true };
/* ---------- 👥 friends (one friend code for every Ninebolt game) + 💬 quick chat in online rooms ---------- */
const NB_GAMES = { ki: ['Knockout Isles', '/Knockout-Isles/'], fs: ['Four Square Smash', '/4-square-smash/'], si: ['Send It', '/Send-It-/'], br: ['Boltrush', '/Boltrush/'] };
const FR = { list: (() => { const out = []; for (const k of ['nb-friends', 'dl-cfriends']) { try { const a = JSON.parse(localStorage.getItem(k) || '[]'); if (Array.isArray(a)) for (const u of a) if (typeof u === 'string' && u.length < 64 && !out.includes(u)) out.push(u); } catch (e) {} } return out.slice(0, 60); })(), data: {} };
function frSave() { try { localStorage.setItem('nb-friends', JSON.stringify(FR.list)); localStorage.setItem('dl-cfriends', JSON.stringify(FR.list)); } catch (e) {} }
const fcodeOf = uid => (uid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase();
const frMsg = t => { const m = $('frMsg'); if (m) m.textContent = t || ''; };
function myRoom() { return SOC.rooms && NET.role !== 'off' && NET.code && state !== 'race' && state !== 'paused' ? SOC.pre + ':' + NET.code : ''; }
function presencePut() {
  if (!CLOUD.user || !CLOUD.db) return;
  CLOUD.db.collection('presence').doc(CLOUD.user.uid).set({ name: String(SAVE.name || 'Player').slice(0, 16), code: fcodeOf(CLOUD.user.uid), at: Date.now(), party: '', playing: SOC.game, room: myRoom() }).catch(() => {});
}
async function friendsRefresh() {
  if (!CLOUD.user || !CLOUD.db) { renderFriends(); return; }
  await Promise.all(FR.list.map(uid => CLOUD.db.collection('presence').doc(uid).get().then(d => { if (d.exists) FR.data[uid] = d.data(); }).catch(() => {})));
  renderFriends();
}
function renderFriends() {
  const box = $('frList'), mine = $('frMine'); if (!box) return; box.textContent = '';
  if (mine) mine.innerHTML = CLOUD.user ? 'Your friend code: <b class="fcode"></b> · the same in every Ninebolt game' : 'Sign in to your account (below) to get a friend code and see when friends are online.';
  if (CLOUD.user && mine) mine.querySelector('.fcode').textContent = fcodeOf(CLOUD.user.uid);
  if (!FR.list.length) { const e = document.createElement('div'); e.className = 'best'; e.textContent = 'No friends added yet. Swap friend codes and add each other.'; box.appendChild(e); return; }
  const rows = FR.list.map(uid => { const d = FR.data[uid] || {}; return { uid, d, on: !!(d.at && Date.now() - d.at < 150000) }; }).sort((a, b) => b.on - a.on);
  for (const { uid, d, on } of rows) {
    const row = document.createElement('div'); row.className = 'fr'; const dot = document.createElement('i'); dot.className = 'dot' + (on ? ' on' : ''); row.appendChild(dot);
    const nm = document.createElement('b'); nm.textContent = (d.name || 'Friend') + (on ? ' · ' + (d.playing ? 'in ' + d.playing : 'online') : ' · offline'); row.appendChild(nm);
    const rm = on && typeof d.room === 'string' ? d.room.match(/^(ki|fs|si|br):([A-Z]{4})$/) : null;
    if (rm) { const j = document.createElement('button'); j.type = 'button'; j.className = 'go sea'; j.textContent = rm[1] === SOC.pre ? 'Join' : 'Join in ' + NB_GAMES[rm[1]][0];
      j.onclick = () => { if (rm[1] === SOC.pre) { if (NET.role !== 'off') { frMsg('Leave your room first.'); return; } if ($('codeJoin')) $('codeJoin').value = rm[2]; joinRoom(rm[2]); } else location.href = NB_GAMES[rm[1]][1] + '?join=' + rm[2]; }; row.appendChild(j); }
    const x = document.createElement('button'); x.type = 'button'; x.className = 'go alt'; x.textContent = '✕'; x.title = 'Remove friend'; x.onclick = () => { FR.list = FR.list.filter(u => u !== uid); frSave(); renderFriends(); }; row.appendChild(x);
    box.appendChild(row);
  }
}
async function friendAdd() {
  const code = ($('frIn').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 6) { frMsg('Friend codes are 6 letters/numbers.'); return; }
  if (!CLOUD.user || !CLOUD.db) { frMsg('Sign in first (Account, below).'); return; }
  if (code === fcodeOf(CLOUD.user.uid)) { frMsg('That’s your own code 😄'); return; }
  frMsg('Looking…');
  try { const q = await CLOUD.db.collection('presence').where('code', '==', code).limit(1).get();
    if (!q.docs.length) { frMsg('No player with that code yet (they need to sign in once).'); return; }
    const uid = q.docs[0].id; if (!FR.list.includes(uid)) { FR.list.unshift(uid); frSave(); } FR.data[uid] = q.docs[0].data(); $('frIn').value = ''; frMsg('Friend added: ' + (FR.data[uid].name || 'Player') + ' 🎉'); renderFriends();
  } catch (e) { frMsg('Could not add friend right now. Try again.'); }
}
function frOnAuth() { presencePut(); friendsRefresh(); }
setInterval(() => { if (!CLOUD.user || document.hidden) return; presencePut(); if (state === 'menu') friendsRefresh(); }, 45000);
setTimeout(() => { try { $('frAdd').onclick = friendAdd; $('frIn').addEventListener('keydown', e => { if (e.key === 'Enter') friendAdd(); }); renderFriends(); } catch (e) {} }, 0);
// 💬 quick chat: preset messages only (nothing to moderate), sent to everyone in your online room
const QC = ['👋 Hi!', 'GG 🤝', 'Nice! 🔥', "Let's go! 💪", '😂😂', 'Oops 😅', 'Rematch? 🔁', 'Good luck! 🍀', 'Wait for me ⏳', 'Ready! ✅'];
const QCS = { last: 0, peers: {} };
function qcShow(name, k) {
  const t = QC[k | 0]; if (!t) return; const f = $('qcFeed'), line = document.createElement('div'), b = document.createElement('b'); b.textContent = String(name || 'Player').slice(0, 14) + ': '; line.appendChild(b); line.appendChild(document.createTextNode(t));
  f.appendChild(line); while (f.children.length > 5) f.firstChild.remove(); setTimeout(() => line.classList.add('out'), 6000); setTimeout(() => line.remove(), 6600);
  const lob = $('qcLobFeed'); if (lob) { const l2 = line.cloneNode(true); l2.classList.remove('out'); lob.appendChild(l2); while (lob.children.length > 4) lob.firstChild.remove(); }
  try { tone(1046, 0.06, 'triangle', 0.05); } catch (e) {}
}
function qcSend(k) {
  if (!SOC.rooms || NET.role === 'off') return; const now = performance.now(); if (now - QCS.last < 1200) return; QCS.last = now;
  if (NET.role === 'host') { const n = String(SAVE.name || 'Host').slice(0, 14); qcShow(n, k); netSend({ t: 'qc', n, k }); } else { try { NET.host.send({ t: 'qc', k }); } catch (e) {} }
  $('qcBar').classList.add('hide');
}
function qcHost(pid, k) { // a player in my room said something: pass it on to everyone
  const now = performance.now(); if (now - (QCS.peers[pid] || 0) < 1000 || !QC[k | 0]) return; QCS.peers[pid] = now;
  const m = NET.members.find(x => x.pid === pid), n = String(m ? m.name : 'Player').slice(0, 14); qcShow(n, k); netSend({ t: 'qc', n, k: k | 0 });
}
setTimeout(() => { try {
  for (const id of ['qcBar', 'qcLob']) { const box = $(id); QC.forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = e => { e.stopPropagation(); qcSend(i); }; box.appendChild(b); }); }
  $('qcBtn').onclick = e => { e.stopPropagation(); $('qcBar').classList.toggle('hide'); };
  setInterval(() => { const on = SOC.rooms && NET.role !== 'off' && (state === 'race' || state === 'paused'); $('qcBtn').classList.toggle('hide', !on); if (!on) $('qcBar').classList.add('hide'); }, 400);
} catch (e) {} }, 0);
// links like ?join=ABCD (from a friend's Join button in another game) open that room
setTimeout(() => { try { const j = new URLSearchParams(location.search).get('join'); if (SOC.rooms && j && /^[A-Za-z]{4}$/.test(j)) { history.replaceState(null, '', location.pathname); setTimeout(() => { if (NET.role === 'off') { if ($('codeJoin')) $('codeJoin').value = j.toUpperCase(); joinRoom(j); } }, 1500); } } catch (e) {} }, 0);
function checkPlaytime() { if (NY && !SAVE.glows.includes('ny27')) { SAVE.glows.push('ny27'); save(); setTimeout(() => { try { toastMenu('🎆 Happy New Year! Free 2027 Gold underglow'); } catch (e) {} }, 1400); } if (XMAS && !SAVE.glows.includes('xmas')) { SAVE.glows.push('xmas'); save(); setTimeout(() => { try { toastMenu('🎄 Merry Christmas! Free Candy Cane underglow'); } catch (e) {} }, 400); } let got = null; for (const [k, g] of Object.entries(GLOWS)) if (g.play && (SAVE.playT || 0) >= g.play && !SAVE.glows.includes(k)) { SAVE.glows.push(k); got = g; } if (got) { save(); try { toastMenu('⏱ Playtime reward unlocked: ' + got.n + ' underglow!'); } catch (e) {} } }
setInterval(() => { if (state === 'race' && R && !R.tut && !document.hidden) { SAVE.playT = (SAVE.playT || 0) + 5; checkPlaytime(); if (((SAVE.playT / 5) | 0) % 6 === 0) save(); } }, 5000);
function toastMenu(t) { const b = $('raceBtn'), o = b.textContent; b.textContent = t; setTimeout(() => b.textContent = o, 1800); }
let garageCar = null;
function showGarageCar() { if (garageCar) world.remove(garageCar.g); if (!TR) return; garageCar = makeCar(CARS[SAVE.car], PAINTS[SAVE.paint] ?? PAINTS[0], SAVE.glow); const s = TR.S[0]; garageCar.g.position.set(s.x, s.y, s.z); garageCar.g.rotation.y = Math.atan2(s.tx, s.tz); world.add(garageCar.g); }
function togglePause() { if (R && R.online && (state === 'race' || state === 'paused')) { $('pauseOv').classList.toggle('hide'); return; } if (state === 'race') { state = 'paused'; $('pauseOv').classList.remove('hide'); engineVol(0); } else if (state === 'paused') { state = 'race'; $('pauseOv').classList.add('hide'); last = performance.now(); } }
$('raceBtn').onclick = () => { audio(); startRace(); };
$('tutGo').onclick = () => { audio(); SAVE.mode = 'tut'; save(); startRace(); };
$('againBtn').onclick = () => { if (R && R.online) { quitToMenu(); if (NET.role !== 'off') openLobby(); } else startRace(); };
$('menuBtn').onclick = quitToMenu; $('quitBtn').onclick = quitToMenu;
$('restartBtn').onclick = () => { if (R && R.online) return; startRace(); }; $('resumeBtn').onclick = togglePause; $('pauseBtn').onclick = togglePause;
$('ctrlBtn').onclick = () => $('ctrlOv').classList.remove('hide'); $('ctrlClose').onclick = () => $('ctrlOv').classList.add('hide');
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'race') togglePause(); });

// installable app: iPhone/iPad gets the home-screen profile, Android/desktop gets the browser's install prompt
const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone, iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installEv = null; if (!standalone && iOS) $('appBtn').classList.remove('hide');
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; if (!standalone) $('appBtn').classList.remove('hide'); });
$('appBtn').onclick = () => { if (installEv) { installEv.prompt(); installEv = null; $('appBtn').classList.add('hide'); } else location.href = 'Boltrush.mobileconfig'; };
/* ---------- account (same Firebase accounts as Ashfall; Boltrush progress lives in the 'br' field of your save) ---------- */
const FB_CFG = { apiKey: 'AIzaSyAptGcd7k_mjVwkZPdnMLgR-4KPABtBOPU', authDomain: 'dustline-8da4d.firebaseapp.com', projectId: 'dustline-8da4d', storageBucket: 'dustline-8da4d.firebasestorage.app', messagingSenderId: '288529644668', appId: '1:288529644668:web:edb5d96554bc6d647eddf9' };
const CLOUD = { ready: null, auth: null, db: null, user: null, busy: false, timer: 0, last: '' };
const acMsg = t => { $('acMsg').textContent = t || ''; };
function cloudInit() {
  if (CLOUD.ready) return CLOUD.ready;
  const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
  CLOUD.ready = loadJs(base + 'firebase-app-compat.js').then(() => Promise.all([loadJs(base + 'firebase-auth-compat.js'), loadJs(base + 'firebase-firestore-compat.js')])).then(() => {
    if (!(firebase.apps && firebase.apps.length)) firebase.initializeApp(FB_CFG);
    CLOUD.auth = firebase.auth(); CLOUD.db = firebase.firestore();
    CLOUD.auth.onAuthStateChanged(u => { CLOUD.user = u || null; acUI(); if (u) cloudSync(true); try { frOnAuth(); } catch (e) {} });
    return true;
  }).catch(e => { CLOUD.ready = null; acMsg('Could not reach the account server. Check your internet and try again.'); throw e; });
  return CLOUD.ready;
}
function acUI() { const u = CLOUD.user; $('acOut').classList.toggle('hide', !!u); $('acInBox').classList.toggle('hide', !u);
  if (u) $('acWho').textContent = 'Signed in as ' + u.email + (SAVE.cloudAt ? ' · saved ' + new Date(SAVE.cloudAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''); }
// combine two saves without ever losing anything: every car owned on either, best times, most coins and wins
const PROG = ['coins', 'cars', 'best', 'bestLap', 'wins', 'tutDone', 'ach', 'glows', 'playT'];
function mergeSave(a, b) {
  const m = { coins: Math.max(+a.coins || 0, +b.coins || 0), wins: Math.max(+a.wins || 0, +b.wins || 0), tutDone: !!(a.tutDone || b.tutDone), cars: [...new Set([...(a.cars || []), ...(b.cars || [])])].filter(k => CARS[k]), best: {}, bestLap: {} };
  for (const f of ['best', 'bestLap']) for (const o of [a[f] || {}, b[f] || {}]) for (const k in o) if (o[k] > 0 && (!m[f][k] || o[k] < m[f][k])) m[f][k] = o[k];
  m.ach = Object.assign({}, b.ach || {}, a.ach || {}); m.playT = Math.max(+a.playT || 0, +b.playT || 0); m.glows = [...new Set(['none', ...(a.glows || []), ...(b.glows || [])])].filter(k => GLOWS[k]);
  if (!m.cars.includes('volt')) m.cars.unshift('volt'); return m;
}
const progKey = o => JSON.stringify(PROG.map(k => o[k]));
async function cloudSync(startup) {
  if (!CLOUD.user || CLOUD.busy) return; CLOUD.busy = true;
  try {
    const ref = CLOUD.db.collection('saves').doc(CLOUD.user.uid), local = {}; for (const k of PROG) local[k] = SAVE[k];
    let cloud = null; if (startup || !CLOUD.seen) { const snap = await ref.get(); cloud = snap.exists && snap.data().br ? snap.data().br : null; CLOUD.seen = true; }
    const merged = cloud ? mergeSave(local, cloud) : mergeSave(local, local), before = progKey(local);
    Object.assign(SAVE, merged); if (!SAVE.cars.includes(SAVE.car)) SAVE.car = 'volt';
    const key = progKey(merged);
    if (cloud ? progKey(cloud) !== key : key !== CLOUD.last) { await ref.set({ br: merged, brAt: Date.now() }, { merge: true }); CLOUD.last = key; }
    CLOUD.db.collection('lb_br').doc(CLOUD.user.uid).set({ name: String(SAVE.name || 'Racer').slice(0, 14), wins: +SAVE.wins || 0, cars: (SAVE.cars || []).length, tracks: Object.keys(SAVE.best || {}).length, at: Date.now() }).catch(() => {});
    SAVE.cloudAt = Date.now(); try { localStorage.setItem('boltrush', JSON.stringify(SAVE)); } catch (e) {}
    if (startup) acMsg(cloud ? (before !== key ? 'Loaded your account progress ✓' : 'Your progress matches your account ✓') : 'Progress on this device is now saved to your account ✓');
    if (before !== key && state === 'menu') { renderMenu(); showGarageCar(); }
    acUI();
  } catch (e) { acMsg(errText(e)); } finally { CLOUD.busy = false; }
}
function cloudSoon() { if (!CLOUD.user) return; clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(() => cloudSync(false), 3000); }
const ERRS = { 'auth/invalid-email': 'That email does not look right.', 'auth/missing-password': 'Type a password.', 'auth/weak-password': 'Password needs at least 6 characters.', 'auth/email-already-in-use': 'There is already an account with that email. Tap Sign in instead.', 'auth/invalid-credential': 'Wrong email or password, or no account yet. New here? Tap Create account.', 'auth/wrong-password': 'Wrong password.', 'auth/user-not-found': 'No account with that email yet. Tap Create account.', 'auth/too-many-requests': 'Too many tries. Wait a minute and try again.', 'auth/network-request-failed': 'No internet connection. Try again.', 'permission-denied': 'The account server said no (permission denied).' };
const errText = e => ERRS[e && e.code] || ('Something went wrong' + (e && e.code ? ' (' + e.code + ')' : '') + '. Try again.');
{ const creds = () => [($('acEmail').value || '').trim(), $('acPass').value || ''];
  const go = async (fn, msg) => { acMsg(msg); try { await cloudInit(); const [e, p] = creds(); await fn(e, p); $('acPass').value = ''; acMsg('Signed in ✓ Checking your progress…'); } catch (e) { if (e && e.message !== 'load') acMsg(errText(e)); } };
  $('acIn').onclick = () => go((e, p) => CLOUD.auth.signInWithEmailAndPassword(e, p), 'Signing in…');
  $('acUp').onclick = () => go((e, p) => CLOUD.auth.createUserWithEmailAndPassword(e, p), 'Creating your account…');
  $('acForgot').onclick = async () => { const e = creds()[0]; if (!e) { acMsg('Type your email first, then tap Forgot password.'); return; } try { await cloudInit(); await CLOUD.auth.sendPasswordResetEmail(e); acMsg('Reset email sent to ' + e + '. Check your inbox (and spam).'); } catch (er) { acMsg(errText(er)); } };
  $('acSync').onclick = async () => { acMsg('Syncing…'); await cloudSync(true); };
  $('acOutBtn').onclick = async () => { try { await cloudSync(false); } catch (e) {} try { await CLOUD.auth.signOut(); } catch (e) {} CLOUD.seen = false; CLOUD.last = ''; acMsg('Signed out. Your progress stays on this device and in your account.'); };
  $('acPass').addEventListener('keydown', e => { if (e.key === 'Enter') $('acIn').click(); });
  for (const id of ['acEmail', 'acPass', 'nameIn']) { $(id).addEventListener('keydown', e => e.stopPropagation()); $(id).addEventListener('keyup', e => e.stopPropagation()); }
  $('nameIn').value = SAVE.name || ''; $('nameIn').addEventListener('change', () => { SAVE.name = $('nameIn').value.replace(/[<>]/g, '').trim().slice(0, 14); save(); });
  // signed in on Ashfall (same website)? you're signed in here too
  setTimeout(() => cloudInit().catch(() => {}), 1200);
  document.addEventListener('visibilitychange', () => { if (document.hidden && CLOUD.user) cloudSync(false); }); }
/* ---------- iPad/phone: keep touch controls on the visible screen, never zoom ---------- */
function fitTouch() {
  const vv = window.visualViewport, w = vv ? vv.width : innerWidth, h = vv ? vv.height : innerHeight;
  for (const id of ['touch', 'hud']) { const el = $(id); if (vv) { el.style.inset = 'auto'; el.style.left = vv.offsetLeft + 'px'; el.style.top = vv.offsetTop + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; } }
  $('touch').style.setProperty('--s', clamp(Math.min(w / 1000, h / 640), 0.68, 1) * SAVE.set.tsize);
}
if (window.visualViewport) { visualViewport.addEventListener('resize', fitTouch); visualViewport.addEventListener('scroll', fitTouch); }
addEventListener('resize', fitTouch); addEventListener('orientationchange', () => setTimeout(fitTouch, 300));
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
{ let lastT = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastT < 350 && !(e.target.closest && e.target.closest('input,button,a,select'))) e.preventDefault(); lastT = n; }, { passive: false }); }
document.addEventListener('focusout', e => { if (e.target.tagName === 'INPUT') setTimeout(() => { window.scrollTo(0, 0); fitTouch(); }, 50); });
/* ---------- settings ---------- */
const SETS = [
  ['Sound', 'vol', [['Off', 0], ['Low', 0.4], ['Med', 0.7], ['Max', 1]]],
  ['Camera', 'cam', [['Close', 0.8], ['Normal', 1], ['Far', 1.25]]],
  ['Steering', 'sens', [['Smooth', 0.8], ['Normal', 1], ['Sharp', 1.2]]],
  ['Speed', 'units', [['km/h', 'kmh'], ['mph', 'mph']]],
  ['Touch buttons', 'tsize', [['Small', 0.82], ['Normal', 1], ['Big', 1.15]]],
  ['Minimap', 'mini', [['On', true], ['Off', false]]],
];
function renderSettings() {
  const box = $('setRows'); box.textContent = '';
  for (const [label, key, opts] of SETS) { const row = document.createElement('div'); row.className = 'setrow'; const b = document.createElement('b'); b.textContent = label; row.appendChild(b); const r = document.createElement('div'); r.className = 'row';
    for (const [n, v] of opts) { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip' + (SAVE.set[key] === v ? ' on' : ''); c.textContent = n; c.onclick = () => { SAVE.set[key] = v; save(); applySettings(); renderSettings(); }; r.appendChild(c); }
    row.appendChild(r); box.appendChild(row); }
  gfxLabel(); renderAdmin();
}
function applySettings() { if (MGAIN) MGAIN.gain.value = SAVE.set.vol; $('spdU').textContent = SAVE.set.units === 'mph' ? 'MPH' : 'KM/H'; $('mini').style.display = SAVE.set.mini ? '' : 'none'; fitTouch(); }
$('setBtn').onclick = $('pSetBtn').onclick = () => { renderSettings(); $('setOv').classList.remove('hide'); $('codeMsg').textContent = ''; };
$('setClose').onclick = () => $('setOv').classList.add('hide');
/* ---------- codes + admin: only SHA-256 fingerprints live here, never the codes ---------- */
const H_ADMIN = '5fae9fc75a0036a7115ff01564ba110533973f50f4b48f4430d94f70bf61c7dc', GIFT_SALT = '5147af131179b4434e44b284';
const ADM = { nitro: false, items: false };
async function sha256(t) { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } }
const isAdmin = () => SAVE.admin === H_ADMIN.slice(0, 16);
// gift payloads: C<coins>, A (all cars)
function applyGift(pl) {
  if (pl[0] === 'C' && +pl.slice(1) > 0) { const n = Math.min(100000, +pl.slice(1)); SAVE.coins += n; return '◎ ' + n.toLocaleString() + ' coins'; }
  if (pl === 'A') { for (const k in CARS) if (!SAVE.cars.includes(k)) SAVE.cars.push(k); return 'every car'; }
  return '';
}
async function makeGift(pl) { return 'BOLT-' + pl + '-' + (await sha256(GIFT_SALT + pl)).slice(0, 8).toUpperCase(); }
async function redeem() {
  const v = ($('codeIn').value || '').trim().toUpperCase().replace(/\s+/g, ''), msg = t => { $('codeMsg').textContent = t; $('codeIn').value = ''; };
  if (!v) return;
  if (await sha256(v) === H_ADMIN) { SAVE.admin = H_ADMIN.slice(0, 16); save(); msg('Admin unlocked 🛠️ (panel is just below)'); renderAdmin(); return; }
  const m = /^BOLT-([A-Z0-9]+)-([0-9A-F]{8})$/.exec(v);
  if (m) { const used = SAVE.gifts || (SAVE.gifts = []);
    if ((await sha256(GIFT_SALT + m[1])).slice(0, 8).toUpperCase() !== m[2]) { msg('That code is not valid.'); return; }
    if (used.includes(m[2])) { msg('That code was already used on this device.'); return; }
    const g = applyGift(m[1]); if (!g) { msg('That code is not valid.'); return; }
    used.push(m[2]); save(); renderMenu(); msg('🎁 Gift received: ' + g + '!'); tone(880, 0.2, 'triangle', 0.12); return; }
  msg('That code was not recognised. Check it and try again.');
}
$('codeGo').onclick = redeem; $('codeIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') redeem(); }); $('codeIn').addEventListener('keyup', e => e.stopPropagation());
function renderAdmin() {
  $('admBox').classList.toggle('hide', !isAdmin()); if (!isAdmin()) { ADM.nitro = ADM.items = false; return; }
  $('admNitro').textContent = 'Infinite nitro: ' + (ADM.nitro ? 'ON' : 'OFF'); $('admItems').textContent = 'Item every box: ' + (ADM.items ? 'ON' : 'OFF');
  const gr = $('admGiftRow'); if (!gr.children.length) for (const [n, pl] of [['◎ 1,000', 'C1000'], ['◎ 5,000', 'C5000'], ['◎ 25,000', 'C25000'], ['All cars', 'A']]) {
    const c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.textContent = n; c.onclick = async () => { const code = await makeGift(pl); $('admGiftOut').value = code; try { await navigator.clipboard.writeText(code); $('codeMsg').textContent = 'Gift code copied: ' + code; } catch (e) {} }; gr.appendChild(c); }
}
$('admCoins').onclick = () => { if (!isAdmin()) return; SAVE.coins += 10000; save(); renderMenu(); $('codeMsg').textContent = '+◎ 10,000'; };
$('admCars').onclick = () => { if (!isAdmin()) return; applyGift('A'); save(); renderMenu(); $('codeMsg').textContent = 'All cars unlocked'; };
$('admNitro').onclick = () => { if (!isAdmin()) return; ADM.nitro = !ADM.nitro; renderAdmin(); };
$('admItems').onclick = () => { if (!isAdmin()) return; ADM.items = !ADM.items; renderAdmin(); };
$('admReset').onclick = () => { if (!isAdmin() || !confirm('Reset coins, cars and best times on this device?')) return; Object.assign(SAVE, { coins: 0, cars: ['volt'], car: 'volt', best: {}, bestLap: {}, wins: 0 }); save(); renderMenu(); showGarageCar(); $('codeMsg').textContent = 'Progress reset on this device.'; };
$('admLeave').onclick = () => { delete SAVE.admin; save(); renderAdmin(); $('codeMsg').textContent = 'Left admin.'; };
applySettings();
$('gfxBtn').onclick = () => { SAVE.gfx = gfxHi() ? 'fast' : 'high'; save(); gfxLabel(); resize(); GFX.slowT = 0; GFX.avg = 1 / 60; setupBloom(); };
gfxLabel(); setTimeout(setupBloom, 300);
/* ---------- achievements list ---------- */
const STAT_DEFAULTS = { races: 0, cones: 0, shocks: 0, bigair: 0, tracks: '', dailies: 0 };
const ACH = [
  { id: 'race1', ico: '🏁', n: 'Off the line', d: 'Finish your first race', r: 50, goal: 1, val: () => SAVE.stats.races },
  { id: 'win1', ico: '🏆', n: 'Top step', d: 'Win a race', r: 100, goal: 1, val: () => SAVE.wins },
  { id: 'win10', ico: '👑', n: 'Champion', d: 'Win 10 races', r: 400, goal: 10, val: () => SAVE.wins },
  { id: 'drift', ico: '💨', n: 'Sideways', d: 'Bank a 2,000-point drift', r: 150 },
  { id: 'air', ico: '🚀', n: 'Big air', d: 'Land a BIG AIR jump', r: 75, goal: 1, val: () => SAVE.stats.bigair },
  { id: 'cones', ico: '🧡', n: 'Cone collector', d: 'Smash 25 cones or barrels', r: 100, goal: 25, val: () => SAVE.stats.cones },
  { id: 'shock', ico: '⚡', n: 'Shocker', d: 'Shock 10 rivals with items', r: 150, goal: 10, val: () => SAVE.stats.shocks },
  { id: 'tour', ico: '🗺️', n: 'World tour', d: 'Finish a race on 3 different tracks', r: 200, goal: 3, val: () => SAVE.stats.tracks.split(',').filter(Boolean).length },
  { id: 'ghost', ico: '👻', n: 'Beat yourself', d: 'Beat your own ghost in Time Trial', r: 150 },
  { id: 'garage', ico: '🚗', n: 'Full garage', d: 'Own all 4 cars', r: 500, goal: 4, val: () => SAVE.cars.length },
  { id: 'daily7', ico: '📅', n: 'Regular', d: 'Claim 7 daily rewards', r: 200, goal: 7, val: () => SAVE.stats.dailies },
];
/* ---------- daily rewards + achievements (shared Ninebolt design) ---------- */
const META = (() => {
  const DAILY = [50, 75, 100, 150, 200, 250, 400];
  const dayKey = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  SAVE.daily = Object.assign({ last: '', streak: 0 }, SAVE.daily || {});
  SAVE.ach = SAVE.ach || {};
  SAVE.stats = Object.assign({}, STAT_DEFAULTS, SAVE.stats || {});
  const css = document.createElement('style');
  css.textContent = `
    .achpop { position: fixed; left: 50%; top: calc(max(10px, env(safe-area-inset-top)) + 6px); transform: translate(-50%, -140%); z-index: 9000; display: flex; gap: 12px; align-items: center; padding: 10px 16px 10px 12px; border-radius: 14px; background: rgba(14,15,22,.94); border: 1px solid rgba(255,210,63,.6); box-shadow: 0 12px 40px rgba(0,0,0,.5); transition: transform .45s cubic-bezier(.2,.9,.25,1.2); pointer-events: none; max-width: calc(100vw - 24px); }
    .achpop.show { transform: translate(-50%, 0); }
    .achpop i { font-style: normal; font-size: 30px; } .achpop b { display: block; font: 800 11px system-ui; letter-spacing: .18em; color: #ffd23f; } .achpop span { font: 800 15px system-ui; color: #fff; } .achpop small { display: block; color: rgba(255,255,255,.6); font: 600 12px system-ui; }
    .achlist { display: grid; gap: 6px; margin: 8px 0 12px; max-height: 58vh; overflow-y: auto; }
    .achrow { display: grid; grid-template-columns: 36px 1fr auto; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 10px; background: rgba(255,255,255,.04); }
    .achrow i { font-style: normal; font-size: 24px; text-align: center; filter: grayscale(1); opacity: .45; } .achrow.done i { filter: none; opacity: 1; }
    .achrow b { display: block; font-size: 14px; } .achrow small { color: rgba(255,255,255,.6); font-size: 12px; } .achrow em { font-style: normal; font-weight: 800; font-size: 13px; color: rgba(255,255,255,.5); white-space: nowrap; } .achrow.done em { color: #6aff7a; }
    .achbar { height: 6px; border-radius: 3px; background: rgba(255,255,255,.1); overflow: hidden; margin-top: 4px; } .achbar u { display: block; height: 100%; background: #ffd23f; }
    .dailyrow { display: flex; gap: 5px; margin: 8px 0 10px; } .dailyrow div { flex: 1; text-align: center; padding: 6px 2px; border-radius: 8px; background: rgba(255,255,255,.05); font: 800 11px system-ui; color: rgba(255,255,255,.55); }
    .dailyrow div.got { background: rgba(106,255,122,.14); color: #6aff7a; } .dailyrow div.now { background: rgba(255,210,63,.2); color: #ffd23f; outline: 1px solid #ffd23f; }`;
  document.head.appendChild(css);

  // achievement popup
  const pop = document.createElement('div'); pop.className = 'achpop'; pop.innerHTML = '<i></i><div><b>ACHIEVEMENT UNLOCKED</b><span></span><small></small></div>'; document.body.appendChild(pop);
  const queue = []; let busy = false;
  function showNext() { if (busy || !queue.length) return; busy = true; const a = queue.shift(); pop.children[0].textContent = a.ico; pop.querySelector('span').textContent = a.n; pop.querySelector('small').textContent = a.d + ' · +◎ ' + a.r;
    requestAnimationFrame(() => pop.classList.add('show')); try { tone(784, 0.12, 'triangle', 0.12); setTimeout(() => tone(1175, 0.2, 'triangle', 0.12), 110); } catch (e) {}
    setTimeout(() => { pop.classList.remove('show'); setTimeout(() => { busy = false; showNext(); }, 500); }, 3000); }
  function unlock(id) { const a = ACH.find(x => x.id === id); if (!a || SAVE.ach[id]) return; SAVE.ach[id] = Date.now(); SAVE.coins += a.r; save(); queue.push(a); showNext(); try { if (state === 'menu') renderMenu(); } catch (e) {} }
  function check() { for (const a of ACH) if (!SAVE.ach[a.id] && a.goal && a.val() >= a.goal) unlock(a.id); }
  function bump(stat, n = 1) { SAVE.stats[stat] = (SAVE.stats[stat] || 0) + n; check(); }

  // achievements overlay
  const ov = document.createElement('div'); ov.className = 'ov hide'; ov.id = 'achOv'; ov.style.zIndex = 45;
  ov.innerHTML = '<div class="card"><h3>🏆 Achievements</h3><div class="best" id="achSum"></div><div class="achlist" id="achList"></div><button class="go" type="button" id="achClose">Done</button></div>';
  document.body.appendChild(ov); ov.querySelector('#achClose').onclick = () => ov.classList.add('hide'); ov.addEventListener('click', e => { if (e.target === ov) ov.classList.add('hide'); });
  function openList() {
    const list = ov.querySelector('#achList'); list.textContent = ''; let done = 0;
    for (const a of ACH) { const got = !!SAVE.ach[a.id]; if (got) done++; const row = document.createElement('div'); row.className = 'achrow' + (got ? ' done' : '');
      const prog = !got && a.goal > 1 ? Math.min(1, a.val() / a.goal) : 0;
      row.innerHTML = '<i></i><div><b></b><small></small>' + (prog ? '<div class="achbar"><u></u></div>' : '') + '</div><em></em>';
      row.children[0].textContent = a.ico; row.querySelector('b').textContent = a.n; row.querySelector('small').textContent = a.d + (prog ? ' (' + Math.floor(a.val()) + ' / ' + a.goal + ')' : ''); if (prog) row.querySelector('u').style.width = Math.round(prog * 100) + '%';
      row.querySelector('em').textContent = got ? '✓ Done' : '◎ ' + a.r; list.appendChild(row); }
    ov.querySelector('#achSum').textContent = done + ' of ' + ACH.length + ' unlocked · rewards add straight to your coins';
    ov.classList.remove('hide');
  }

  // daily reward card (in the menu)
  const card = document.createElement('div'); card.className = 'card hide'; card.id = 'dailyCard';
  card.innerHTML = '<h3>🎁 Daily reward</h3><div class="best" id="dailyTxt"></div><div class="dailyrow" id="dailyRow"></div><button class="go" type="button" id="dailyGo">Claim</button>';
  function dailyState() { const today = dayKey(), y = new Date(); y.setDate(y.getDate() - 1); const cont = SAVE.daily.last === dayKey(y);
    return { claimed: SAVE.daily.last === today, day: SAVE.daily.last === today ? SAVE.daily.streak : (cont ? SAVE.daily.streak % 7 + 1 : 1) }; }
  function renderDaily() {
    const st = dailyState(); card.classList.toggle('hide', st.claimed);
    if (st.claimed) return; const amt = DAILY[st.day - 1];
    card.querySelector('#dailyTxt').textContent = 'Day ' + st.day + ' of 7 · come back every day for bigger rewards' + (st.day === 1 && SAVE.daily.streak > 1 ? ' (streak restarted)' : '');
    card.querySelector('#dailyRow').innerHTML = DAILY.map((c, i) => '<div class="' + (i + 1 < st.day ? 'got' : i + 1 === st.day ? 'now' : '') + '">D' + (i + 1) + '<br>' + c + '</div>').join('');
    card.querySelector('#dailyGo').textContent = 'Claim ◎ ' + amt;
  }
  card.querySelector('#dailyGo').onclick = () => { const st = dailyState(); if (st.claimed) return; SAVE.daily = { last: dayKey(), streak: st.day }; SAVE.coins += DAILY[st.day - 1];
    bump('dailies'); save(); try { tone(660, 0.1, 'triangle', 0.12); setTimeout(() => tone(990, 0.18, 'triangle', 0.12), 90); } catch (e) {} renderDaily(); try { renderMenu(); } catch (e) {} };
  return { unlock, bump, check, openList, card, renderDaily, dayKey };
})();

window.__META = META;
$('tutCard').after(META.card);
{ const ab = document.createElement('button'); ab.type = 'button'; ab.className = 'go alt'; ab.style.width = 'auto'; ab.textContent = '🏆 Achievements'; ab.onclick = () => META.openList(); $('ctrlBtn').after(ab); }
META.check();

/* ---------- ghost racer (Time Trial): your best lap replays as a see-through car ---------- */
function makeGhostVis(G) {
  const v = makeCar(CARS[G.car] || CARS[SAVE.car], 0x9fe8ff);
  v.g.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.4; o.material.depthWrite = false; if (o.material.color) o.material.color.setHex(0x9fe8ff); if (o.material.emissive) o.material.emissive.setHex(0x1a4a5a); } });
  v.beams.visible = false; v.flame.visible = false; v.g.visible = false; world.add(v.g); return v;
}
function setupGhost() {
  R.rec = []; R.recT = 0; R.ghostV = null;
  const G = SAVE.mode === 'trial' && SAVE.ghosts && SAVE.ghosts[SAVE.track];
  R.ghost = G || null; if (G) R.ghostV = makeGhostVis(G);
}
function ghostLap(lap, lt) {
  if (SAVE.mode !== 'trial') return;
  if (lap > 1 && lt > 5 && R.rec.length > 20) {
    SAVE.ghosts = SAVE.ghosts || {}; const old = SAVE.ghosts[SAVE.track];
    if (!old || lt < old.t) {
      if (old) { META.unlock('ghost'); toast('👻 YOU BEAT YOUR GHOST!'); } else toast('👻 GHOST SAVED: RACE IT!');
      SAVE.ghosts[SAVE.track] = { t: +lt.toFixed(2), car: SAVE.car, p: R.rec }; save(); R.ghost = SAVE.ghosts[SAVE.track]; if (!R.ghostV) R.ghostV = makeGhostVis(R.ghost);
    }
  }
  R.rec = []; R.recT = 0;
}
function stepGhost(dt) {
  if (SAVE.mode !== 'trial' || R.t < 0) return; const me = R.me;
  if (me.lap >= 1 && !me.finished) { R.recT -= dt; if (R.recT <= 0) { R.recT = 0.1; R.rec.push([+(R.t - me.lapStart).toFixed(2), +me.x.toFixed(1), +me.y.toFixed(2), +me.z.toFixed(1), +me.yaw.toFixed(2)]); } }
  if (!R.ghostV) return; const G = R.ghost, p = G.p, lt = R.t - me.lapStart, show = me.lap >= 1 && !me.finished && lt <= G.t && p.length > 1;
  if (show) { let i = Math.min(p.length - 2, Math.max(0, Math.floor(lt / 0.1))); while (i > 0 && p[i][0] > lt) i--; while (i < p.length - 2 && p[i + 1][0] < lt) i++;
    const a = p[i], b = p[i + 1], k = clamp((lt - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1); R.ghostV.g.position.set(lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)); R.ghostV.g.rotation.y = a[4] + angDiff(a[4], b[4]) * k; }
  R.ghostV.g.visible = show;
}
renderMenu();
// let the Ninebolt splash paint first, then build the world behind it
setTimeout(() => { window.__nbBusy = () => state === 'race' || state === 'paused';
try { if (sessionStorage.getItem('br-upd')) { sessionStorage.removeItem('br-upd'); setTimeout(() => { try { toastMenu('✨ Updated to the newest version!'); } catch (e) {} }, 2600); } } catch (e) {}
if (NY) FW.init(scene, { r: 95, h: 60, size: 3.2, s: 1.4 }); if (XMAS) XM.addSnow(60, isTouch ? 1200 : 2200, 0.6); buildTrack(SAVE.track); showGarageCar(); renderMenu(); loop(); requestAnimationFrame(() => requestAnimationFrame(() => { try { window.__splashReady && window.__splashReady(); } catch (e) {} })); }, 80);
window.__br = { get R() { return R; }, get state() { return state; }, input, SAVE, startRace, get TR() { return TR; }, stepRace: dt => stepRace(dt), aiControl: (c, dt) => aiControl(c, dt), useItem: c => useItem(c), giveItem: c => giveItem(c), spinOut: (c, d) => spinOut(c, d), TUT };
})();
