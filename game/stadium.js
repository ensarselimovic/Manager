// 3D model stadiona: tribine sa sjedalima i publikom, krov, reflektori, reklame, okolina, pogledi kamere, dan i noc.
(function () {
  const G = window.G, APP = window.APP;
  let ST = null;
  function dispose() { if (ST && ST.keep) ST.keep();
    if (!ST) return; cancelAnimationFrame(ST.raf); ST.ro && ST.ro.disconnect(); ST.renderer.dispose();
    ST.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } }); ST = null;
  }
  function fail(cv) { if (cv) cv.replaceWith(Object.assign(document.createElement('p'), { className: 'mut', textContent: '3D prikaz nije dostupan na ovom uređaju.' })); }
  function mount(cv, c, S) {
    const T = window.THREE; if (!T || !cv) return fail(cv);
    let renderer; try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { return fail(cv); }
    const small = Math.min(window.innerWidth, 900) < 700;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    const lin = h => new T.Color(h).convertSRGBToLinear();
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, 1, .5, 6000);
    const tex = (w, h, fn, rx, ry) => { const cn = document.createElement('canvas'); cn.width = w; cn.height = h; fn(cn.getContext('2d'), w, h); const t = new T.CanvasTexture(cn); t.encoding = T.sRGBEncoding; if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry || 1); } t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
    const noise = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
    const lam = (o) => new T.MeshLambertMaterial(o);
    const f = c.fac, off = c.track ? 15 : 0, c1 = c.c1, c2 = c.c2, sc1 = (c.seat && c.seat[0]) || c1, sc2 = (c.seat && c.seat[1]) || c2, roofOn = c.roof || {}, scen = c.scen || {};
    const spon = c.spon || {}, sponName = k => spon[k] ? spon[k].name : '';
    const add = (m, cast, recv) => { m.castShadow = !!cast; m.receiveShadow = !!recv; scene.add(m); return m; };
    const box = (w, h, d, material, x, y, z, parent, cast) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), material); m.position.set(x, y, z); m.castShadow = !!cast; m.receiveShadow = true; (parent || scene).add(m); return m; };
    const flat = (w, d, material, x, y, z, recv) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), material); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = recv !== false; scene.add(m); return m; };
    function quad(p, material, u, v, parent) { // p: 4 tacke [x,y,z], redom oko cetverougla
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([].concat(p[0], p[1], p[2], p[0], p[2], p[3]), 3));
      g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2)); g.computeVertexNormals();
      const m = new T.Mesh(g, material); m.receiveShadow = true; (parent || scene).add(m); return m;
    }
    // nebo i svjetlo
    const skyTex = night => tex(16, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); if (night) { gr.addColorStop(0, '#05080f'); gr.addColorStop(1, '#1a2740'); } else { gr.addColorStop(0, '#2f6fbf'); gr.addColorStop(.5, '#7fb2e2'); gr.addColorStop(.82, '#c9dfee'); gr.addColorStop(1, '#dfe9ee'); } g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const skyDay = skyTex(false), skyNight = skyTex(true);
    const hemi = new T.HemisphereLight(0xd6e6ff, 0x6a6450, .62); scene.add(hemi);
    const sun = new T.DirectionalLight(0xfff1d6, 1.5); sun.position.set(210, 200, 130); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 10, far: 700 }); sun.shadow.bias = -.0006; scene.add(sun);
    // okolina
    flat(9000, 9000, lam({ map: tex(512, 512, (g, w, h) => { g.fillStyle = '#5f7a4f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '70,96,52' : '118,134,84'},${.1 + Math.random() * .16})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 60, 12 + Math.random() * 34, Math.random() * 3, 0, 7); g.fill(); } noise(g, w, h, 6000, .1); }, 110, 110) }), 0, -.3, 0);
    { // brda na horizontu: dva sloja grebena oko doline
      const ridge = (R, hMax, col, seed) => { const n = 96, pos = [], idx = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, hh = hMax * (.45 + .3 * Math.sin(a * 3 + seed) + .18 * Math.sin(a * 7 + seed * 2.3) + .1 * Math.sin(a * 13 + seed * .7)); pos.push(Math.cos(a) * R, -2, Math.sin(a) * R, Math.cos(a) * (R + 260), Math.max(20, hh), Math.sin(a) * (R + 260), Math.cos(a) * (R + 700), -2, Math.sin(a) * (R + 700)); if (i < n) { const b = i * 3; idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, lam({ color: col, side: T.DoubleSide })); scene.add(m); };
      ridge(1250, 230, 0x4d6b47, 1.3); ridge(1900, 420, 0x5f7f78, 4.1);
    }
    const asph = lam({ map: tex(256, 256, (g, w, h) => { g.fillStyle = '#55595c'; g.fillRect(0, 0, w, h); noise(g, w, h, 3000, .1); }, 12, 12) });
    // teren
    const PW = 2048, PH = 1326, sx = PW / 105, lvl = Math.min(3, f.trava);
    const pitchTex = tex(PW, PH, (g, w, h) => {
      const cols = [['#718f46', '#7b9a4d'], ['#3f8944', '#48954a'], ['#2f8a3e', '#3a9a48'], ['#22863a', '#2e9c47']][lvl];
      for (let i = 0; i < 18; i++) { g.fillStyle = cols[i % 2]; g.fillRect(i * w / 18, 0, w / 18 + 1, h); }
      if (lvl >= 2) for (let j = 0; j < 12; j += 2) { g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(0, j * h / 12, w, h / 12); }
      noise(g, w, h, 16000, .07); for (let i = 0; i < (small ? 6000 : 26000); i++) { const x = Math.random() * w, y = Math.random() * h, l = 3 + Math.random() * 5; g.strokeStyle = Math.random() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,40,0,.09)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 3, y - l); g.stroke(); }
      if (lvl <= 1) { g.fillStyle = lvl ? 'rgba(140,125,70,.28)' : 'rgba(150,125,70,.55)'; [[.06, .5, 90], [.94, .5, 90], [.5, .5, 110], [.3, .22, 60], [.72, .8, 70], [.15, .7, 50]].forEach(([x, y, r]) => { g.beginPath(); g.ellipse(x * w, y * h, r, r * .7, 0, 0, 7); g.fill(); }); }
      const X = m => m * sx, o = 14; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.fillStyle = '#fff';
      g.strokeRect(o, o, w - 2 * o, h - 2 * o); g.beginPath(); g.moveTo(w / 2, o); g.lineTo(w / 2, h - o); g.stroke();
      g.beginPath(); g.arc(w / 2, h / 2, X(9.15), 0, 7); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 7, 0, 7); g.fill();
      [0, 1].forEach(s => { const d = s ? -1 : 1, x0 = s ? w - o : o; g.strokeRect(Math.min(x0, x0 + d * X(16.5)), h / 2 - X(20.16), X(16.5), X(40.32)); g.strokeRect(Math.min(x0, x0 + d * X(5.5)), h / 2 - X(9.16), X(5.5), X(18.32)); g.beginPath(); g.arc(x0 + d * X(11), h / 2, 6, 0, 7); g.fill(); g.beginPath(); g.arc(x0 + d * X(11), h / 2, X(9.15), s ? Math.PI - .93 : -.93, s ? Math.PI + .93 : .93); g.stroke(); });
      [[o, o, 0], [w - o, o, Math.PI / 2], [w - o, h - o, Math.PI], [o, h - o, -Math.PI / 2]].forEach(([x, y, a]) => { g.beginPath(); g.arc(x, y, X(1), a, a + Math.PI / 2); g.stroke(); });
    });
    if (c.track) flat(105 + 2 * off + 12, 68 + 2 * off + 12, lam({ map: tex(1024, 760, (g, w, h) => { g.fillStyle = '#4b8f50'; g.fillRect(0, 0, w, h); const rr = (m, col, lw) => { g.beginPath(); const r = (h - 2 * m) / 2; g.moveTo(m + r, m); g.lineTo(w - m - r, m); g.arc(w - m - r, h / 2, r, -Math.PI / 2, Math.PI / 2); g.lineTo(m + r, h - m); g.arc(m + r, h / 2, r, Math.PI / 2, Math.PI * 1.5); g.closePath(); if (lw) { g.strokeStyle = col; g.lineWidth = lw; g.stroke(); } else { g.fillStyle = col; g.fill(); } }; rr(6, '#a8482f'); for (let i = 0; i < 7; i++) rr(10 + i * 9, 'rgba(255,255,255,.8)', 1.5); rr(72, '#4b8f50'); noise(g, w, h, 4000, .06); }) }), 0, -.05, 0);
    else flat(105 + 16, 68 + 14, lam({ map: tex(128, 128, (g, w, h) => { g.fillStyle = ['#70894a', '#3d8443', '#34883f', '#2a853b'][lvl]; g.fillRect(0, 0, w, h); noise(g, w, h, 700, .08); }, 8, 6) }), 0, -.05, 0);
    flat(105, 68, lam({ map: pitchTex }), 0, .06, 0);
    // golovi
    const netTex = tex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = f.mreze ? 'rgba(255,255,255,.95)' : 'rgba(200,200,190,.6)'; g.lineWidth = f.mreze ? 3 : 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); } }, 1, 1);
    const netM = (u, v) => { const t = netTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(u, v); return new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false }); };
    const white = lam({ color: f.mreze ? 0xffffff : 0xd8d6cc });
    [-1, 1].forEach(s => {
      const x = s * 52.5, xb = x + s * 2.2;
      [-3.66, 3.66].forEach(z => { const p = new T.Mesh(new T.CylinderGeometry(.1, .1, 2.44, 8), white); p.position.set(x, 1.22, z); add(p, true); });
      const bar = new T.Mesh(new T.CylinderGeometry(.1, .1, 7.42, 8), white); bar.rotation.x = Math.PI / 2; bar.position.set(x, 2.44, 0); add(bar, true);
      quad([[xb, 0, -3.66], [xb, 0, 3.66], [xb, 1.9, 3.66], [xb, 1.9, -3.66]], netM(12, 4));
      quad([[x, 2.44, -3.66], [x, 2.44, 3.66], [xb, 1.9, 3.66], [xb, 1.9, -3.66]], netM(12, 4));
      [-3.66, 3.66].forEach(z => quad([[x, 0, z], [xb, 0, z], [xb, 1.9, z], [x, 2.44, z]], netM(4, 4)));
    });
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => { const p = new T.Mesh(new T.CylinderGeometry(.04, .04, 1.6, 6), lam({ color: 0xffffff })); p.position.set(a * 52.5, .8, b * 34); scene.add(p); quad([[a * 52.5, 1.6, b * 34], [a * 52.5 - a * .6, 1.45, b * 34], [a * 52.5 - a * .6, 1.2, b * 34], [a * 52.5, 1.25, b * 34]], new T.MeshBasicMaterial({ color: 0xd22b2b, side: T.DoubleSide }), 1, 1); });
    // reklamne table oko terena
    const adTex = tex(1024, 64, (g, w, h) => { const items = [['#0e3a8a', '#f2b705', 'PREMIJER LIGA BiH'], [c1, APP.lum(c1) > .6 ? '#111' : '#fff', c.name.toUpperCase()], ['#111418', '#fff', c.stadium.toUpperCase().slice(0, 22)], ['#f2b705', '#111', c.city.toUpperCase()]]; if (sponName('boards')) items[3] = ['#ffffff', '#111', sponName('boards').toUpperCase()]; if (sponName('shirt')) items[2] = ['#111418', '#f6c21c', sponName('shirt').toUpperCase()]; items.forEach((it, i) => { g.fillStyle = it[0]; g.fillRect(i * 256, 0, 256, h); g.fillStyle = it[1]; g.font = '700 30px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it[2], i * 256 + 128, h / 2 + 2, 240); }); });
    const adM = rep => { const t = adTex.clone(); t.needsUpdate = true; t.wrapS = T.RepeatWrapping; t.repeat.set(rep, 1); return new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }); };
    const az = 34 + 3.2 + (c.track ? 1 : 0), ax = 52.5 + 4.2;
    quad([[50, 0, -az], [-50, 0, -az], [-50, 1, -az], [50, 1, -az]], adM(3)); quad([[-50, 0, az], [-20, 0, az], [-20, 1, az], [-50, 1, az]], adM(1)); quad([[20, 0, az], [50, 0, az], [50, 1, az], [20, 1, az]], adM(1));
    [-1, 1].forEach(s => quad([[s * ax, 0, s * 30], [s * ax, 0, -s * 30], [s * ax, 1, -s * 30], [s * ax, 1, s * 30]], adM(2)));
    // klupe za rezervne igrace
    [-11, 11].forEach(x => { box(9, .5, 1.4, lam({ color: 0x2b3138 }), x, .45, az + .2, null, true); box(9, 2.1, .15, new T.MeshLambertMaterial({ color: 0xbfe0ee, transparent: true, opacity: .55 }), x, 1.2, az + 1.1); box(9.2, .15, 2, new T.MeshLambertMaterial({ color: 0xbfe0ee, transparent: true, opacity: .6 }), x, 2.25, az + .3, null, true); });
    // tribine
    const conc = lam({ map: tex(128, 128, (g, w, h) => { g.fillStyle = '#b4b7b1'; g.fillRect(0, 0, w, h); noise(g, w, h, 900, .08); g.strokeStyle = 'rgba(0,0,0,.12)'; g.strokeRect(0, 0, w, h); }, 1, 1), side: T.DoubleSide });
    const seatTex = tex(512, 128, (g, w, h) => {
      g.fillStyle = '#8f938d'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) { g.fillStyle = '#c5c8c2'; g.fillRect(0, r * 32 + 27, w, 5); for (let s = 0; s < 32; s++) { if (s === 15 || s === 16) { g.fillStyle = '#a6a9a3'; g.fillRect(s * 16, r * 32, 16, 27); g.fillStyle = '#e3c53a'; g.fillRect(s * 16, r * 32 + 24, 16, 3); continue; } g.fillStyle = (s + r * 3) % 11 === 0 ? sc2 : sc1; g.fillRect(s * 16 + 2, r * 32 + 5, 12, 20); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(s * 16 + 2, r * 32 + 5, 12, 5); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(s * 16 + 2, r * 32 + 21, 12, 4); } }
    });
    const facTex = tex(256, 256, (g, w, h) => { g.fillStyle = '#c9ccc6'; g.fillRect(0, 0, w, h); noise(g, w, h, 1500, .06); g.fillStyle = c1; g.fillRect(0, h - 26, w, 14); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { g.fillStyle = '#39485a'; g.fillRect(i * 64 + 12, 30 + r * 62, 40, 34); g.fillStyle = 'rgba(190,220,240,.35)'; g.fillRect(i * 64 + 12, 30 + r * 62, 40, 10); } g.fillStyle = '#2a2f35'; g.fillRect(100, h - 60, 56, 60); });
    const fill = S ? Math.min(1, G.demand(S, c) / Math.max(1, G.capOf(c))) : .5;
    const crowdCols = [sc1, c1 === sc1 ? c2 : c1, '#e9e3d6', '#2b3138', '#c9a27c', '#7c5a43', '#b33', '#335'].map(x => new T.Color(x));
    const totalSeats = Math.max(1, G.capOf(c)), maxCrowd = small ? 1800 : 3600, info = {};
    const anim = [], lamps = [], showL = [], glows = [], cones = [];
    const glowTex = tex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.22, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const sprite = (col, sc, parent) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); sp.scale.set(sc, sc, 1); (parent || scene).add(sp); return sp; };
    const wheelG = new T.CylinderGeometry(.38, .38, .28, 10); wheelG.rotateX(Math.PI / 2); const tyre = lam({ color: 0x111214 }), glassM = lam({ color: 0x18222e }), chrome = lam({ color: 0xc9ced3 });
    function mkCar(col, van) { // prednji kraj gleda u +x
      const g = new T.Group(), L = van ? 5 : 4.3, paint = lam({ color: col });
      const b = new T.Mesh(new T.BoxGeometry(L, .7, 1.85), paint); b.position.y = .72; b.castShadow = true; g.add(b);
      const cab = new T.Mesh(new T.BoxGeometry(van ? 3.4 : 2.3, van ? 1.1 : .66, 1.7), glassM); cab.position.set(van ? -.5 : -.25, van ? 1.6 : 1.38, 0); g.add(cab);
      const roof = new T.Mesh(new T.BoxGeometry(van ? 3.3 : 2.05, .09, 1.62), paint); roof.position.set(van ? -.5 : -.25, van ? 2.18 : 1.74, 0); g.add(roof);
      [[.42, 0], [-.42, 0]].forEach(([dz]) => { const pl = new T.Mesh(new T.BoxGeometry(.1, van ? 1.1 : .66, .1), paint); pl.position.set(van ? -.5 : -.25, van ? 1.6 : 1.38, dz * 2); g.add(pl); });
      [[L / 2 - .9, .93], [L / 2 - .9, -.93], [-L / 2 + .9, .93], [-L / 2 + .9, -.93]].forEach(([x, z]) => { const w = new T.Mesh(wheelG, tyre); w.position.set(x, .38, z); g.add(w); const hub = new T.Mesh(new T.CylinderGeometry(.18, .18, .3, 8), chrome); hub.rotation.x = Math.PI / 2; hub.position.set(x, .38, z); g.add(hub); });
      [.6, -.6].forEach(z => { const hl = new T.Mesh(new T.BoxGeometry(.08, .2, .4), new T.MeshBasicMaterial({ color: 0xfff6d5 })); hl.position.set(L / 2 + .02, .8, z); g.add(hl); const tl = new T.Mesh(new T.BoxGeometry(.08, .2, .4), new T.MeshBasicMaterial({ color: 0xd22b2b })); tl.position.set(-L / 2 - .02, .8, z); g.add(tl); });
      const bump = new T.Mesh(new T.BoxGeometry(L + .12, .18, 1.9), lam({ color: 0x23272c })); bump.position.y = .42; g.add(bump);
      return g;
    }
    function mkBus() { // klupski autobus s bojama, imenom i sponzorom
      const g = new T.Group(), L = 12.5, tc = APP.lum(c1) > .6 ? '#111' : '#fff', sn = sponName('bus') || sponName('shirt');
      const side = () => tex(1024, 256, (x, w, h) => { x.fillStyle = c1; x.fillRect(0, 0, w, h); x.fillStyle = c2; x.beginPath(); x.moveTo(0, h); x.lineTo(w * .55, h); x.lineTo(w * .82, h * .52); x.lineTo(w, h * .52); x.lineTo(w, h * .66); x.lineTo(w * .84, h * .66); x.lineTo(w * .6, h); x.fill(); x.fillStyle = '#10151b'; x.fillRect(40, 26, w - 150, 84); x.fillStyle = 'rgba(160,200,230,.25)'; for (let i = 0; i < 9; i++) x.fillRect(48 + i * 96, 32, 86, 30); x.fillStyle = tc; x.font = '900 70px Barlow Condensed, Arial Narrow, sans-serif'; x.textBaseline = 'middle'; x.fillText(c.name.toUpperCase(), 60, 168, w * .5); if (sn) { x.fillStyle = '#fff'; x.fillRect(w * .62, 128, w * .3, 60); x.fillStyle = '#111'; x.font = '800 40px Barlow Condensed, Arial Narrow, sans-serif'; x.textAlign = 'center'; x.fillText(sn.toUpperCase(), w * .77, 160, w * .28); } });
      const pm = lam({ color: c1 }), body = new T.Mesh(new T.BoxGeometry(L, 3, 2.6), [pm, pm, pm, lam({ color: 0x23272c }), lam({ map: side() }), lam({ map: side() })]); body.position.y = 2.05; body.castShadow = true; g.add(body);
      const ws = new T.Mesh(new T.BoxGeometry(.1, 1.5, 2.3), glassM); ws.position.set(L / 2 + .03, 2.5, 0); g.add(ws); const rw = new T.Mesh(new T.BoxGeometry(.1, 1.1, 2.1), glassM); rw.position.set(-L / 2 - .03, 2.7, 0); g.add(rw);
      [[L / 2 - 2, 1.32], [L / 2 - 2, -1.32], [-L / 2 + 2.4, 1.32], [-L / 2 + 2.4, -1.32], [-L / 2 + 3.6, 1.32], [-L / 2 + 3.6, -1.32]].forEach(([x, z]) => { const w = new T.Mesh(new T.CylinderGeometry(.55, .55, .36, 12), tyre); w.rotation.x = Math.PI / 2; w.position.set(x, .55, z); g.add(w); const hub = new T.Mesh(new T.CylinderGeometry(.26, .26, .38, 8), chrome); hub.rotation.x = Math.PI / 2; hub.position.set(x, .55, z); g.add(hub); });
      [.9, -.9].forEach(z => { const hl = new T.Mesh(new T.BoxGeometry(.08, .28, .5), new T.MeshBasicMaterial({ color: 0xfff6d5 })); hl.position.set(L / 2 + .04, 1.05, z); g.add(hl); const mr = new T.Mesh(new T.BoxGeometry(.5, .5, .12), lam({ color: 0x23272c })); mr.position.set(L / 2 - .1, 2.9, z * 1.62); g.add(mr); });
      const ac = new T.Mesh(new T.BoxGeometry(3.4, .35, 1.6), lam({ color: 0xdfe3e7 })); ac.position.set(-1.5, 3.72, 0); g.add(ac);
      return g;
    }
    const roofTex = tex(64, 64, (g, w, h) => { g.fillStyle = '#5b6168'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; g.fillRect(i * 8, 0, 4, h); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, w, 2); noise(g, w, h, 200, .06); });
    const solarTex = tex(64, 64, (g, w, h) => { g.fillStyle = '#0d1f3f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7f93b5'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); g.strokeStyle = 'rgba(150,180,230,.35)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); } });
    const glassTex = tex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#6f9fc0'); gr.addColorStop(.5, '#a9cfe6'); gr.addColorStop(1, '#5d8cae'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = '#2d3b48'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); } for (let j = 0; j <= 4; j++) { g.beginPath(); g.moveTo(0, j * 64); g.lineTo(w, j * 64); g.stroke(); } g.fillStyle = c1; g.fillRect(0, h - 22, w, 22); g.fillStyle = '#20262d'; g.fillRect(104, h - 70, 48, 70); });
    const paveTex = tex(128, 128, (g, w, h) => { g.fillStyle = '#b3b0a7'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#bdb9af', '#aeaaa0', '#c4c0b6', '#b6b2a8'][(x * 3 + y * 5) % 4]; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } noise(g, w, h, 700, .06); });
    const rep = (t0, u, v) => { const t = t0.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(u, v); return t; };
    const stepTex = tex(256, 32, (g, w, h) => { g.fillStyle = '#9a9d97'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9ccc6'; g.fillRect(0, h - 9, w, 9); g.fillStyle = '#7d807b'; g.fillRect(0, 0, w, 3); g.fillStyle = '#e0c233'; g.fillRect(w - 26, h - 9, 26, 3); g.fillStyle = '#868984'; g.fillRect(w - 26, 0, 26, h - 9); noise(g, w, h, 300, .08); });
    const stepM = (u, v) => { const t = stepTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(u, v); return lam({ map: t, side: T.DoubleSide }); };
    const skin = ['#e8c3a0', '#d6a77e', '#b9865c', '#f0d2b6', '#8a5a3c'].map(x => new T.Color(x));
    function stand(side, seats, o) {
      if (seats <= 0) return;
      o = o || {}; const sx = (c.sx && c.sx[side]) || {};
      const long = side === 'W' || side === 'E', len = o.len || (long ? 105 + (c.bowl ? 0 : off * 1.2) : 68 + off * 1.2);
      const rows = Math.max(5, Math.min(80, Math.round(seats / (len * 2)))), grp = new T.Group();
      const z0 = o.z0 || (long ? 34 : 52.5) + 6 + off, two = rows > 30 || (sx.tier2 && rows >= 10), tiers = two ? [Math.round(rows * .55), rows - Math.round(rows * .55)] : [rows];
      let z = z0, y = 1.4, pts = [];
      const sm = (u, v) => { const t = seatTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(u, v); return lam({ map: t, side: T.DoubleSide }); };
      quad([[len / 2, 0, z0], [-len / 2, 0, z0], [-len / 2, 1.4, z0], [len / 2, 1.4, z0]], conc, len / 6, 1, grp);
      tiers.forEach((n, ti) => {
        const d = n * .82, rise = n * (ti ? .56 : .44), za = z, ya = y;
        quad([[len / 2, ya, za], [-len / 2, ya, za], [-len / 2, ya + rise, za + d], [len / 2, ya + rise, za + d]], small ? sm(len / 16, n / 4) : stepM(len / 14, n), 1, 1, grp);
        [-1, 1].forEach(e => { const x = e * len / 2; quad([[x, 0, za], [x, 0, za + d], [x, ya + rise, za + d], [x, ya, za]], conc, d / 6, 2, grp); });
        pts.push({ za, ya, d, rise, n });
        z = za + d; y = ya + rise;
        if (two && !ti) { const bm = new T.Mesh(new T.BoxGeometry(len, 3.2, 2.4), lam({ color: 0x26303a })); bm.position.set(0, y + 1.6, z + 1.2); bm.castShadow = true; grp.add(bm); const gl = new T.Mesh(new T.PlaneGeometry(len - 2, 1.8), new T.MeshBasicMaterial({ color: 0x9fc6dd })); gl.position.set(0, y + 1.9, z - .02); gl.rotation.y = Math.PI; grp.add(gl); z += 2.4; y += 3.2; }
      });
      const zEnd = z, top = y, ft = facTex.clone(); ft.needsUpdate = true; ft.wrapS = T.RepeatWrapping; ft.repeat.set(Math.max(1, Math.round(len / 22)), 1);
      const back = new T.Mesh(new T.BoxGeometry(len + 1.5, top + 2.2, 1.6), [conc, conc, conc, conc, lam({ map: sx.facade ? rep(glassTex, Math.max(1, Math.round(len / 26)), 1) : ft }), conc]); back.position.set(0, (top + 2.2) / 2, zEnd + .8); back.castShadow = true; grp.add(back);
      if (roofOn[side]) {
        const ry0 = top + 7, zb = zEnd + 2, zf = z0 + (zEnd - z0) * .12, ry1 = ry0 + 3.2, steel = lam({ color: 0x7d858c });
        const rm = sx.glass ? new T.MeshLambertMaterial({ color: 0xbfe3f2, side: T.DoubleSide, transparent: true, opacity: .42 }) : new T.MeshLambertMaterial({ map: rep(roofTex, len / 5, 1), side: T.DoubleSide });
        const prof = u => ({ z: zb + (zf - zb) * u, y: ry0 + (ry1 - ry0) * u + (sx.arch ? Math.sin(u * Math.PI) * 4.2 : 0) }), NS = sx.arch ? 8 : 1;
        for (let k = 0; k < NS; k++) { const a = prof(k / NS), b = prof((k + 1) / NS); const rf = quad([[len / 2 + 1, a.y, a.z], [-len / 2 - 1, a.y, a.z], [-len / 2 - 1, b.y, b.z], [len / 2 + 1, b.y, b.z]], rm, 1, 1, grp); rf.castShadow = true;
          if (f.solar && !sx.glass && k < Math.ceil(NS * .6)) quad([[len / 2 - 3, a.y + .25, a.z - (NS === 1 ? 1.5 : 0)], [-len / 2 + 3, a.y + .25, a.z - (NS === 1 ? 1.5 : 0)], [-len / 2 + 3, (NS === 1 ? (a.y + b.y) / 2 : b.y) + .25, NS === 1 ? (a.z + b.z) / 2 : b.z], [len / 2 - 3, (NS === 1 ? (a.y + b.y) / 2 : b.y) + .25, NS === 1 ? (a.z + b.z) / 2 : b.z]], new T.MeshLambertMaterial({ map: rep(solarTex, Math.round(len / 3), NS === 1 ? 4 : 1), side: T.DoubleSide }), 1, 1, grp); }
        const pf = prof(1); box(len + 2, 1.3, .5, lam({ color: 0xe8eaeb }), 0, pf.y - .2, pf.z, grp, true); box(len + 2, 1.3, .5, lam({ color: 0x3d4248 }), 0, ry0, zb, grp);
        for (let i = 0; i <= 8; i++) { const x = -len / 2 + i * len / 8;
          for (let k = 0; k < NS; k++) { const a = prof(k / NS), b = prof((k + 1) / NS), L = Math.hypot(b.z - a.z, b.y - a.y); const bm = new T.Mesh(new T.BoxGeometry(.5, 1.1, L), steel); bm.position.set(x, (a.y + b.y) / 2 + .6, (a.z + b.z) / 2); bm.rotation.x = Math.atan2(b.y - a.y, a.z - b.z); grp.add(bm); }
          const col = new T.Mesh(new T.CylinderGeometry(.45, .45, ry0 + .6, 8), steel); col.position.set(x, (ry0 + .6) / 2, zEnd + 1.8); col.castShadow = true; grp.add(col);
          if (i < 8 && !sx.arch) { const dg = new T.Mesh(new T.BoxGeometry(.25, .25, Math.hypot(len / 8, 3)), steel); dg.position.set(x + len / 16, ry0 - 1.2, zb - .2); dg.rotation.y = Math.PI / 2; dg.rotation.z = Math.atan2(3, len / 8) * (i % 2 ? 1 : -1); grp.add(dg); } }
        if (sx.rooflights && o.main !== false) { const n = Math.max(4, Math.round(len / 9)); for (let i = 0; i < n; i++) { const x = -len / 2 + (i + .5) * len / n; box(3.2, .7, 1, new T.MeshBasicMaterial({ color: 0xfff6cf }), x, pf.y - 1.2, pf.z + .6, grp); box(3.6, .25, 1.3, lam({ color: 0x2b3138 }), x, pf.y - .75, pf.z + .6, grp); }
          const sp = new T.SpotLight(0xfff3d0, 0, 300, .9, .5, 1); sp.position.set(0, pf.y - 1, pf.z); sp.target.position.set(0, 0, 0); grp.add(sp); grp.add(sp.target); lamps.push(sp); }
      }
      if (sx.sign && o.main !== false) { const sw = Math.min(len * .7, 64), stx = tex(1024, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '900 104px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = APP.lum(c1) > .6 ? '#111' : '#fff'; g.strokeText(c.name.toUpperCase(), w / 2, h / 2 + 6, w * .96); g.fillStyle = c1; g.fillText(c.name.toUpperCase(), w / 2, h / 2 + 6, w * .96); }); const sg = new T.Mesh(new T.PlaneGeometry(sw, sw / 8), new T.MeshBasicMaterial({ map: stx, transparent: true, side: T.DoubleSide })); sg.position.set(0, top + 2.2 + sw / 16 + .3, zEnd + 1.2); grp.add(sg); box(sw, .3, .4, lam({ color: 0x3d4248 }), 0, top + 2.3, zEnd + 1.2, grp); }
      if (side === (c.stands.S > 0 ? 'S' : 'E') && f.videozid && o.main !== false) { box(22, 10, 1.2, lam({ color: 0x111418 }), 0, top + 9.5, zEnd + .8, grp, true); box(1.2, top + 5, 1.2, lam({ color: 0x7d858c }), -8, (top + 5) / 2, zEnd + 1.7, grp); box(1.2, top + 5, 1.2, lam({ color: 0x7d858c }), 8, (top + 5) / 2, zEnd + 1.7, grp); const vt = tex(512, 230, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c1); gr.addColorStop(1, '#0b1220'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = APP.lum(c1) > .6 ? '#111' : '#fff'; g.textAlign = 'center'; g.font = '900 120px Barlow Condensed, Arial Narrow, sans-serif'; g.fillText(c.short, w / 2, 135); g.font = '700 40px Barlow Condensed, Arial Narrow, sans-serif'; g.fillStyle = '#f6c21c'; g.fillText((c.nick || c.city).toUpperCase(), w / 2, 195, w * .9); }); const scr = new T.Mesh(new T.PlaneGeometry(20.6, 8.8), new T.MeshBasicMaterial({ map: vt })); scr.position.set(0, top + 9.5, zEnd + .15); scr.rotation.y = Math.PI; grp.add(scr); }
      // pojedinacna sjedala (desktop) i mjesta za publiku
      const seatPos = [];
      if (!small) {
        let step = .62, total = 0; pts.forEach(t => total += t.n * Math.floor((len - 2) / step * .9)); if (total > 11000) step *= total / 11000;
        pts.forEach(t => { for (let r = 0; r < t.n; r++) { const k = (r + .35) / t.n, y = t.ya + t.rise * k + .28, z = t.za + t.d * k; for (let x = -len / 2 + 1; x < len / 2 - 1; x += step) { if (((x + len / 2) % 14) > 12.5) continue; seatPos.push([x, y, z]); } } });
        const pan = new T.InstancedMesh(new T.BoxGeometry(step * .78, .12, .42), new T.MeshLambertMaterial({ color: 0xffffff }), seatPos.length), bk = new T.InstancedMesh(new T.BoxGeometry(step * .78, sx.seats2 ? .66 : .46, sx.seats2 ? .12 : .08), new T.MeshLambertMaterial({ color: 0xffffff }), seatPos.length), d0 = new T.Object3D(), ca = new T.Color(sc1), cb = new T.Color(sc2), cc = ca.clone().multiplyScalar(.82);
        seatPos.forEach((p, i) => { d0.position.set(p[0], p[1], p[2]); d0.updateMatrix(); pan.setMatrixAt(i, d0.matrix); d0.position.set(p[0], p[1] + .26, p[2] + .2); d0.updateMatrix(); bk.setMatrixAt(i, d0.matrix); const blk = Math.floor((p[0] + len / 2) / 14), col = (blk + Math.floor(p[2] / 6)) % 5 === 0 ? cb : (Math.floor(p[2] * 1.22) % 2 ? ca : cc); pan.setColorAt(i, col); bk.setColorAt(i, col); });
        pan.receiveShadow = true; grp.add(pan); grp.add(bk);
      }
      // VIP loze, LED traka, mozaik, navijacka tribina
      if (sx.vip && o.main !== false) { const vw = Math.min(len * .7, 60); box(vw, 3, 3.4, lam({ color: 0x1d2228 }), 0, top + 1.5, zEnd - 1.9, grp, true); for (let i = 0; i < Math.round(vw / 6); i++) { const gl = new T.Mesh(new T.PlaneGeometry(5.2, 2), new T.MeshBasicMaterial({ color: 0xa9d4ea })); gl.position.set(-vw / 2 + 3 + i * 6, top + 1.6, zEnd - 3.62); gl.rotation.y = Math.PI; grp.add(gl); } }
      if (sx.led) { const lt = tex(1024, 32, (g, w, h) => { g.fillStyle = '#05080f'; g.fillRect(0, 0, w, h); g.font = '700 24px Barlow Condensed, Arial Narrow, sans-serif'; g.textBaseline = 'middle'; const words = [c.name.toUpperCase(), 'PREMIJER LIGA BiH', c.stadium.toUpperCase().slice(0, 20)]; let x = 10; for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#f6c21c' : '#ffffff'; g.fillText(words[i % 3], x, h / 2 + 1); x += g.measureText(words[i % 3]).width + 40; } }, 2, 1); const lm = new T.MeshBasicMaterial({ map: lt, side: T.DoubleSide }); quad([[len / 2, .25, z0 - .08], [-len / 2, .25, z0 - .08], [-len / 2, 1.3, z0 - .08], [len / 2, 1.3, z0 - .08]], lm, 1, 1, grp); anim.push(t => { lt.offset.x = (t * .06) % 1; }); }
      if (sx.mosaic && o.main !== false) { const t0 = pts[0], mt = tex(512, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = sc2; g.font = '900 120px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.short, w / 2, h / 2 + 6, w * .9); }); const mw = Math.min(len * .5, 44), e = .12; quad([[mw / 2, t0.ya + t0.rise * .12 + e, t0.za + t0.d * .12], [-mw / 2, t0.ya + t0.rise * .12 + e, t0.za + t0.d * .12], [-mw / 2, t0.ya + t0.rise * .92 + e, t0.za + t0.d * .92], [mw / 2, t0.ya + t0.rise * .92 + e, t0.za + t0.d * .92]], new T.MeshBasicMaterial({ map: mt, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: .92 }), 1, 1, grp); }
      if (sx.tifo && o.main !== false) {
        const t0 = pts[0], bt = tex(1024, 64, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 64, 0, 64, h); } g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(w * .25, 6, w * .5, h - 12); g.fillStyle = '#fff'; g.font = '800 40px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((c.nick || c.name).toUpperCase(), w / 2, h / 2 + 2, w * .46); });
        const bw = Math.min(len * .62, 60); quad([[bw / 2, .15, z0 - .12], [-bw / 2, .15, z0 - .12], [-bw / 2, 1.7, z0 - .12], [bw / 2, 1.7, z0 - .12]], new T.MeshBasicMaterial({ map: bt, side: T.DoubleSide }), 1, 1, grp);
        const ft = [tex(64, 40, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 16, 0, 16, h); } }), tex(64, 40, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; g.fillRect(0, 14, w, 12); }), tex(64, 40, (g, w, h) => { g.fillStyle = c2; g.fillRect(0, 0, w, h); g.fillStyle = c1; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h / 2); g.lineTo(0, h); g.fill(); })];
        const nf = small ? 8 : 14; for (let j = 0; j < nf; j++) { const k = .15 + Math.random() * .7, x = (Math.random() - .5) * bw, y = t0.ya + t0.rise * k + .9, z = t0.za + t0.d * k; const pole = new T.Mesh(new T.CylinderGeometry(.06, .06, 4.2, 5), lam({ color: 0xdddddd })); pole.position.set(x, y + 2.1, z); grp.add(pole); const fg = new T.PlaneGeometry(3.2, 2, 6, 1); fg.translate(1.6, 0, 0); const fm = new T.Mesh(fg, new T.MeshBasicMaterial({ map: ft[j % 3], side: T.DoubleSide })); fm.position.set(x, y + 3.2, z); grp.add(fm); const ph = Math.random() * 6; anim.push(t => { fm.rotation.y = Math.sin(t * 2.4 + ph) * .9; pole.rotation.z = fm.rotation.z = Math.sin(t * 1.7 + ph) * .22; }); }
        const cw = Math.min(len * .26, 26), ct = tex(256, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; g.beginPath(); g.moveTo(0, h * .62); g.lineTo(w, h * .2); g.lineTo(w, h * .42); g.lineTo(0, h * .84); g.fill(); g.fillStyle = APP.lum(c1) > .6 ? '#111' : '#fff'; g.font = '900 86px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.fillText(c.short, w / 2, h * .36, w * .9); if (c.founded) { g.font = '800 44px Barlow Condensed, Arial Narrow, sans-serif'; g.fillText(c.founded, w / 2, h * .95); } });
        const cq = quad([[cw / 2, t0.ya + t0.rise * .2 + 1.3, t0.za + t0.d * .2], [-cw / 2, t0.ya + t0.rise * .2 + 1.3, t0.za + t0.d * .2], [-cw / 2, t0.ya + t0.rise * .85 + 1.3, t0.za + t0.d * .85], [cw / 2, t0.ya + t0.rise * .85 + 1.3, t0.za + t0.d * .85]], new T.MeshBasicMaterial({ map: ct, side: T.DoubleSide }), 1, 1, grp); cq.position.x = bw * .3 * (side === 'W' || side === 'N' ? -1 : 1); anim.push(t => { cq.position.y = Math.sin(t * 3) * .25; });
        for (let j = 0; j < (small ? 2 : 5); j++) { const k = .2 + Math.random() * .6, fx = (Math.random() - .5) * bw, fy = t0.ya + t0.rise * k + 2, fz = t0.za + t0.d * k, fl = sprite(0xff3b2f, 7, grp), sm = sprite(0xcfcfcf, 6, grp); sm.material.blending = T.NormalBlending; fl.position.set(fx, fy, fz); anim.push(t => { fl.material.opacity = o.night ? .65 + Math.sin(t * 21 + j * 2) * .3 : 0; const q = (t * .22 + j * .37) % 1; sm.position.set(fx + q * 4, fy + 1 + q * 16, fz); sm.scale.setScalar(5 + q * 16); sm.material.opacity = o.night ? (1 - q) * .3 : 0; }); }
      }
      const n = Math.round(maxCrowd * seats / totalSeats * Math.min(1, fill * (sx.tifo ? 1.7 : 1)));
      if (seatPos.length) {
        const frac = Math.min(.97, fill * (sx.tifo ? 1.7 : 1)), pick = seatPos.filter(() => Math.random() < frac), cn = pick.length;
        if (cn) { const body = new T.InstancedMesh(new T.BoxGeometry(.4, .62, .28), new T.MeshLambertMaterial({ color: 0xffffff }), cn), head = new T.InstancedMesh(new T.SphereGeometry(.15, 6, 5), new T.MeshLambertMaterial({ color: 0xffffff }), cn), d1 = new T.Object3D();
          pick.forEach((p, i) => { const up = sx.tifo && Math.random() < .6 ? .28 : 0; d1.position.set(p[0], p[1] + .42 + up, p[2] + .02); d1.rotation.y = (Math.random() - .5) * .5; d1.updateMatrix(); body.setMatrixAt(i, d1.matrix); d1.position.y += .46; d1.updateMatrix(); head.setMatrixAt(i, d1.matrix); body.setColorAt(i, crowdCols[Math.random() < (sx.tifo ? .8 : .4) ? 0 : Math.floor(Math.random() * crowdCols.length)]); head.setColorAt(i, skin[Math.floor(Math.random() * skin.length)]); });
          grp.add(body); grp.add(head); }
      } else if (n > 0) {
        const im = new T.InstancedMesh(new T.BoxGeometry(.36, .8, .3), new T.MeshLambertMaterial({ color: 0xffffff }), n), dm = new T.Object3D();
        for (let i = 0; i < n; i++) { const t = pts[Math.floor(Math.random() * pts.length)], r = Math.floor(Math.random() * t.n), k = (r + .5) / t.n; let x = (Math.random() - .5) * (len - 2); x = Math.round(x * 2) / 2; if (Math.abs((x + len / 2) % 16 - 7.75) < .6) x += 1.2; dm.position.set(x, t.ya + t.rise * k + .55, t.za + t.d * k); dm.rotation.y = (Math.random() - .5) * .4; dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); im.setColorAt(i, crowdCols[Math.random() < (sx.tifo ? .8 : .45) ? 0 : Math.floor(Math.random() * crowdCols.length)]); }
        grp.add(im);
      }
      if (side === 'W' && f.press) { const pb = new T.Mesh(new T.BoxGeometry(14 + f.press * 9, 3.4, 3.2), new T.MeshLambertMaterial({ color: 0x9fc6dd, transparent: true, opacity: .8 })); pb.position.set(0, top + 3.9, zEnd - .2); grp.add(pb); box(15 + f.press * 9, .3, 3.6, lam({ color: 0x2b3138 }), 0, top + 5.7, zEnd - .2, grp); }
      if (side === 'W') { box(5 + f.svlacionice * 2.5, 2.6, 5, lam({ color: 0x1d2228 }), 0, 1.3, z0 - 2.2, grp); if (f.svlacionice) box(7 + f.svlacionice * 2.5, .25, 5.4, lam({ color: c1 }), 0, 2.75, z0 - 2.2, grp); }
      if (side === 'N' && f.semafor && o.main !== false) { box(18, 8, 1.2, lam({ color: 0x111418 }), 0, top + 8.5, zEnd + .8, grp, true); box(1, top + 5, 1, lam({ color: 0x7d858c }), -6, (top + 5) / 2, zEnd + 1.6, grp); box(1, top + 5, 1, lam({ color: 0x7d858c }), 6, (top + 5) / 2, zEnd + 1.6, grp); const scr = new T.Mesh(new T.PlaneGeometry(16.6, 6.8), new T.MeshBasicMaterial({ map: tex(512, 210, (g, w, h) => { g.fillStyle = '#0b1220'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6c21c'; g.textAlign = 'center'; g.font = '700 46px Barlow Condensed, Arial Narrow, sans-serif'; g.fillText(c.name.toUpperCase().slice(0, 20), w / 2, 60, 480); g.fillStyle = '#fff'; g.font = '700 96px Barlow Condensed, Arial Narrow, sans-serif'; g.fillText('0 : 0', w / 2, 160); }) })); scr.position.set(0, top + 8.5, zEnd + .15); scr.rotation.y = Math.PI; grp.add(scr); }
      grp.rotation.y = o.rot != null ? o.rot : { W: 0, E: Math.PI, N: -Math.PI / 2, S: Math.PI / 2 }[side];
      if (o.cx) grp.position.x = o.cx;
      scene.add(grp); if (o.main !== false) info[side] = { z0, zEnd: o.cx ? zEnd + Math.abs(o.cx) : zEnd, top, len, depth: zEnd - z0, roof: !!roofOn[side], glass: !!sx.glass };
    }
    stand('W', c.stands.W); stand('E', c.stands.E);
    if (c.bowl) { const n = 7, r0 = 34 + 6 + off, seg = 2 * (r0 + 9) * Math.tan(Math.PI / (2 * n)); [['N', -1], ['S', 1]].forEach(([k, sg]) => { if (c.stands[k] > 0) for (let i = 0; i < n; i++) stand(k, c.stands[k] / n * (105 / seg) * (seg / 105) * n / n, { len: seg, z0: r0, rot: sg * (i + .5) / n * Math.PI, cx: sg * 52.5, main: i === 3, }); }); }
    else { stand('N', c.stands.N); stand('S', c.stands.S); }
    // uglovi: spajaju dvije susjedne tribine u luku
    if (!c.bowl && c.corners) Object.keys(c.corners).forEach(key => {
      if (!c.corners[key]) return; const A = info[key[1]], B = info[key[0]]; if (!A || !B) return; // A: zapad/istok, B: sjever/jug
      const sxn = key[0] === 'N' ? -1 : 1, szn = key[1] === 'W' ? 1 : -1, cx = sxn * B.len / 2 * 0 + sxn * A.len / 2, cz = szn * B.len / 2, r0 = Math.max(2, A.z0 - B.len / 2), n = 6;
      const sm = (() => { const t = seatTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
      const P = (a, r, y) => [cx + sxn * Math.sin(a) * r, y, cz + szn * Math.cos(a) * r];
      const roofBoth = A.roof && B.roof, rmat = new T.MeshLambertMaterial({ color: 0x565c63, side: T.DoubleSide });
      for (let i = 0; i < n; i++) {
        const a0 = i / n * Math.PI / 2, a1 = (i + 1) / n * Math.PI / 2, f0 = i / n, f1 = (i + 1) / n, L = (f, p, q) => p + (q - p) * f;
        const d0 = L(f0, A.depth, B.depth), d1 = L(f1, A.depth, B.depth), h0 = L(f0, A.top, B.top), h1 = L(f1, A.top, B.top), arc = (r0 + (d0 + d1) / 4) * (Math.PI / 2 / n);
        const t = sm.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(Math.max(.25, arc / 16), Math.max(1, Math.round(d0 / 3.3)));
        quad([P(a0, r0, 1.4), P(a1, r0, 1.4), P(a1, r0 + d1, h1), P(a0, r0 + d0, h0)], lam({ map: t, side: T.DoubleSide }), 1, 1);
        quad([P(a0, r0, 0), P(a1, r0, 0), P(a1, r0, 1.4), P(a0, r0, 1.4)], conc, 1, 1);
        const bw = quad([P(a0, r0 + d0 + 1.4, 0), P(a1, r0 + d1 + 1.4, 0), P(a1, r0 + d1 + 1.4, h1 + 2.2), P(a0, r0 + d0 + 1.4, h0 + 2.2)], conc, 2, 3); bw.castShadow = true;
        quad([P(a0, r0 + d0, h0), P(a1, r0 + d1, h1), P(a1, r0 + d1 + 1.4, h1 + 2.2), P(a0, r0 + d0 + 1.4, h0 + 2.2)], conc, 1, 1);
        if (roofBoth) { const rq = quad([P(a0, r0 + d0 + 2, h0 + 7), P(a1, r0 + d1 + 2, h1 + 7), P(a1, r0 + d1 * .12, h1 + 10.2), P(a0, r0 + d0 * .12, h0 + 10.2)], rmat, 1, 1); rq.castShadow = true; }
      }
    });
    const dW = info.W ? info.W.zEnd : 46 + off, dE = info.E ? info.E.zEnd : 46 + off, dN = info.N ? info.N.zEnd : 62 + off, dS = info.S ? info.S.zEnd : 62 + off;
    flat(dN + dS + 44, dW + dE + 44, asph, (dS - dN) / 2, -.2, (dW - dE) / 2);
    // reflektori: cetiri jarbola, sest jarbola ili krovni niz; sjaj i snopovi nocu
    if (f.reflektori) {
      const lv = f.reflektori, led = lv >= 3, tip = c.reftip || 0, lampCol = led ? '#eef6ff' : '#fff3c9', lightCol = led ? 0xeaf3ff : 0xfff0c4;
      const lt = tex(128, 96, (g, w, h) => { g.fillStyle = '#23282e'; g.fillRect(0, 0, w, h); const rows = 3 + lv; for (let r = 0; r < rows; r++) for (let i = 0; i < 6; i++) { g.fillStyle = lampCol; g.beginPath(); g.arc(12 + i * 21, 12 + r * (h - 24) / (rows - 1), led ? 8 : 7, 0, 7); g.fill(); } });
      const dark = lam({ color: 0x23282e });
      function lamp(x, y, z, wd, ht, tx, tz, power) {
        const head = new T.Mesh(new T.BoxGeometry(wd, ht, .9), [dark, dark, dark, dark, new T.MeshBasicMaterial({ map: lt }), dark]); head.position.set(x, y, z); head.lookAt(tx, 0, tz); add(head, true);
        const gl = sprite(lightCol, wd * 4.5); gl.position.set(x, y, z); glows.push(gl);
        const sp = new T.SpotLight(lightCol, 0, 460, .55, .6, 1.2); sp.position.set(x, y, z); sp.target.position.set(tx, 0, tz); scene.add(sp); scene.add(sp.target); sp.userData.p = power; lamps.push(sp);
        const dist = Math.hypot(x - tx, y, z - tz), cg = new T.ConeGeometry(dist * .34, dist, 16, 1, true); cg.translate(0, -dist / 2, 0); cg.rotateX(-Math.PI / 2);
        const cn = new T.Mesh(cg, new T.MeshBasicMaterial({ color: lightCol, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); cn.position.set(x, y, z); cn.lookAt(tx, 0, tz); scene.add(cn); cones.push(cn);
      }
      const mast = (x, z, hgt, tx, tz, power, wd, ht) => { const p = new T.Mesh(new T.CylinderGeometry(.5, 1.1, hgt, 10), lam({ color: 0x8c9196 })); p.position.set(x, hgt / 2, z); add(p, true); for (let k = 1; k < 5; k++) { const r = new T.Mesh(new T.TorusGeometry(.75 - k * .05, .06, 5, 10), lam({ color: 0x6d747b })); r.rotation.x = Math.PI / 2; r.position.set(x, hgt * k / 5, z); scene.add(r); } box(wd + 1.2, .3, 2.2, lam({ color: 0x4a5057 }), x, hgt - .3, z); lamp(x, hgt + ht / 2 + .2, z, wd, ht, tx, tz, power); };
      const mx = Math.max(dN, dS) + 4, mz = Math.max(dW, dE) + 4, hgt = 34 + lv * 9;
      if (tip === 2 && Object.keys(info).some(k => info[k].roof)) {
        const rs = Object.keys(info).filter(k => info[k].roof);
        rs.forEach(k => { const w = info[k], v = { W: [0, 1], E: [0, -1], N: [-1, 0], S: [1, 0] }[k], d = (k === 'W' || k === 'E' ? w.z0 : w.zEnd - w.depth) + w.depth * .14, n = Math.max(3, Math.round(w.len / 26)); for (let i = 0; i < n; i++) { const a = -w.len / 2 + (i + .5) * w.len / n; lamp(v[0] * d + (v[0] ? 0 : a), w.top + 9.4, v[1] * d + (v[1] ? 0 : a), 5, 1.6 + lv * .3, (v[0] ? 0 : a) * .5, (v[1] ? 0 : a) * .5, 4 / (rs.length * n)); } });
      } else if (tip === 1) { [-1, 0, 1].forEach(a => [-1, 1].forEach(b => mast(a * mx * .78, b * mz, hgt - 4, a * 22, b * 6, 4 / 6, 7 + lv, 4 + lv))); }
      else [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => mast(a * mx, b * mz, hgt, a * 12, b * 8, 1, 9 + lv * 2, 5 + lv * 1.5));
    }
    // okolina po stadionu: zgrade, rijeka, brdo, kuce
    const sideVec = { W: [0, 1], E: [0, -1], N: [-1, 0], S: [1, 0] }, ext = { W: dW, E: dE, N: dN, S: dS };
    const winTex = tex(128, 256, (g, w, h) => { g.fillStyle = '#c9c4b8'; g.fillRect(0, 0, w, h); noise(g, w, h, 800, .06); for (let r = 0; r < 12; r++) for (let i = 0; i < 5; i++) { g.fillStyle = Math.random() < .25 ? '#e9d9a0' : '#4a5a6c'; g.fillRect(8 + i * 24, 8 + r * 20, 14, 11); g.fillStyle = '#9a958a'; g.fillRect(4 + i * 24, 20 + r * 20, 22, 2); } });
    (scen.blocks || '').split('').forEach(k => { const v = sideVec[k]; if (!v) return; for (let i = -2; i <= 2; i++) { const hh = 34 + ((i * 7 + 13) % 5) * 7, w = 22, d = 15, dist = ext[k] + 34 + (i % 2 ? 10 : 0), along = i * 34; const m = new T.Mesh(new T.BoxGeometry(v[0] ? d : w, hh, v[0] ? w : d), [0, 1, 2, 3, 4, 5].map(j => j === 2 ? lam({ color: 0x8d8f8b }) : lam({ map: winTex }))); m.position.set(v[0] * dist + (v[0] ? 0 : along), hh / 2, v[1] * dist + (v[1] ? 0 : along)); m.castShadow = true; scene.add(m); } });
    (scen.river || '').split('').forEach(k => { const v = sideVec[k]; if (!v) return; const dist = ext[k] + (k === 'W' ? (f.parking ? 122 : 84) : 55); const rv = new T.Mesh(new T.PlaneGeometry(v[0] ? 46 : 1600, v[0] ? 1600 : 46), new T.MeshLambertMaterial({ color: 0x4f7f86 })); rv.rotation.x = -Math.PI / 2; rv.position.set(v[0] * dist, -.12, v[1] * dist); scene.add(rv); const bk = new T.Mesh(new T.PlaneGeometry(v[0] ? 58 : 1600, v[0] ? 1600 : 58), lam({ color: 0x8a8f78 })); bk.rotation.x = -Math.PI / 2; bk.position.set(v[0] * dist, -.16, v[1] * dist); scene.add(bk); });
    (scen.hill || '').split('').forEach(k => { const v = sideVec[k]; if (!v) return; const hl = new T.Mesh(new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam({ color: 0x5f7d55 })); hl.scale.set(v[0] ? 150 : 420, 70, v[0] ? 420 : 150); hl.position.set(v[0] * (ext[k] + 190), -2, v[1] * (ext[k] + 190)); scene.add(hl); });
    const zones = [];
    const tcSide = ['S', 'N'].find(k => !((scen.blocks || '') + (scen.river || '') + (scen.hill || '')).includes(k)) || 'S', tcS = tcSide === 'S' ? 1 : -1, tcX = tcS * (ext[tcSide] + (((scen.blocks || '') + (scen.hill || '')).includes(tcSide) ? 190 : 110));
    if (f.trening) zones.push(p => Math.abs(p[0] - tcX) < 100 && Math.abs(p[1]) < 110);
    (scen.river || '').split('').forEach(k => { const v = sideVec[k]; if (v) zones.push(p => { const d = p[0] * v[0] + p[1] * v[1]; return d > ext[k] + 14; }); });
    (scen.hill || '').split('').forEach(k => { const v = sideVec[k]; if (v) zones.push(p => { const d = p[0] * v[0] + p[1] * v[1]; return d > ext[k] + 30; }); });
    (scen.blocks || '').split('').forEach(k => { const v = sideVec[k]; if (v) zones.push(p => { const d = p[0] * v[0] + p[1] * v[1], a = Math.abs(p[0] * v[1] + p[1] * v[0]); return d > ext[k] + 10 && d < ext[k] + 70 && a < 110; }); });
    zones.push(p => p[1] > dW && p[1] < dW + 90 && Math.abs(p[0]) < 130);
    const free = (x, z) => !zones.some(fn => fn([x, z]));
    { const hn = small ? 40 : 90, hb = new T.InstancedMesh(new T.BoxGeometry(9, 6, 8), lam({ color: 0xe6e0d2 }), hn), hr = new T.InstancedMesh(new T.ConeGeometry(7.4, 4, 4), lam({ color: 0xa8523a }), hn), hd = new T.Object3D(); const R1 = Math.max(dN, dS, dW, dE) + 90;
      for (let i = 0; i < hn; i++) { let a, r, x, z, t = 0; do { a = Math.random() * Math.PI * 2; r = R1 + Math.random() * 320; x = Math.cos(a) * r; z = Math.sin(a) * r; } while (!free(x, z) && ++t < 30); if (t >= 30) { x = 5000; z = 5000; } hd.position.set(x, 3, z); hd.rotation.y = Math.random() * Math.PI; hd.updateMatrix(); hb.setMatrixAt(i, hd.matrix); hd.position.y = 8; hd.rotation.y += Math.PI / 4; hd.updateMatrix(); hr.setMatrixAt(i, hd.matrix); }
      hb.castShadow = true; scene.add(hb); scene.add(hr); }
    // parking, kiosci, shop, drvece, ulica
    const outZ = dW + 10;
    if (f.parking) {
      const pw = 70 + f.parking * 40; flat(pw, 34, lam({ map: tex(256, 128, (g, w, h) => { g.fillStyle = '#3d4247'; g.fillRect(0, 0, w, h); noise(g, w, h, 1200, .08); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(i * 16, 6); g.lineTo(i * 16, 50); g.moveTo(i * 16, 78); g.lineTo(i * 16, 122); g.stroke(); } }, pw / 40, 1) }), 0, -.1, outZ + 26);
      const cc = [0xb8322a, 0xe8edf1, 0x1c4fa3, 0x30363d, 0x9aa39a, 0xf2b705, 0x1f7a3d].map(x => new T.Color(x)), cars = [];
      for (let r = 0; r < 2; r++) for (let x = -pw / 2 + 2.5; x < pw / 2 - 2; x += 2.5) if (Math.random() < .45 + fill * .4) cars.push([x, outZ + 16.5 + r * 19]);
      if (!small) { cars.slice(0, 80).forEach(([x, z], i) => { const cg = mkCar(cc[Math.floor(Math.random() * cc.length)], i % 9 === 4); cg.position.set(x, 0, z); cg.rotation.y = (i % 2 ? 1 : -1) * Math.PI / 2; scene.add(cg); }); cars.length = 0; }
      const body = new T.InstancedMesh(new T.BoxGeometry(1.8, .9, 4.2), new T.MeshLambertMaterial({ color: 0xffffff }), cars.length), cab = new T.InstancedMesh(new T.BoxGeometry(1.6, .7, 2.2), new T.MeshLambertMaterial({ color: 0x222a33 }), cars.length), dm = new T.Object3D();
      cars.forEach(([x, z], i) => { dm.position.set(x, .6, z); dm.updateMatrix(); body.setMatrixAt(i, dm.matrix); body.setColorAt(i, cc[Math.floor(Math.random() * cc.length)]); dm.position.set(x, 1.35, z - .2); dm.updateMatrix(); cab.setMatrixAt(i, dm.matrix); });
      body.castShadow = true; scene.add(body); scene.add(cab);
    }
    for (let i = 0; i < f.hrana; i++) { const x = -34 + i * 13, z = -(dE + 9); box(7, 3.2, 4.5, lam({ color: 0xf4f1e8 }), x, 1.6, z, null, true); box(8.4, .4, 6.4, lam({ map: tex(64, 16, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#fff' : (i % 2 ? '#c23a2b' : '#f2b705'); g.fillRect(k * 8, 0, 8, h); } }) }), x, 3.5, z, null, true); box(5, 1.2, .1, lam({ color: 0x30363d }), x, 1.9, z + 2.3); }
    if (f.shop) { const w = 12 + f.shop * 6, z = -(dE + 10); box(w, 5.5, 9, lam({ color: 0xe9ebe6 }), 34, 2.75, z, null, true); box(w, 1.4, 9.2, lam({ color: c1 }), 34, 5, z); box(w - 3, 2.6, .1, new T.MeshBasicMaterial({ color: 0x9fc6dd }), 34, 1.9, z + 4.56); }
    if (f.muzej) { const z = -(dE + 11); box(14 + f.muzej * 4, 6, 9, lam({ color: 0x2b3138 }), -64, 3, z, null, true); box(10, 3, .1, new T.MeshBasicMaterial({ color: 0xf2b705 }), -64, 3.2, z + 4.56); }
    let tcInfo = null;
    if (f.trening) {
      const n = Math.min(3, f.trening), X = tcX, wtex = tex(128, 256, (g, w, h) => { g.fillStyle = '#d9d4c7'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let i = 0; i < 4; i++) { g.fillStyle = Math.random() < .3 ? '#f1dfa3' : '#51627a'; g.fillRect(8 + i * 30, 10 + r * 30, 20, 18); } g.fillStyle = '#b9b3a4'; for (let r = 1; r < 8; r++) g.fillRect(0, r * 30 + 2, w, 2); });
      flat(170, 190, lam({ map: rep(paveTex, 22, 24) }), X, -.18, 0);
      for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * 54 - 10; flat(64, 42, lam({ map: pitchTex }), X + tcS * 30, -.12, z); [-1, 1].forEach(e => { box(.2, 2, 6, lam({ color: 0xffffff }), X + tcS * 30 + e * 31.5, 1, z); }); [[0, 21.6, 66, .1], [0, -21.6, 66, .1], [33.2, 0, .1, 43], [-33.2, 0, .1, 43]].forEach(([dx, dz, w, d]) => box(w, 1.6, d, new T.MeshLambertMaterial({ color: 0x2b3138, transparent: true, opacity: .45 }), X + tcS * 30 + dx, .8, z + dz)); }
      // klupska zgrada
      const bx = X - tcS * 45; box(16, 7.5, 34, [0, 1, 2, 3, 4, 5].map(k => k === 2 ? lam({ color: 0x8d8f8b }) : lam({ map: rep(facTex, k < 2 ? 2 : 1, 1) })), bx, 3.75, -40, null, true); box(16.4, 1.2, 34.4, lam({ color: c1 }), bx, 7.4, -40);
      const sgT = tex(1024, 128, (g, w, h) => { g.fillStyle = '#0b1220'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6c21c'; g.font = '900 78px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(('TRENING CENTAR ' + c.short + (sponName('training') ? ' · ' + sponName('training') : '')).toUpperCase(), w / 2, h / 2 + 4, w * .94); });
      const sgn = new T.Mesh(new T.PlaneGeometry(26, 3.2), new T.MeshBasicMaterial({ map: sgT, side: T.DoubleSide })); sgn.position.set(bx + tcS * 8.3, 5.2, -40); sgn.rotation.y = tcS * Math.PI / 2; scene.add(sgn);
      if (f.teretana) { const gx = bx, gz = 8, L = 22 + f.teretana * 6; box(15, 6, L, lam({ color: 0xe6e8ea }), gx - tcS * .6, 3, gz, null, true); const gl = new T.Mesh(new T.BoxGeometry(.2, 4.6, L - 2), new T.MeshLambertMaterial({ color: 0x9fd0ea, transparent: true, opacity: .38 })); gl.position.set(gx + tcS * 7.1, 2.9, gz); scene.add(gl); box(15.4, .5, L + .6, lam({ color: 0x2b3138 }), gx - tcS * .6, 6.2, gz); for (let k = 0; k < Math.round(L / 3.4); k++) { const z = gz - L / 2 + 2.5 + k * 3.2; box(1.1, 1.2, 2, lam({ color: 0x20262d }), gx + tcS * 8.6, .6, z); box(.2, 1.7, .2, lam({ color: 0xc23a2b }), gx + tcS * 8.6, 1.5, z - .8); box(.9, .7, .9, lam({ color: 0x3d4248 }), gx + tcS * 11, .35, z); box(1.6, .12, .12, lam({ color: 0xc9ced3 }), gx + tcS * 11, 1.1, z); }
        const gt = tex(512, 96, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = APP.lum(c1) > .6 ? '#111' : '#fff'; g.font = '900 66px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TERETANA', w / 2, h / 2 + 4); }), gs = new T.Mesh(new T.PlaneGeometry(10, 1.9), new T.MeshBasicMaterial({ map: gt, side: T.DoubleSide })); gs.position.set(gx + tcS * 7.3, 5.5, gz); gs.rotation.y = tcS * Math.PI / 2; scene.add(gs); }
      if (f.hotel) { const hx = bx - tcS * 4, hz = 60; box(22, 19, 30, [0, 1, 2, 3, 4, 5].map(k => k === 2 ? lam({ color: 0x777a76 }) : lam({ map: rep(wtex, k < 2 ? 4 : 3, 1) })), hx, 9.5, hz, null, true); box(23, .8, 31, lam({ color: 0x2b3138 }), hx, 19.3, hz); box(8, .4, 10, lam({ color: c1 }), hx + tcS * 14, 3.6, hz); [-4, 4].forEach(dz => box(.35, 3.6, .35, lam({ color: 0xc9ced3 }), hx + tcS * 17.5, 1.8, hz + dz));
        const ht = tex(512, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f6c21c'; g.font = '900 110px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HOTEL', w / 2, h / 2 + 6); }), hs = new T.Mesh(new T.PlaneGeometry(14, 3.5), new T.MeshBasicMaterial({ map: ht, transparent: true, side: T.DoubleSide })); hs.position.set(hx + tcS * 11.2, 21.6, hz); hs.rotation.y = tcS * Math.PI / 2; scene.add(hs); box(.3, 2.2, 13, lam({ color: 0x3d4248 }), hx + tcS * 11, 20.6, hz); for (let q = 0; q < 5; q++) { const cg = mkCar([0x30363d, 0xe8edf1, 0x1c4fa3, 0xb8322a, 0x9aa39a][q]); cg.position.set(hx + tcS * 24, 0, hz - 10 + q * 5); scene.add(cg); } }
      { // igraci na treningu
        const np = small ? 10 : 20, bd = new T.InstancedMesh(new T.BoxGeometry(.55, 1.05, .34), new T.MeshLambertMaterial({ color: 0xffffff }), np), lg = new T.InstancedMesh(new T.BoxGeometry(.46, .8, .3), lam({ color: 0x1b1f24 }), np), hd = new T.InstancedMesh(new T.SphereGeometry(.21, 6, 5), new T.MeshLambertMaterial({ color: 0xffffff }), np), d5 = new T.Object3D(), z0 = (0 - (n - 1) / 2) * 54 - 10, bibs = [new T.Color(c1), new T.Color(c1), new T.Color('#f2e205'), new T.Color('#f27405')];
        for (let q = 0; q < np; q++) { const px = X + tcS * 30 + (Math.random() - .5) * 44, pz = z0 + (Math.random() - .5) * 30; d5.rotation.y = Math.random() * 6.28; d5.position.set(px, .4, pz); d5.updateMatrix(); lg.setMatrixAt(q, d5.matrix); d5.position.y = 1.3; d5.updateMatrix(); bd.setMatrixAt(q, d5.matrix); d5.position.y = 2.03; d5.updateMatrix(); hd.setMatrixAt(q, d5.matrix); bd.setColorAt(q, bibs[q % 4]); hd.setColorAt(q, skin[q % skin.length]); }
        scene.add(lg); scene.add(bd); scene.add(hd);
        for (let q = 0; q < 10; q++) { const cn = new T.Mesh(new T.ConeGeometry(.3, .7, 8), lam({ color: 0xf27405 })); cn.position.set(X + tcS * 30 - 14 + q * 3, .35, z0 + (q % 2 ? 5 : -5)); scene.add(cn); }
      }
      flat(Math.abs(tcX) - ext[tcSide] - 60, 7, lam({ map: rep(paveTex, 10, 1) }), tcS * (ext[tcSide] + (Math.abs(tcX) - ext[tcSide]) / 2 - 20), -.17, -40);
      tcInfo = { x: X };
    }
    // svlacionica: zasebna prostorija ispod terena, vidi se samo kroz pogled "Svlacionica"
    const LR = { x: 0, y: -400, z: 0 };
    { const lvl = f.svlacionice || 0, W0 = 24, D0 = 14, H0 = 4.6, y0 = LR.y, wall = lam({ color: lvl ? 0xe9ebe6 : 0xb9bcb6, side: T.DoubleSide }), band = lam({ color: c1, side: T.DoubleSide });
      const fl = new T.Mesh(new T.PlaneGeometry(W0, D0), lam({ map: tex(128, 128, (g, w, h) => { g.fillStyle = lvl >= 2 ? '#2c3f5c' : '#5d6168'; g.fillRect(0, 0, w, h); noise(g, w, h, 900, .08); g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeRect(0, 0, w, h); }, 8, 5), side: T.DoubleSide })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, y0, 0); scene.add(fl);
      const ce = new T.Mesh(new T.PlaneGeometry(W0, D0), lam({ color: 0xf2f3f1, side: T.DoubleSide })); ce.rotation.x = Math.PI / 2; ce.position.set(0, y0 + H0, 0); scene.add(ce);
      [[0, -D0 / 2, W0, 0], [0, D0 / 2, W0, 0], [-W0 / 2, 0, D0, 1], [W0 / 2, 0, D0, 1]].forEach(([x, z, w, r]) => { const m = new T.Mesh(new T.PlaneGeometry(w, H0), wall); m.position.set(x, y0 + H0 / 2, z); if (r) m.rotation.y = Math.PI / 2; scene.add(m); const b = new T.Mesh(new T.PlaneGeometry(w, .5), band); b.position.set(x * .998, y0 + H0 - .7, z * .998); if (r) b.rotation.y = Math.PI / 2; scene.add(b); });
      for (let i = -2; i <= 2; i++) { box(3, .08, .9, new T.MeshBasicMaterial({ color: lvl >= 2 ? 0xffffff : 0xf3ecd2 }), i * 4.4, y0 + H0 - .06, 0); }
      const pl = new T.PointLight(0xfff6e6, 1.1, 60); pl.position.set(0, y0 + H0 - .6, 0); scene.add(pl); const pl2 = new T.PointLight(0xffffff, .5, 40); pl2.position.set(-8, y0 + 2.5, 3); scene.add(pl2);
      const wood = lam({ color: lvl ? 0x8a6a45 : 0x6d6f6b }), lu = (S && c.lineup ? c.lineup.map(id => S.players[id]).filter(Boolean) : []).slice(0, 11), tc = APP.lum(c1) > .6 ? '#111' : '#fff';
      const shirt = p => tex(128, 150, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = c1; g.beginPath(); g.moveTo(34, 6); g.lineTo(52, 12); g.lineTo(76, 12); g.lineTo(94, 6); g.lineTo(124, 30); g.lineTo(108, 52); g.lineTo(98, 44); g.lineTo(98, 146); g.lineTo(30, 146); g.lineTo(30, 44); g.lineTo(20, 52); g.lineTo(4, 30); g.closePath(); g.fill(); if (c.pat === 'stripes') { g.save(); g.clip(); g.fillStyle = c2; [40, 60, 80].forEach(x => g.fillRect(x, 0, 9, h)); g.restore(); } g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.stroke(); g.fillStyle = tc; g.textAlign = 'center'; g.font = '800 16px Barlow Condensed, Arial Narrow, sans-serif'; g.lineWidth = 3; g.strokeStyle = tc === '#fff' ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.7)'; const nm = p ? p.name.split(' ').slice(-1)[0].toUpperCase() : ''; g.strokeText(nm, 64, 46, 60); g.fillText(nm, 64, 46, 60); g.font = '900 62px Barlow Condensed, Arial Narrow, sans-serif'; g.strokeText(p ? p.num : '', 64, 108); g.fillText(p ? p.num : '', 64, 108); });
      for (let i = 0; i < 11; i++) { const row = i < 6 ? 0 : 1, k = row ? i - 6 : i, cnt2 = row ? 5 : 6, x = -W0 / 2 + 2.4 + k * ((W0 - 4.8) / (cnt2 - 1)), z = (row ? 1 : -1) * (D0 / 2 - .5), sgz = row ? -1 : 1;
        if (lvl) { box(2.6, 3.2, .12, wood, x, y0 + 1.9, z, null); box(.12, 3.2, .9, wood, x - 1.3, y0 + 1.9, z + sgz * .45); box(.12, 3.2, .9, wood, x + 1.3, y0 + 1.9, z + sgz * .45); box(2.6, .1, .9, wood, x, y0 + 3.5, z + sgz * .45); }
        const sh = new T.Mesh(new T.PlaneGeometry(1.5, 1.76), new T.MeshBasicMaterial({ map: shirt(lu[i]), transparent: true, side: T.DoubleSide })); sh.position.set(x, y0 + 2.35, z + sgz * .2); if (row) sh.rotation.y = Math.PI; scene.add(sh);
        box(2.6, .14, .9, wood, x, y0 + .62, z + sgz * .75); box(.5, .22, .3, lam({ color: 0x111214 }), x - .4, y0 + .12, z + sgz * .9); box(.5, .22, .3, lam({ color: 0x111214 }), x + .3, y0 + .12, z + sgz * 1); if (lvl >= 2) box(.9, .5, .4, lam({ color: c2 }), x + .6, y0 + .95, z + sgz * .7); }
      const tb = new T.Mesh(new T.PlaneGeometry(5, 3.2), new T.MeshBasicMaterial({ map: tex(512, 328, (g, w, h) => { g.fillStyle = lvl >= 2 ? '#0b1220' : '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f7d43'; g.fillRect(30, 30, w - 60, h - 60); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(40, 40, w - 80, h - 80); g.beginPath(); g.moveTo(w / 2, 40); g.lineTo(w / 2, h - 40); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 36, 0, 7); g.stroke(); const sl = G.FORM[(c.tactics && c.tactics.form) || '4-4-2']; sl.forEach(s2 => { g.fillStyle = c1; g.strokeStyle = '#fff'; g.beginPath(); g.arc(50 + s2[2] / 100 * (w - 100) * .92, 50 + s2[1] / 100 * (h - 100), 11, 0, 7); g.fill(); g.stroke(); }); }), side: T.DoubleSide })); tb.position.set(W0 / 2 - .06, y0 + 2.5, 0); tb.rotation.y = -Math.PI / 2; scene.add(tb);
      const cr = new T.Mesh(new T.CircleGeometry(2.6, 32), new T.MeshBasicMaterial({ map: tex(256, 256, (g, w, h) => { g.fillStyle = c1; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = c2; g.lineWidth = 12; g.stroke(); g.fillStyle = tc; g.font = '900 110px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.short, 128, 124); if (c.founded) { g.font = '800 34px Barlow Condensed, Arial Narrow, sans-serif'; g.fillText(c.founded, 128, 196); } }) })); cr.rotation.x = -Math.PI / 2; cr.position.set(0, y0 + .02, 0); if (lvl) scene.add(cr);
      if (lvl >= 2) { box(2, .7, 5, lam({ color: 0xf3f4f5 }), -W0 / 2 + 2.2, y0 + .75, 0); box(1.9, .12, 4.9, lam({ color: c1 }), -W0 / 2 + 2.2, y0 + 1.16, 0); box(.1, 1.7, 3, new T.MeshBasicMaterial({ color: 0x10151b }), -W0 / 2 + .08, y0 + 2.6, 0); }
      else if (!lvl) box(3, .9, 1, lam({ color: 0x6d6f6b }), -W0 / 2 + 2, y0 + .45, 0);
    }
    const roadZ = outZ + (f.parking ? 54 : 24), people = [], P3 = (x, z) => people.push([x, z]);
    flat(2400, 14, lam({ map: tex(256, 128, (g, w, h) => { g.fillStyle = '#3f4347'; g.fillRect(0, 0, w, h); noise(g, w, h, 1500, .08); g.fillStyle = '#e9e9e2'; g.fillRect(0, 4, w, 3); g.fillRect(0, h - 7, w, 3); g.fillStyle = '#f1d54a'; for (let i = 0; i < 4; i++) g.fillRect(i * 64 + 8, h / 2 - 2, 36, 4); }, 70, 1) }), 0, -.2, roadZ);
    [-9.5, 9.5].forEach(d => flat(2400, 5, lam({ map: rep(paveTex, 300, 1) }), 0, -.16, roadZ + d));
    flat(dN + dS + 40, 18, lam({ map: rep(paveTex, (dN + dS + 40) / 8, 2.4) }), (dS - dN) / 2, -.17, dW + 11);
    { // ulicne lampe i drvored uz cestu
      const n = small ? 14 : 30, pole = new T.InstancedMesh(new T.CylinderGeometry(.16, .22, 9, 6), lam({ color: 0x3d4248 }), n * 2), head = new T.InstancedMesh(new T.BoxGeometry(2.4, .3, .7), new T.MeshBasicMaterial({ color: 0xfff1c2 }), n * 2), d3 = new T.Object3D(); let k = 0;
      for (let i = 0; i < n; i++) for (const sd of [-1, 1]) { const x = -n * 17 + i * 34 + (sd > 0 ? 17 : 0), z = roadZ + sd * 8; d3.rotation.set(0, 0, 0); d3.position.set(x, 4.5, z); d3.updateMatrix(); pole.setMatrixAt(k, d3.matrix); d3.position.set(x, 9, z - sd * 1); d3.rotation.y = Math.PI / 2; d3.updateMatrix(); head.setMatrixAt(k++, d3.matrix); }
      scene.add(pole); scene.add(head);
      const tn = small ? 16 : 40, tr2 = new T.InstancedMesh(new T.CylinderGeometry(.35, .45, 4, 6), lam({ color: 0x5a4632 }), tn), cr2 = new T.InstancedMesh(new T.SphereGeometry(3.4, 8, 6), lam({ color: 0x3b7d3f }), tn);
      for (let i = 0; i < tn; i++) { const x = -tn * 11 + i * 22, z = roadZ + 14 + (i % 2) * 3, sc = .8 + (i * 7 % 5) * .1; d3.rotation.set(0, 0, 0); d3.scale.set(sc, sc, sc); d3.position.set(x, 2 * sc, z); d3.updateMatrix(); tr2.setMatrixAt(i, d3.matrix); d3.position.set(x, 6.4 * sc, z); d3.updateMatrix(); cr2.setMatrixAt(i, d3.matrix); cr2.setColorAt(i, new T.Color().setHSL(.31 + (i % 4) * .012, .42, .27 + (i % 3) * .03)); }
      cr2.castShadow = true; scene.add(tr2); scene.add(cr2);
    }
    { // automobili u pokretu
      const cc = [0xb8322a, 0xe8edf1, 0x1c4fa3, 0x30363d, 0xf2b705, 0x1f7a3d, 0x9aa39a], nC = small ? 5 : 12;
      for (let i = 0; i < nC; i++) { const dir = i % 2 ? 1 : -1, car = mkCar(cc[i % cc.length], i % 5 === 3); car.rotation.y = dir > 0 ? 0 : Math.PI; car.position.z = roadZ + dir * 3.2; scene.add(car); const hl = sprite(0xfff1c2, 5, car); hl.position.set(2.6, .9, 0); const sp = 14 + (i * 37 % 9), st0 = i * 97; anim.push(t => { car.position.x = (((st0 + t * sp) % 900) - 450) * dir; hl.material.opacity = o.night ? .8 : 0; }); }
    }
    { // zastave ispred glavnog ulaza
      const ftx = [tex(64, 40, (g, w, h) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 16, 0, 16, h); } }), tex(64, 40, (g, w, h) => { g.fillStyle = '#0e3a8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2b705'; g.beginPath(); g.moveTo(18, 0); g.lineTo(52, 0); g.lineTo(52, h); g.fill(); }), tex(64, 40, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; g.font = '900 26px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.short, w / 2, h / 2 + 2); })];
      for (let i = 0; i < 7; i++) { const x = -36 + i * 12, z = dW + 19.2; const pl = new T.Mesh(new T.CylinderGeometry(.12, .16, 12, 6), lam({ color: 0xdadada })); pl.position.set(x, 6, z); scene.add(pl); const fg = new T.PlaneGeometry(4, 2.5, 6, 1); fg.translate(2, 0, 0); const fm = new T.Mesh(fg, new T.MeshBasicMaterial({ map: ftx[i % 3], side: T.DoubleSide })); fm.position.set(x, 10.6, z); scene.add(fm); anim.push(t => { fm.rotation.y = Math.sin(t * 2.2 + i) * .55 + .3; }); }
    }
    // kapije i blagajne, ograda
    { const gz = dW + 6.5, gates = f.kapije ? (f.kapije > 1 ? [-42, -14, 14, 42] : [-24, 24]) : [];
      gates.forEach(x => { box(9, .5, 5, lam({ color: c1 }), x, 4.2, gz, null, true); [-4, 4].forEach(dx => box(.4, 4, .4, lam({ color: 0x3d4248 }), x + dx, 2, gz + 2)); for (let k = -3; k <= 3; k += 1.5) box(.25, 1.1, 1.6, lam({ color: 0xc7ccd1 }), x + k, .55, gz + 1); box(3, 2.6, 2.4, lam({ color: 0xf1efe8 }), x, 1.3, gz - 1.2); box(2, .9, .1, new T.MeshBasicMaterial({ color: 0x9fc6dd }), x, 1.7, gz + .05); for (let q = 0; q < 7; q++) P3(x + (Math.random() - .5) * 5, gz + 3 + q * 1.1); });
      const fm = new T.MeshLambertMaterial({ color: 0x2b3138, transparent: true, opacity: .55 }), fx = Math.max(dN, dS) + 16, fz = Math.max(dW, dE) + 16;
      [[0, fz, fx * 2, .15], [0, -fz, fx * 2, .15], [fx, 0, .15, fz * 2], [-fx, 0, .15, fz * 2]].forEach(([x, z, w, d]) => box(w, 2.2, d, fm, x, 1.1, z));
      for (let x = -fx; x <= fx; x += 8) { box(.2, 2.5, .2, lam({ color: 0x20262d }), x, 1.25, fz); box(.2, 2.5, .2, lam({ color: 0x20262d }), x, 1.25, -fz); } }
    if (f.statua) { const bz = lam({ color: 0x8a6a3a }), x = 52, z = dW + 13; box(3.4, 2.2, 3.4, lam({ color: 0xd9d6cc }), x, 1.1, z, null, true); const bd = new T.Mesh(new T.CylinderGeometry(.55, .7, 3.2, 8), bz); bd.position.set(x, 3.8, z); bd.castShadow = true; scene.add(bd); const hd = new T.Mesh(new T.SphereGeometry(.5, 10, 8), bz); hd.position.set(x, 5.8, z); scene.add(hd); const arm = new T.Mesh(new T.CylinderGeometry(.16, .16, 2, 6), bz); arm.position.set(x + .9, 5.4, z); arm.rotation.z = -.9; scene.add(arm); const ball = new T.Mesh(new T.SphereGeometry(.42, 10, 8), bz); ball.position.set(x - .9, 2.6, z + .9); scene.add(ball); for (let q = 0; q < 6; q++) P3(x + (Math.random() - .5) * 8, z + 3 + Math.random() * 3); }
    if (f.bus) { const bus = mkBus(); bus.position.set(-52, 0, dW + 13.5); scene.add(bus); }
    if (f.press) { const x = Math.max(dN, dS) * -.55, z = -(dE + 8); box(8, 3, 2.6, lam({ color: 0xf3f4f5 }), x, 1.9, z, null, true); box(2.2, 2.2, 2.5, lam({ color: 0xe1e4e8 }), x - 5, 1.5, z); const dish = new T.Mesh(new T.SphereGeometry(1.4, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), new T.MeshLambertMaterial({ color: 0xdfe3e7, side: T.DoubleSide })); dish.position.set(x + 2, 4.6, z); dish.rotation.x = -2.2; scene.add(dish); }
    if (f.fanzona) { const x = 0, z = -(dE + 30); flat(60, 26, lam({ map: rep(paveTex, 8, 3.5) }), x, -.15, z); const tent = new T.Mesh(new T.ConeGeometry(9, 4.5, 4), lam({ color: 0xf5f3ec })); tent.position.set(x - 16, 6.8, z); tent.rotation.y = Math.PI / 4; tent.castShadow = true; scene.add(tent); [[-6, -6], [6, -6], [-6, 6], [6, 6]].forEach(([a, b]) => box(.3, 4.6, .3, lam({ color: 0x8c9196 }), x - 16 + a, 2.3, z + b)); box(12, 1.2, 7, lam({ color: 0x20262d }), x + 14, .6, z - 4, null, true); box(12, 6, .4, lam({ color: 0x111418 }), x + 14, 4.2, z - 7.4); box(10.6, 4.6, .1, new T.MeshBasicMaterial({ color: c1 }), x + 14, 4.3, z - 7.15); [-5.8, 5.8].forEach(dx => box(.35, 7.5, .35, lam({ color: 0x8c9196 }), x + 14 + dx, 3.75, z - 1)); box(12, .35, .35, lam({ color: 0x8c9196 }), x + 14, 7.5, z - 1); for (let q = 0; q < 4; q++) { box(4, 2.6, 3, lam({ color: 0xf4f1e8 }), x - 4 + q * 5.5, 1.3, z + 9, null, true); box(4.6, .3, 3.8, lam({ color: q % 2 ? c1 : 0xf2b705 }), x - 4 + q * 5.5, 2.8, z + 9); } for (let q = 0; q < (small ? 25 : 70); q++) P3(x - 24 + Math.random() * 48, z - 4 + Math.random() * 12); }
    if (f.navodnjavanje) [[-40, -30], [0, -30], [40, -30], [-40, 30], [0, 30], [40, 30]].forEach(([x, z], i) => { const g2 = new T.PlaneGeometry(13, 2.6); g2.translate(6.5, 1.3, 0); const w = new T.Mesh(g2, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false })); w.position.set(x, .1, z); scene.add(w); anim.push(t => { w.rotation.y = t * 1.6 + i * 1.3; w.visible = !o.night; }); });
    { // ljudi oko stadiona
      const nP = Math.round((small ? 50 : 170) * (.4 + fill)); for (let q = 0; q < nP; q++) { const r = Math.random(); if (r < .6) P3(-70 + Math.random() * 140, dW + 3.5 + Math.random() * 15); else if (r < .8) P3(-200 + Math.random() * 400, roadZ + (Math.random() < .5 ? -9.5 : 9.5) + (Math.random() - .5) * 3); else P3((Math.random() < .5 ? -1 : 1) * (Math.max(dN, dS) + 4 + Math.random() * 9), -dE + Math.random() * (dW + dE)); }
      const body = new T.InstancedMesh(new T.BoxGeometry(.5, 1.05, .32), new T.MeshLambertMaterial({ color: 0xffffff }), people.length), legs = new T.InstancedMesh(new T.BoxGeometry(.42, .8, .28), lam({ color: 0x2b3138 }), people.length), head = new T.InstancedMesh(new T.SphereGeometry(.2, 6, 5), new T.MeshLambertMaterial({ color: 0xffffff }), people.length), d4 = new T.Object3D();
      people.forEach((p, i) => { d4.rotation.y = Math.random() * 6.28; d4.position.set(p[0], .4, p[1]); d4.updateMatrix(); legs.setMatrixAt(i, d4.matrix); d4.position.y = 1.3; d4.updateMatrix(); body.setMatrixAt(i, d4.matrix); d4.position.y = 2.02; d4.updateMatrix(); head.setMatrixAt(i, d4.matrix); body.setColorAt(i, crowdCols[Math.random() < .45 ? 0 : Math.floor(Math.random() * crowdCols.length)]); head.setColorAt(i, skin[Math.floor(Math.random() * skin.length)]); });
      body.castShadow = true; scene.add(legs); scene.add(body); scene.add(head);
    }
    { // oblaci
      const ct = tex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = 40 + Math.random() * 176, y = 40 + Math.random() * 48, r = 26 + Math.random() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } });
      for (let i = 0; i < 7; i++) { const cl = new T.Mesh(new T.PlaneGeometry(260, 120), new T.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, opacity: .85, side: T.DoubleSide })); cl.rotation.x = Math.PI / 2; cl.position.set(-600 + i * 200, 230 + (i % 3) * 40, -500 + (i * 173 % 900)); scene.add(cl); const x0 = cl.position.x; anim.push(t => { cl.position.x = ((x0 + t * 6 + 900) % 1800) - 900; cl.material.opacity = o.night ? .12 : .85; }); }
    }
    if (f.show) [[1, 1, c1], [-1, 1, c2], [1, -1, c2], [-1, -1, c1]].forEach(([a, b, col], i) => { const sp = new T.SpotLight(new T.Color(col), 0, 400, .35, .6, 1); sp.position.set(a * (Math.max(dN, dS) + 2), 40, b * (Math.max(dW, dE) + 2)); scene.add(sp); scene.add(sp.target); showL.push(sp); const bm = new T.Mesh(new T.ConeGeometry(7, 60, 12, 1, true), new T.MeshBasicMaterial({ color: new T.Color(col), transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); bm.geometry.translate(0, -30, 0); bm.position.copy(sp.position); scene.add(bm); anim.push(t => { const tx = Math.sin(t * .9 + i * 1.6) * 40, tz = Math.cos(t * .7 + i * 2.1) * 26; sp.target.position.set(tx, 0, tz); bm.lookAt(tx, 80, tz); bm.rotateX(Math.PI); bm.material.opacity = o.night ? .13 : 0; }); });
    const treeN = small ? 50 : 110, trunk = new T.InstancedMesh(new T.CylinderGeometry(.4, .5, 4, 6), lam({ color: 0x5a4632 }), treeN), crown = new T.InstancedMesh(new T.ConeGeometry(3.2, 9, 8), lam({ color: 0x2f6b3a }), treeN), dm = new T.Object3D();
    for (let i = 0; i < treeN; i++) { const a = Math.random() * Math.PI * 2, r = Math.max(dN, dS, dW, dE) + 60 + Math.random() * 260; let x = Math.cos(a) * r, z = Math.sin(a) * r, tt = 0; while (!free(x, z) && ++tt < 30) { const a2 = Math.random() * Math.PI * 2; x = Math.cos(a2) * r; z = Math.sin(a2) * r; } if (tt >= 30) { x = 5000; z = 5000; } const s = .7 + Math.random() * .8; dm.scale.set(s, s, s); dm.position.set(x, 2 * s, z); dm.updateMatrix(); trunk.setMatrixAt(i, dm.matrix); dm.position.set(x, 8 * s, z); dm.updateMatrix(); crown.setMatrixAt(i, dm.matrix); crown.setColorAt(i, new T.Color().setHSL(.33 + Math.random() * .05, .4, .22 + Math.random() * .1)); }
    crown.castShadow = true; scene.add(trunk); scene.add(crown);
    { // redari uz teren i TV kamere
      const pts = []; for (let x = -48; x <= 48; x += 12) { pts.push([x, az + 1.6, 0]); pts.push([x, -az - 1.6, Math.PI]); } for (let z = -24; z <= 24; z += 12) { pts.push([ax + 1.6, z, Math.PI / 2]); pts.push([-ax - 1.6, z, -Math.PI / 2]); }
      const bd = new T.InstancedMesh(new T.BoxGeometry(.5, 1.05, .32), lam({ color: 0xf2e205 }), pts.length), lg = new T.InstancedMesh(new T.BoxGeometry(.42, .8, .28), lam({ color: 0x1b1f24 }), pts.length), hd = new T.InstancedMesh(new T.SphereGeometry(.2, 6, 5), lam({ color: 0xd6a77e }), pts.length), d6 = new T.Object3D();
      pts.forEach((p, i) => { d6.rotation.y = p[2]; d6.position.set(p[0], .4, p[1]); d6.updateMatrix(); lg.setMatrixAt(i, d6.matrix); d6.position.y = 1.3; d6.updateMatrix(); bd.setMatrixAt(i, d6.matrix); d6.position.y = 2.02; d6.updateMatrix(); hd.setMatrixAt(i, d6.matrix); });
      scene.add(bd); scene.add(lg); scene.add(hd);
      [[-18, az + 2.6], [18, az + 2.6], [0, az + 2.6], [ax + 2.4, 0]].forEach(([x, z]) => { [-.35, .35].forEach(d => box(.08, 1.5, .08, lam({ color: 0x23272c }), x + d, .75, z)); box(.9, .5, .5, lam({ color: 0x23272c }), x, 1.7, z); box(.3, .3, .5, lam({ color: 0x5b6168 }), x, 1.7, z - .45); });
    }
    // kamera i pogledi
    const R0 = Math.max(dN, dS, dW, dE);
    const o = { cx: 0, cz: 0, mode: 'orbit', ang: .65, el: .42, rad: R0 * 2.6 + 60, yaw: 0, pitch: -.12, pos: [0, 0, 0], drag: false, px: 0, py: 0, auto: !window.matchMedia('(prefers-reduced-motion: reduce)').matches, night: false };
    const views = {
      zrak() { o.mode = 'orbit'; o.cx = 0; o.cz = 0; o.el = .42; o.rad = R0 * 2.6 + 60; o.auto = true; },
      trening() { if (!tcInfo) return false; o.mode = 'orbit'; o.cx = tcInfo.x; o.cz = 5; o.el = .5; o.rad = 165; o.auto = true; },
      svlacionica() { o.mode = 'look'; o.pos = [LR.x - 6, LR.y + 1.75, LR.z + 2.5]; o.yaw = Math.PI / 2 + .5; o.pitch = -.05; },
      ulaz() { o.mode = 'look'; o.pos = [10, 3.2, dW + 36]; o.yaw = Math.PI + .12; o.pitch = .1; },
      navijaci() { const k = ['W', 'E', 'N', 'S'].find(q => c.sx && c.sx[q] && c.sx[q].tifo && info[q]) || 'W', w = info[k]; if (!w) return false; const v = { W: [0, 1], E: [0, -1], N: [-1, 0], S: [1, 0] }[k], d = Math.max(4, w.zEnd - w.depth - 16); o.mode = 'look'; o.pos = [v[0] * d, 2.6, v[1] * d]; o.yaw = Math.atan2(v[0], v[1]); o.pitch = .2; },
      tribina() { o.mode = 'look'; const w = info.W || info.E || { z0: 40, depth: 10, top: 8 }, sg = info.W ? 1 : -1; o.pos = [6, 1.4 + (w.top - 1.4) * .8 + 2.2, sg * (w.z0 + w.depth * .8)]; o.yaw = info.W ? Math.PI : 0; o.pitch = -.34; },
      teren() { o.mode = 'look'; o.pos = [-30, 1.75, 6]; o.yaw = Math.PI / 2; o.pitch = .1; },
      gol() { o.mode = 'look'; o.pos = [-58, 2.4, 0]; o.yaw = Math.PI / 2; o.pitch = .04; },
      vani() { o.mode = 'look'; o.pos = [-30, 5, outZ + (f.parking ? 60 : 40)]; o.yaw = Math.PI - .25; o.pitch = .12; }
    };
    function setNight(n) { o.night = n && lamps.length > 0; scene.background = o.night ? skyNight : skyDay; renderer.toneMappingExposure = o.night ? 1.25 : 1.05; hemi.intensity = o.night ? .16 : .62; hemi.color.copy(lin(o.night ? 0x8fa6d6 : 0xd6e6ff)); sun.intensity = o.night ? .07 : 1.5; sun.color.copy(lin(o.night ? 0x9db4e8 : 0xfff1d6)); lamps.forEach(l => l.intensity = o.night ? 2.3 * (l.userData.p || .4) : 0); glows.forEach(g => g.material.opacity = o.night ? .95 : 0); cones.forEach(g => g.material.opacity = o.night ? .05 : 0); showL.forEach(l => l.intensity = o.night ? 4 : 0); scene.fog = new T.Fog(lin(o.night ? 0x0d1524 : 0xcfe0ec), 420, 2900); }
    { // linearni tok boja: boje materijala i svjetala iz sRGB u linearno, teksture oznacene kao sRGB
      const seen = new Set(); scene.traverse(ob => { if (ob.isLight) { ob.color.convertSRGBToLinear(); if (ob.groundColor) ob.groundColor.convertSRGBToLinear(); return; }
        if (ob.instanceColor) { const a = ob.instanceColor.array; for (let i = 0; i < a.length; i++) a[i] = Math.pow(a[i], 2.2); ob.instanceColor.needsUpdate = true; }
        const ms = ob.material ? (Array.isArray(ob.material) ? ob.material : [ob.material]) : []; ms.forEach(m => { if (seen.has(m)) return; seen.add(m); if (m.color) m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear(); if (m.map && m.map.encoding !== T.sRGBEncoding) { m.map.encoding = T.sRGBEncoding; m.map.needsUpdate = true; } }); });
    }
    setNight(false);
    function size() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    size();
    cv.addEventListener('pointerdown', e => { o.drag = true; o.auto = false; o.px = e.clientX; o.py = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
    cv.addEventListener('pointermove', e => { if (!o.drag) return; const dx = e.clientX - o.px, dy = e.clientY - o.py; o.px = e.clientX; o.py = e.clientY; if (o.mode === 'orbit') { o.ang -= dx * .008; o.el = Math.max(.08, Math.min(1.35, o.el + dy * .006)); } else { o.yaw -= dx * .006; o.pitch = Math.max(-1.2, Math.min(1.2, o.pitch + dy * .005)); } });
    cv.addEventListener('pointerup', () => o.drag = false); cv.addEventListener('pointercancel', () => o.drag = false);
    cv.addEventListener('wheel', e => { e.preventDefault(); if (o.mode === 'orbit') o.rad = Math.max(60, Math.min(700, o.rad + e.deltaY * .2)); else { cam.fov = Math.max(20, Math.min(75, cam.fov + e.deltaY * .03)); cam.updateProjectionMatrix(); } }, { passive: false });
    const st = { renderer, scene, raf: 0, views, setNight, o, canNight: lamps.length > 0 }; ST = st;
    if (APP._keep && APP._keep.id === c.id && !cv.classList.contains('bg3d')) { const kp = APP._keep; if (kp.night) setNight(true); const okv = !kp.v || (views[kp.v] && views[kp.v]() !== false); if (okv && kp.o) Object.assign(o, kp.o); } else APP._keep = { id: c.id };
    st.keep = () => { if (APP._keep) APP._keep.o = { ang: o.ang, el: o.el, rad: o.rad, yaw: o.yaw, pitch: o.pitch, auto: o.auto }; };
    if (window.ResizeObserver) { st.ro = new ResizeObserver(size); st.ro.observe(cv); }
    (function frame() {
      if (ST !== st) return;
      const tt = performance.now() / 1000; for (const fn of anim) fn(tt);
      if (o.mode === 'orbit') { if (o.auto) o.ang += .003; cam.position.set(o.cx + Math.sin(o.ang) * Math.cos(o.el) * o.rad, Math.sin(o.el) * o.rad, o.cz + Math.cos(o.ang) * Math.cos(o.el) * o.rad); cam.lookAt(o.cx, 5, o.cz); }
      else { cam.position.set(o.pos[0], o.pos[1], o.pos[2]); cam.lookAt(o.pos[0] + Math.sin(o.yaw) * Math.cos(o.pitch) * 10, o.pos[1] + Math.sin(o.pitch) * 10, o.pos[2] + Math.cos(o.yaw) * Math.cos(o.pitch) * 10); }
      renderer.render(scene, cam); st.raf = requestAnimationFrame(frame);
    })();
  }
  APP.mountStadium = mount; APP.disposeStadium = dispose;
  APP.stadiumView = v => { if (ST && ST.views[v]) { const r = ST.views[v](); if (r !== false && APP._keep) { APP._keep.v = v; APP._keep.o = null; } return r; } };
  APP.stadiumNight = () => { if (!ST) return false; if (!ST.canNight) return null; ST.setNight(!ST.o.night); if (APP._keep) APP._keep.night = ST.o.night; return ST.o.night; };
})();
