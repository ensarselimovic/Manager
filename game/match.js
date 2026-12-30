// Utakmica uzivo: 2D prikaz s dodavanjima, kretanjem igraca, presingom, sutevima i proslavom, uz komentar, statistiku i izmjene.
(function () {
  const G = window.G, APP = window.APP, esc = APP.esc;
  const $ = s => document.querySelector(s);
  let M = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const club = s => APP.S.clubs[s ? M.m.a : M.m.h];

  function startMatch(m) {
    M = { m, tab: '2d', run: false, speed: 1, mode: 0, acc: 0, last: 0, phase: 0, t: 0, P: [[], []], ball: { x: 50, y: 50, h: 0 }, holder: null, flight: null, sc: null, evq: [], trail: [], sel: null, raf: 0, flash: 0, celeb: null, note: null, card: null, crowd: null };
    APP.UI.match = M;
    for (let s = 0; s < 2; s++) for (let i = 0; i < 11; i++) { const b = base(s, i); M.P[s][i] = { x: b.x, y: b.y, vx: 0, vy: 0, ph: Math.random() * 6.28, face: s ? Math.PI : 0 }; }
    M.intro = M.tab === '3d' ? { t: 0, ph: -1 } : null;
    draw(); window.scrollTo(0, 0);
    M.raf = requestAnimationFrame(loop);
  }
  function draw() {
    const m = M.m, h = club(0), a = club(1), host = m.neutral ? null : h;
    $('#app').innerHTML = `<div class="match"><header class="sb"><div>${APP.crest(h.id, 44)}<div class="tn">${esc(h.name)}</div></div><div><div class="sc" id="m-sc">0:0</div><div class="mn" id="m-min">0'</div></div><div>${APP.crest(a.id, 44)}<div class="tn">${esc(a.name)}</div></div></header>
    <div class="mstad" id="m-stad"><div><b>${host ? esc(host.stadium) : 'Neutralan teren'}</b><span>${host ? esc(host.city || '') + ' · kapacitet ' + G.capOf(host).toLocaleString('de-DE') : ''}</span></div></div>
    <div class="mpad"><div class="mut sm" style="text-align:center" id="m-info">${m.fr ? 'Pripremna utakmica' : m.cup ? 'Kup BiH' : 'Premijer liga BiH'} · ${host ? esc(host.stadium) : 'neutralan teren'}</div><div class="tabs">${[[HAS3D ? '3d' : '2d', 'Utakmica'], ['stat', 'Statistika'], ['kom', 'Komentar'], ['izm', 'Izmjene']].map(([k, n]) => `<button data-a="mtab" data-v="${k}" id="mt-${k === '2d' ? '3d' : k}">${n}</button>`).join('')}</div></div>
    <div class="mpad" id="m-body"></div>
    <footer class="mctl" id="m-ctl"></footer></div>`;
    body(); head();
    if (host && window.THREE && APP.stadiumSnapshot) APP.stadiumSnapshot(host, APP.S, !m.fr).then(u => { const el = $('#m-stad'); if (u && el && M) { el.style.backgroundImage = 'url(' + u + ')'; el.classList.add('in'); } });
  }
  // nacin prikaza: [naziv, sekundi po mirnoj minuti, sekundi po kljucnoj akciji]
  const MODES = [['ključne akcije', .55, 2.9], ['cijela utakmica', 2.4, 2.9], ['brzo', .2, 1.5]];
  const HAS3D = false, SPEEDS = [[.6, 'sporo'], [1, 'normalno'], [2, 'brzo'], [5, 'vrlo brzo']], CAMS = [['tv', 'TV'], ['tv2', 'taktička'], ['gol2', 'iza gola'], ['navijaci', 'navijači'], ['zrak', 'iz zraka'], ['2d', '2D']];
  function head() {
    const m = M.m;
    $('#m-sc').textContent = m.sc[0] + ':' + m.sc[1] + (m.pens ? ' (' + m.pens[0] + ':' + m.pens[1] + ')' : '');
    $('#m-min').textContent = m.done ? 'Kraj' : G.fmtMin(m, m.min);
    ['3d', 'kom', 'stat', 'izm'].forEach(k => { const el = $('#mt-' + k); if (el) el.className = (M.tab === k || (k === '3d' && M.tab === '2d')) ? 'on' : ''; });
    if (M.intro) { $('#m-ctl').innerHTML = `<button class="pri" style="grid-column:1/-1" data-a="mintro">Preskoči uvod</button>`; return; }
    $('#m-ctl').innerHTML = m.done ? `<button class="pri" style="grid-column:1/-1" data-a="mend">Završi utakmicu</button>`
      : `<button class="pri" data-a="mrun">${M.run ? 'Pauza' : m.min === 0 ? 'Početak' : 'Nastavi'}</button><button data-a="mspeedc">Prikaz: ${MODES[M.mode][0]}</button>${HAS3D ? `<button data-a="mcamc">Kamera: ${M.tab === '2d' ? '2D' : (CAMS.find(x => x[0] === (M.view3 || 'tv')) || CAMS[0])[1]}</button>` : ''}<button data-a="mskip">Do kraja</button>`;
  }
  const evLi = e => `<li class="${e.type}"><b>${G.fmtMin(M.m, e.min)}</b><span>${esc(e.text)}</span></li>`;
  function body() {
    const S = APP.S, m = M.m, b = $('#m-body');
    if (M.tab === '3d') { if (APP.disposeStadium) APP.disposeStadium(); b.innerHTML = `<div class="m2d"><div class="m3w"><canvas id="st3d"></canvas><div id="m3tag"></div><div id="m3ov"></div></div><ul class="evl" id="m-last"></ul></div>`;
      ensureCols(); APP.mountStadium($('#st3d'), club(0), S); APP.stadiumMatchInit(M.cols); APP.stadiumSetNight(M.night == null ? (M.night = !m.fr) : M.night); APP.stadiumView(M.view3 || 'tv'); last(); return; }
    if (M.tab === '2d') { b.innerHTML = `<div class="m2d"><div><canvas id="pitch"></canvas></div><ul class="evl" id="m-last"></ul></div>`; sizeCanvas(); last(); }
    if (M.tab === 'kom') b.innerHTML = `<ul class="evl">${m.ev.slice().reverse().map(evLi).join('') || '<li><b></b><span class="mut">Utakmica još nije počela.</span></li>'}</ul>`;
    if (M.tab === 'stat') {
      const tot = m.st[0].pos + m.st[1].pos || 1, p0 = Math.round(m.st[0].pos / tot * 100);
      const rows = [['Posjed', p0 + '%', (100 - p0) + '%'], ['Šutevi', m.st[0].sh, m.st[1].sh], ['U okvir', m.st[0].on, m.st[1].on], ['Korneri', m.st[0].co, m.st[1].co], ['Ofsajdi', m.st[0].off, m.st[1].off], ['Uspješni driblinzi', m.st[0].dr, m.st[1].dr], ['Oduzete lopte', m.st[0].tk, m.st[1].tk], ['Prekršaji', m.st[0].fo, m.st[1].fo], ['Žuti kartoni', m.st[0].yc, m.st[1].yc], ['Crveni kartoni', m.st[0].rc, m.st[1].rc], ['Izmjene', m.subs[0] + '/5', m.subs[1] + '/5']];
      const us = m.user, slots = G.slots(club(us).tactics);
      b.innerHTML = `<div class="card"><table class="stt">${rows.map(r => `<tr><td><b>${r[1]}</b></td><td class="k">${r[0]}</td><td><b>${r[2]}</b></td></tr>`).join('')}</table>${m.att ? `<p class="mut sm" style="margin:0;text-align:center">Gledalaca: ${m.att.toLocaleString('de-DE')}</p>` : ''}</div>
      <div class="card flush"><div class="sect">Ocjene tvojih igrača</div>${m.lu[us].map((pid, i) => { const p = S.players[pid]; return p ? `<div class="prow"><span class="tag">${slots[i][0]}</span><span class="num">${p.num}</span><span class="nm">${esc(p.name)}</span><span class="ov">${clamp(m.rat[pid], 3, 10).toFixed(1)}</span>${APP.fitbar(p)}<span></span></div>` : ''; }).join('')}</div>`;
    }
    if (M.tab === 'izm') {
      const us = m.user, c = club(us), slots = G.slots(c.tactics);
      b.innerHTML = `<p class="mut sm" style="margin:0">Igra je pauzirana. Izaberi igrača na terenu, pa zamjenu s klupe. Iskorišteno ${m.subs[us]}/5.</p>
      <div class="card flush"><div class="sect">Na terenu</div>${m.lu[us].map((pid, i) => { const p = S.players[pid]; return p ? `<div class="prow ${M.sel === i ? 'sel' : ''}" data-a="msel" data-i="${i}" tabindex="0"><span class="tag">${slots[i][0]}</span><span class="num">${p.num}</span><span class="nm">${esc(p.name)}</span><span class="ov">${G.ovr(p)}</span>${APP.fitbar(p)}<span></span></div>` : `<div class="prow"><span class="tag">${slots[i][0]}</span><span></span><span class="nm bad">Bez igrača</span><span></span><span></span><span></span></div>`; }).join('')}
      <div class="sect">Klupa</div>${m.bench[us].map(pid => { const p = S.players[pid]; return `<div class="prow" data-a="msub" data-id="${pid}" tabindex="0"><span class="tag">${p.role}</span><span class="num">${p.num}</span><span class="nm">${esc(p.name)}</span><span class="ov">${G.ovr(p)}</span>${APP.fitbar(p)}<span></span></div>`; }).join('') || '<p class="mut" style="padding:10px;margin:0">Klupa je prazna.</p>'}</div>
      <h3>Taktika tokom utakmice</h3>${APP.tacticsControls(c)}`;
    }
  }
  function last() { const el = $('#m-last'); if (el) el.innerHTML = M.m.ev.slice(window.innerWidth >= 1100 ? -14 : -4).reverse().map(evLi).join('') || '<li><b></b><span class="mut">Pritisni Početak. Na poluvremenu igra staje radi izmjena.</span></li>'; }
  function sizeCanvas() { const cv = $('#pitch'); if (!cv) return; cv.style.width = '100%'; const w0 = cv.parentElement.clientWidth || 320, w = Math.max(280, Math.min(w0, (window.innerHeight - 250) / .68)); cv.style.width = w + 'px'; const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(w * .68 * dpr); cv.style.height = Math.round(w * .68) + 'px'; M.crowd = null; }
  window.addEventListener('resize', () => { if (M) sizeCanvas(); });

  // ---------- kretanje ----------
  // koordinate terena: x 0..100 po duzini (domaci napadaju udesno), y 0..100 po sirini
  const fwd = s => s ? -1 : 1;
  function base(s, i) { const sl = G.slots(club(s).tactics)[i]; let x = 5 + sl[2] * .46, y = sl[1]; if (s) { x = 100 - x; y = 100 - y; } return { x, y }; }
  function alive(s) { const r = []; M.m.lu[s].forEach((pid, i) => { if (pid) r.push(i); }); return r; }
  function pickFrom(s, fn) { const a = alive(s).filter(fn); return a.length ? a[Math.floor(Math.random() * a.length)] : -1; }
  const A = (s, x, y) => s ? { x: 100 - x, y: 100 - y } : { x, y };
  const K = (s, i) => s + ':' + i;
  const BOXA = [[90, 42], [92, 58], [86, 50], [83, 33], [84, 67]], BOXD = [[94, 46], [95, 56], [89, 35], [89, 64], [85, 42], [86, 58]];
  function buildScript(fr, prev, rs) {
    const s = fr.side, o = 1 - s, slots = G.slots(club(s).tactics), kind = fr.kind || 'play', type = fr.type;
    const shot = ['goal', 'save', 'miss', 'post', 'block'].includes(type), goal = type === 'goal';
    let end = fr.idx >= 0 ? fr.idx : pickFrom(s, i => i > 0); if (end < 0) end = 0;
    const same = !rs && !(prev && prev.dead) && M.holder && M.holder.s === s && M.m.lu[s][M.holder.i];
    const setp = ['corner', 'fk', 'fkc', 'pen'].includes(kind), md = MODES[M.mode];
    const ev = [], ov = {};
    const sc = { side: s, type, kind, ev, ov, ptr: 0, shooter: end, runner: end, dead: false, off: null, shotY: type === 'miss' ? (Math.random() < .5 ? rnd(30, 41) : rnd(59, 70)) : type === 'post' ? (Math.random() < .5 ? 44.5 : 55.5) : rnd(45.5, 54.5), over: type === 'miss' && Math.random() < .4 };
    sc.key = shot || setp || type === 'offside' || !!fr.card || !!fr.box || (kind === 'dribble' && Math.random() < .6) || Math.random() < .07; sc.mini = !sc.key && md[1] < 1;
    sc.cap = kind === 'corner' ? 'Korner' : kind === 'fk' || kind === 'fkc' ? 'Slobodan udarac' : kind === 'pen' ? 'Penal' : kind === 'counter' ? 'Kontranapad' : '';
    const pass = (t, to, x) => ev.push(Object.assign({ t, k: 'pass', to, d: .09 }, x || {}));
    const other = (...ex) => { const r = pickFrom(s, i => i > 0 && !ex.includes(i)); return r < 0 ? end : r; };
    const near = (n, x, y, ex) => { let bi = -1, bd = 1e9; alive(n).forEach(i => { if (!i || (ex && ex.includes(i))) return; const d = Math.hypot(M.P[n][i].x - x, M.P[n][i].y - y); if (d < bd) { bd = d; bi = i; } }); return bi; };
    const nt = l => l[Math.floor(Math.random() * l.length)];
    // ekipa q ima loptu kod igraca h u tacki (x, y) u trenutku t; ako nije ekipa koja napada, gubi je dodavanjem koje presijece najblizi protivnik
    const hand = (q, h, x, y, t) => {
      if (q === s) return { a: h, t };
      const tx = clamp(x + fwd(q) * rnd(14, 26), 8, 92), ty = clamp(y + rnd(-16, 16), 8, 92), it = near(s, tx, ty);
      if (it < 0) return { a: other(end), t };
      ev.push({ t: t + .03, k: 'ball', x: tx, y: ty, d: .1, arc: Math.random() < .4 ? 5 : 0, o: 1 }); ov[K(s, it)] = { x: tx, y: ty, sp: 1.9, t1: t + .16, o: 1 };
      ev.push({ t: t + .14, k: 'take', s, i: it, note: nt(['Presječeno', 'Osvojena lopta', '']), o: 1 }); return { a: it, t: t + .17 };
    };
    // otvaranje minute: pocetni udarac, gol-aut, lopta kod golmana, slobodan udarac s mjesta prekrsaja, aut ili borba za loptu u igri
    const open = () => {
      const b = M.ball;
      if (rs && rs.k === 'ko') {
        const q = rs.s, sl = G.slots(club(q).tactics), fw = alive(q).filter(i => i > 0).sort((u, v) => sl[v][2] - sl[u][2]), kick = fw[0], mate = fw.find(i => i !== kick && sl[i][2] < 70) || fw[1];
        if (kick == null || mate == null) return { a: other(end), t: 0 };
        ev.push({ t: 0, k: 'spot', x: 50, y: 50, note: 'Početni udarac', o: 1 }); ov[K(q, kick)] = { x: 50 - fwd(q) * 1.2, y: 50, sp: 2, t1: .09, o: 1 };
        ev.push({ t: .08, k: 'kick', s: q, to: mate, d: .07, arc: 0, o: 1 }); return hand(q, mate, M.P[q][mate].x, M.P[q][mate].y, .17);
      }
      if (rs && (rs.k === 'gk' || rs.k === 'hand')) {
        const q = rs.s, gx = q ? 94.5 : 5.5, gy = rs.k === 'gk' ? (Math.random() < .5 ? 44 : 56) : clamp(b.y, 42, 58);
        if (rs.k === 'gk') { ev.push({ t: 0, k: 'spot', x: gx, y: gy, note: 'Gol-aut', o: 1 }); ov[K(q, 0)] = { x: gx - fwd(q) * 1.5, y: gy, sp: 1.6, t1: .1, o: 1 }; }
        else ev.push({ t: 0, k: 'take', s: q, i: 0, o: 1 });
        if (q === s && Math.random() < .55) { const d1 = near(q, gx + fwd(q) * 14, gy + (Math.random() < .5 ? -22 : 22)); if (d1 > 0) { ev.push({ t: .1, k: 'kick', s: q, to: d1, d: .08, arc: 0, o: 1 }); return { a: d1, t: .2 }; } }
        const tx = q ? rnd(38, 52) : rnd(48, 62), ty = rnd(22, 78), it = near(s, tx, ty), ag = near(1 - s, tx, ty);
        if (it < 0) return { a: other(end), t: 0 };
        ev.push({ t: .1, k: 'ball', x: tx, y: ty, d: .15, arc: 10, o: 1 }); ov[K(s, it)] = { x: tx, y: ty, sp: 1.9, t1: .28, o: 1 }; if (ag > 0) ov[K(1 - s, ag)] = { x: tx + fwd(s) * 1.6, y: ty + 1, sp: 1.8, t1: .28, o: 1 };
        ev.push({ t: .26, k: 'take', s, i: it, note: q === s ? '' : nt(['Osvojena lopta', 'Duel u zraku', '']), o: 1 }); return { a: it, t: .29 };
      }
      if (rs && (rs.k === 'fk' || rs.k === 'thr')) {
        const q = rs.s, tk = near(q, rs.x, rs.y); if (tk < 0) return { a: other(end), t: 0 };
        ev.push({ t: 0, k: 'spot', x: rs.x, y: rs.y, o: 1 }); ov[K(q, tk)] = { x: rs.x - fwd(q) * .8, y: clamp(rs.y, 1.5, 98.5), sp: 1.8, t1: .1, o: 1 };
        if (rs.k === 'thr') { const m2 = near(q, rs.x + fwd(q) * 6, rs.y < 50 ? 16 : 84, [tk]); if (m2 > 0) { ev.push({ t: .1, k: 'kick', s: q, to: m2, d: .07, arc: 3, o: 1 }); return hand(q, m2, M.P[q][m2].x, M.P[q][m2].y, .2); } }
        ev.push({ t: .09, k: 'take', s: q, i: tk, o: 1 }); return hand(q, tk, rs.x, rs.y, .1);
      }
      if (same) return { a: M.holder.i, t: 0 };
      // lopta je kod protivnika ili nicija: najblizi igrac je osvaja
      const it = near(s, b.x, b.y, [end]), opp = M.holder && M.holder.s === o;
      if (it < 0) return { a: other(end), t: 0 };
      ov[K(s, it)] = { f: () => ({ x: M.ball.x, y: M.ball.y }), sp: 1.9, t1: .11, o: 1 };
      ev.push({ t: .1, k: 'take', s, i: it, note: opp && Math.random() < .45 ? nt(['Oduzeta lopta', 'Presječeno']) : '', o: 1 }); return { a: it, t: .12 };
    };
    let opened = null, tO = 0;
    const start = () => { if (opened == null) { const r = open(); opened = r.a; tO = r.t; } return opened; };
    const boxUp = (exA) => { // raspored u sesnaestercu za prekide
      const at = alive(s).filter(i => i > 0 && !exA.includes(i)).sort((p, q) => slots[q][2] - slots[p][2]); if (at.includes(end)) { at.splice(at.indexOf(end), 1); at.unshift(end); }
      at.slice(0, BOXA.length).forEach((i, k) => ov[K(s, i)] = Object.assign(A(s, BOXA[k][0], BOXA[k][1]), { sp: 1.3 }));
      const os = G.slots(club(o).tactics); alive(o).filter(i => i > 0).sort((p, q) => os[p][2] - os[q][2]).slice(0, BOXD.length).forEach((i, k) => ov[K(o, i)] = Object.assign(A(s, BOXD[k][0], BOXD[k][1]), { sp: 1.3 }));
    };
    const defIdx = fr.def >= 0 && M.m.lu[o][fr.def] ? fr.def : pickFrom(o, i => i > 0);
    let tShot = .7;
    // gdje je bio prekrsaj: slobodan udarac se izvodi s tog mjesta ako je u opasnoj zoni
    const pf = prev && prev.dead && prev.off == null && prev.side === s ? { x: s ? 100 - M.ball.x : M.ball.x, y: s ? 100 - M.ball.y : M.ball.y } : null;
    if (sc.mini) {
      // sat tece: jedna radnja po minuti
      const a = start(); let has = a;
      if (a !== end && type !== 'foul') { ev.push({ t: .3, k: 'pass', to: end, d: .28 }); has = end; }
      if (type === 'lost' && defIdx >= 0) ev.push({ t: .78, k: 'take', s: o, i: defIdx });
      if (type === 'foul') { ev.push({ t: .5, k: 'stop', note: 'Prekršaj' }); sc.dead = true; }
    } else if (kind === 'corner' || kind === 'fkc') {
      const taker = fr.idx2 >= 0 && fr.idx2 !== end ? fr.idx2 : other(end), cy = Math.random() < .5 ? 1.2 : 98.8, fy = rnd(30, 70);
      const far = kind === 'fkc' && pf && pf.x > 52 && pf.x < 82, spot = kind === 'corner' ? { x: A(s, 99.2, 0).x, y: cy } : far ? A(s, pf.x, pf.y) : A(s, 70, fy); sc.cut = !far;
      ev.push({ t: 0, k: 'spot', x: spot.x, y: spot.y }); ov[K(s, taker)] = { x: spot.x - fwd(s) * 1.2, y: clamp(spot.y, 2, 98), sp: 1.4 }; boxUp([taker]);
      ev.push({ t: .5, k: 'kick', to: end, arc: 7, d: .13, from: taker }); tShot = .665;
      if (!shot) ev.push({ t: .665, k: 'take', s: o, i: defIdx, note: 'Izbijeno', clear: true });
    } else if (kind === 'fk') {
      const use = pf && pf.x > 64 && pf.x < 83 && pf.y > 20 && pf.y < 80, fx = use ? pf.x : 76, fy = use ? pf.y : rnd(36, 64), spot = A(s, fx, fy); sc.cut = !use; ev.push({ t: 0, k: 'spot', x: spot.x, y: spot.y }); ov[K(s, end)] = Object.assign(A(s, fx - 3.5, fy + 1.5), { sp: 1.3 });
      alive(o).filter(i => i > 0).sort((p, q) => Math.hypot(M.P[o][p].x - spot.x, M.P[o][p].y - spot.y) - Math.hypot(M.P[o][q].x - spot.x, M.P[o][q].y - spot.y)).slice(0, 4).forEach((i, k) => ov[K(o, i)] = Object.assign(A(s, Math.min(93, fx + 9.5), 50 + (fy - 50) * .55 + (k - 1.5) * 2.6), { sp: 1.4 }));
      tShot = .6; sc.arc = 5;
    } else if (kind === 'pen') {
      const spot = A(s, 89, 50); sc.cut = true; ev.push({ t: 0, k: 'spot', x: spot.x, y: spot.y }); ov[K(s, end)] = Object.assign(A(s, 85, 51), { sp: 1.2, t1: .58 });
      let k = 0; for (const n of [s, o]) alive(n).forEach(i => { if (i === 0 || (n === s && i === end)) return; ov[K(n, i)] = Object.assign(A(s, 79.5 - (k % 3) * 1.6, 24 + (k * 2.7) % 52), { sp: 1.4 }); k++; });
      tShot = .62;
    } else if (kind === 'cross') {
      const a = start(), w = fr.idx2 >= 0 && fr.idx2 !== end ? fr.idx2 : other(end), wy = M.P[s][w].y < 50 ? 7 : 93;
      ov[K(s, w)] = { x: A(s, 88, 0).x, y: wy, sp: 1.6, t0: .1, t1: .6 }; ov[K(s, end)] = Object.assign(A(s, 91, rnd(44, 56)), { sp: 1.5, t0: .28 });
      if (a !== w) pass(.16, w); ev.push({ t: .55, k: 'pass', to: end, arc: 6, d: .11 }); tShot = .69;
    } else if (kind === 'counter') {
      const a = start(true); ov[K(s, end)] = Object.assign(A(s, 84, clamp(M.P[s][end].y + rnd(-8, 8), 30, 70)), { sp: 1.9 });
      if (a !== end) pass(same ? .1 : .14, end, { arc: 8, d: .16 }); tShot = .58;
    } else if (kind === 'long') {
      const a = start(), mid = fr.idx2 >= 0 && fr.idx2 !== end ? fr.idx2 : other(end, a);
      ov[K(s, end)] = { x: A(s, rnd(68, 74), 0).x, y: clamp(M.P[s][end].y, 32, 68), sp: 1.2, t0: .1 };
      if (a !== mid) pass(.2, mid); pass(.42, end); tShot = .62;
    } else if (kind === 'dribble') {
      const a = start(); if (a !== end) pass(.14, end);
      const ty = rnd(40, 60), ph = Math.random() * 6; ov[K(s, end)] = { t0: .26, sp: 1.05, f: t => { const p = A(s, 60 + (t - .26) * (fr.box ? 84 : 62), ty); p.y += Math.sin(t * 26 + ph) * (fr.box ? 3 : 6); return p; } };
      if (defIdx >= 0) ov[K(o, defIdx)] = { t0: .2, sp: 1.5, f: () => ({ x: M.ball.x + fwd(s) * 3, y: M.ball.y + Math.sin(M.t * 5) * 1.5 }) };
      if (type === 'lost') ev.push({ t: .6, k: 'take', s: o, i: defIdx, note: 'Oduzeta lopta' });
      if (type === 'foul') { ev.push({ t: .6, k: 'stop', note: fr.box ? 'PENAL!' : 'Prekršaj' }); sc.dead = true; }
      tShot = .72;
    } else if (kind === 'through') {
      const a = start(), mid = fr.idx2 >= 0 && fr.idx2 !== end ? fr.idx2 : other(end, a);
      if (a !== mid) pass(.2, mid);
      if (type === 'offside') {
        let line = 0; alive(o).forEach(i => { if (i) { const x = s ? 100 - M.P[o][i].x : M.P[o][i].x; if (x > line) line = x; } }); line = clamp(line, 55, 90);
        ov[K(s, end)] = { x: A(s, line + 5, 0).x, y: clamp(M.P[s][end].y, 25, 75), sp: 2.4, t0: .04 };
        pass(.56, end, { d: .1, arc: 4 }); ev.push({ t: .72, k: 'stop', note: 'Ofsajd', off: A(s, line, 0).x }); sc.dead = true;
      } else { ov[K(s, end)] = { x: A(s, rnd(84, 90), 0).x, y: clamp(50 + (M.P[s][end].y - 50) * .5, 36, 64), sp: 1.6, t0: .4 }; pass(.5, end, { d: .1 }); tShot = .72; }
    } else {
      const a = start(), n = 2 + Math.floor(Math.random() * 3); let last = a;
      for (let k = 0; k < n; k++) { const to = k === n - 1 && fr.idx >= 0 ? end : other(last); if (to !== last) { pass(.14 + (k + rnd(.1, .6)) * (.72 / n), to, Math.random() < .2 ? { arc: 5, d: .13 } : null); last = to; } }
      const fkNext = M.m.setp && M.m.setp.side === s && M.m.setp.kind === 'fk';
      if (type === 'foul' && fkNext) { const z = A(s, rnd(70, 79), rnd(30, 70)); ov[K(s, last)] = { x: z.x, y: z.y, sp: 1.6, t0: .5 }; }
      if (type === 'lost' && defIdx >= 0) { ev.push({ t: .82, k: 'take', s: o, i: defIdx, note: Math.random() < .4 ? 'Presječeno' : '' }); if (Math.random() < .3) { const oy = M.P[o][defIdx].y < 50 ? -1.2 : 101.2; ev.push({ t: .86, k: 'ball', x: clamp(M.P[o][defIdx].x + fwd(o) * rnd(4, 14), 4, 96), y: oy, d: .07, arc: 3 }); ev.push({ t: .94, k: 'out', s }); } }
      else if (type === 'play' && Math.random() < .22) { const lp = M.P[s][last], oy = lp.y < 50 ? -1.2 : 101.2; ev.push({ t: .84, k: 'ball', x: clamp(lp.x + fwd(s) * rnd(6, 16), 4, 96), y: oy, d: .07, arc: 2 }); ev.push({ t: .92, k: 'out', s: o }); }
      if (type === 'foul') { ev.push({ t: .78, k: 'stop', note: 'Prekršaj' }); sc.dead = true; }
    }
    if (shot) ev.push({ t: tShot, k: 'shot', type, d: goal ? .05 : 0 });
    if (tO > 0) { const q = 1 - tO; for (const e of ev) if (!e.o) e.t = tO + e.t * q; for (const k in ov) { const v = ov[k]; if (v.o) continue; if (v.t0) v.t0 = tO + v.t0 * q; if (v.t1) v.t1 = tO + v.t1 * q; if (v.f) { const f = v.f; v.f = t => f(Math.max(0, (t - tO) / q)); } } }
    if (goal) for (const e of ev) e.t *= .46;
    if (goal) for (const k in ov) { if (ov[k].t0) ov[k].t0 *= .46; if (ov[k].t1) ov[k].t1 *= .46; if (ov[k].f) { const f = ov[k].f; ov[k].f = t => f(t / .46); } }
    ev.sort((x, y) => x.t - y.t);
    return sc;
  }
  function flyTo(e, tx, ty, d, arc, extra) { const b = M.ball; M.flight = Object.assign({ x0: b.x, y0: b.y, t0: e.t, t1: e.t + d, tx, ty, arc: arc || 0 }, extra || {}); M.holder = null; }
  function fire(e) {
    const sc = M.sc, s = sc.side, b = M.ball;
    if (e.k === 'spot') { if (Math.hypot(b.x - e.x, b.y - e.y) > 16) M.cutT = M.t; b.x = e.x; b.y = e.y; b.h = 0; M.holder = null; M.flight = null; M.trail = []; if (e.note) M.note = { t: M.t, txt: e.note, x: clamp(e.x, 14, 86), y: clamp(e.y, 16, 90) }; }
    if (e.k === 'ball') flyTo(e, e.x, e.y, e.d || .1, e.arc || 0);
    if (e.k === 'out') { M.flight = null; M.holder = null; sc.out = { s: e.s, x: clamp(b.x, 3, 97), y: b.y < 50 ? .8 : 99.2 }; M.note = { t: M.t, txt: 'Aut', x: clamp(b.x, 10, 90), y: clamp(b.y, 14, 90) }; }
    if (e.k === 'loose' || e.k === 'pass' || e.k === 'kick') {
      const ps = e.s != null ? e.s : s, P = M.P[ps][e.to]; if (!P) return;
      const dist = Math.hypot(P.x - b.x, P.y - b.y);
      M.flight = { x0: b.x, y0: b.y, t0: e.t, t1: e.t + e.d * (e.k === 'kick' ? 1 : clamp(dist / 22, .6, 1.8)), to: { s: ps, i: e.to }, arc: e.arc != null ? e.arc : (dist > 30 ? dist * .11 : 0) };
      M.holder = null; if (ps === s) sc.runner = e.to;
    }
    if (e.k === 'take') { if (e.i >= 0 && M.m.lu[e.s][e.i]) { M.flight = null; M.holder = { s: e.s, i: e.i }; if (e.clear) { const t = A(s, rnd(55, 68), rnd(20, 80)); flyTo(e, t.x, t.y, .14, 8); } } if (e.note) M.note = { t: M.t, txt: e.note, x: b.x, y: b.y }; }
    if (e.k === 'stop') { M.flight = null; M.frozen = true; M.note = { t: M.t, txt: e.note, x: b.x, y: b.y, big: e.note === 'PENAL!' }; if (e.off != null) sc.off = e.off; }
    if (e.k === 'rebound') { const t = A(s, rnd(84, 92), rnd(35, 65)); flyTo(e, t.x, t.y, .1, 2); }
    if (e.k === 'shot') {
      const gx = s ? -1.5 : 101.5, line = s ? 0 : 100, ty = sc.shotY, d = e.d || (e.type === 'save' ? .1 : .12);
      if (e.type === 'goal') flyTo(e, gx, ty, d, rnd(.5, 2.5), { shot: 'goal' });
      if (e.type === 'save') flyTo(e, s ? 4 : 96, ty, d, rnd(.5, 2.5), { shot: 'save' });
      if (e.type === 'miss') flyTo(e, gx + fwd(s) * 4, ty, d, sc.over ? 9 : 1.5, { shot: 'miss' });
      if (e.type === 'post') { flyTo(e, line, ty, d, 1.5, { shot: 'post' }); sc.ev.push({ t: e.t + d + .005, k: 'rebound' }); }
      if (e.type === 'block') { flyTo(e, b.x + (line - b.x) * .45, b.y + (50 - b.y) * .3, d * .6, .5, { shot: 'block' }); }
      if (sc.arc && e.type !== 'block') M.flight.arc = sc.arc + (sc.over ? 5 : 0);
      M.shotLive = e.type === 'block' ? null : { s: 1 - s, y: ty, type: e.type };
      const sp = APP.S.players[M.m.lu[s][sc.shooter]];
      if (e.type !== 'goal') M.note = { t: M.t, txt: { save: 'Odbrana!', post: 'Stativa!', block: 'Blok', miss: sc.over ? 'Preko gola' : 'Pored gola' }[e.type], x: s ? 12 : 88, y: 50 };
      if (e.type === 'goal') { M.flash = performance.now(); M.celeb = { s, t: M.t, who: sp ? sp.name : '', cx: s ? 8 : 92, cy: Math.random() < .5 ? 10 : 90 }; if (s === 0 && !M.m.neutral) firePyro(9); }
    }
  }
  const VDX = { f9: -8, ss: 6, poa: 4, wb: 9, fbd: -6, wm: -5, b2b: 3, dlp: -4, cbp: 3, ten: -2 };
  function desired(s, i, t) {
    const sc = M.sc, b = M.ball, P = M.P[s][i], bs = base(s, i), gk = i === 0, f = fwd(s);
    if (M.celeb && t - M.celeb.t < 2.6) {
      if (M.celeb.s === s && !gk) { const a = i * 2.4; return { x: M.celeb.cx + Math.cos(a) * (3 + (i % 3) * 2), y: M.celeb.cy + Math.sin(a) * (3 + (i % 3) * 2), sp: 1.5 }; }
      return { x: bs.x, y: bs.y, sp: .5 };
    }
    if (M.frozen && !gk) return { x: P.x, y: P.y, sp: .3 };
    if (gk) {
      let y = 50 + (b.y - 50) * .28, x = bs.x + f * clamp((s ? 100 - b.x : b.x) - 45, 0, 40) * .12, sp = 1;
      if (M.shotLive && M.shotLive.s === s) { y = M.shotLive.type === 'goal' ? 50 + (M.shotLive.y - 50) * -.6 : M.shotLive.type === 'save' ? M.shotLive.y : 50 + (M.shotLive.y - 50) * .5; sp = 2.6; x = bs.x; }
      return { x, y: clamp(y, 40, 60), sp };
    }
    if (!sc) return { x: bs.x, y: bs.y, sp: 1 };
    const o = sc.ov[K(s, i)];
    if (o && M.phase >= (o.t0 || 0) && M.phase <= (o.t1 || 1)) { const q = o.f ? o.f(M.phase) : o; return { x: clamp(q.x, 1, 99), y: clamp(q.y, 1.5, 98.5), sp: o.sp || 1.4 }; }
    const att = sc.side === s, bx = s ? 100 - b.x : b.x, depth = (s ? 100 - bs.x : bs.x);
    let dx = depth + (bx - 32) * (att ? .5 : .42) + (att ? 7 : -4);
    if (att && depth > 30) dx += clamp(bx - 50, 0, 30) * .25;
    // upute igracu se vide i na terenu: ko ostaje nazad, ko ulazi u napad, ko se spusta ili ulazi u sredinu
    const pi = G.piOf(club(s).tactics, i); let inw = 0;
    if (pi) { const run = pi.run == null ? 1 : pi.run, dt = pi.d == null ? 1 : pi.d, wd = pi.wide == null ? 1 : pi.wide, vd = VDX[pi.v] || 0;
      dx += att ? (run - 1) * 7 + (dt - 1) * 5 + vd : Math.min(0, (run - 1) * 3 + (dt - 1) * 3);
      if (att) inw = wd === 2 || pi.v === 'if' || pi.v === 'ifb' ? .32 : wd === 0 ? -1 : 0; }
    dx = clamp(dx, att ? 12 : 8, depth < 22 ? (att ? 62 : 50) : 96);
    let y = bs.y + (b.y - bs.y) * (att ? .1 : .3), x = s ? 100 - dx : dx, sp = 1;
    if (inw > 0) y += (50 - y) * inw; else if (inw < 0) y += (bs.y < 50 ? -6 : 6);
    x += Math.sin(t * .9 + P.ph) * 1.1; y += Math.cos(t * .7 + P.ph * 1.7) * 1.5;
    if (M.holder && M.holder.s === s && M.holder.i === i) { x = P.x + f * 5; y = P.y + (50 - P.y) * .04 + Math.sin(t * 2 + P.ph) * 1.5; sp = .75; }
    else if (att && sc.runner === i) { x += f * 7; y += (50 - y) * .12; sp = 1.35; }
    else if (M.flight && M.flight.to && M.flight.to.s === s && M.flight.to.i === i) { sp = 1.2; }
    if (!att && M.press && M.press[s] === i) { x = b.x - f * 1.2; y = b.y; sp = 1.45; }
    else if (!att && M.cover && M.cover[s] === i) { x = b.x - f * 7; y = b.y + (bs.y - b.y) * .3; sp = 1.2; }
    return { x: clamp(x, 2, 98), y: clamp(y, 3, 97), sp };
  }
  function update(dt, live) {
    const m = M.m, S = APP.S, b = M.ball; M.t += dt;
    // dogadjaji scenarija
    if (live && M.sc) { const sc = M.sc; while (sc.ptr < sc.ev.length && sc.ev[sc.ptr].t <= M.phase) fire(sc.ev[sc.ptr++]); }
    // ko pritiska loptu
    M.press = [-1, -1]; M.cover = [-1, -1];
    if (M.sc) { const d = 1 - M.sc.side; let best = 1e9, sec = 1e9; alive(d).forEach(i => { if (!i) return; const P = M.P[d][i], q = Math.hypot(P.x - b.x, P.y - b.y); if (q < best) { sec = best; M.cover[d] = M.press[d]; best = q; M.press[d] = i; } else if (q < sec) { sec = q; M.cover[d] = i; } }); }
    for (let s = 0; s < 2; s++) for (let i = 0; i < 11; i++) {
      const P = M.P[s][i]; if (!m.lu[s][i]) continue;
      const d = desired(s, i, M.t), pl = S.players[m.lu[s][i]], max = (9 + (pl ? pl.a.pac : 60) * .09) * d.sp * (live ? 1 : .5);
      let vx = (d.x - P.x) * 2.4, vy = (d.y - P.y) * 2.4; const v = Math.hypot(vx, vy); if (v > max) { vx *= max / v; vy *= max / v; }
      const k = Math.min(1, dt * 5); P.vx += (vx - P.vx) * k; P.vy += (vy - P.vy) * k; P.x += P.vx * dt; P.y += P.vy * dt;
      if (Math.hypot(P.vx, P.vy) > .8) { const fa = Math.atan2(P.vy, P.vx); let df = fa - P.face; while (df > Math.PI) df -= 6.283; while (df < -Math.PI) df += 6.283; P.face += df * Math.min(1, dt * 8); }
    }
    // lopta
    const fl = M.flight;
    if (fl) {
      const f = clamp((M.phase - fl.t0) / (fl.t1 - fl.t0), 0, 1), e = f * (2 - f);
      let tx = fl.tx, ty = fl.ty; if (fl.to) { const P = M.P[fl.to.s][fl.to.i]; tx = P.x + fwd(fl.to.s) * .8; ty = P.y; }
      b.x = fl.x0 + (tx - fl.x0) * e; b.y = fl.y0 + (ty - fl.y0) * e; b.h = Math.sin(f * Math.PI) * fl.arc;
      if (f >= 1 || !live) { if (fl.to) M.holder = fl.to; if (fl.shot) { M.shotDone = fl.shot; } M.flight = fl.shot && live ? fl : null; if (fl.shot === 'miss' && f >= 1) { b.x += fwd(1 - M.sc.side) * -dt * 30; } }
    } else if (M.holder && m.lu[M.holder.s][M.holder.i]) {
      const P = M.P[M.holder.s][M.holder.i], tx = P.x + Math.cos(P.face) * 1.5, ty = P.y + Math.sin(P.face) * 1.5, k = Math.min(1, dt * 14);
      b.x += (tx - b.x) * k; b.y += (ty - b.y) * k; b.h = 0;
    }
    M.trail.push([b.x, b.y, M.flight ? 1 : 0]); if (M.trail.length > 10) M.trail.shift();
  }
  // sekunde po minuti utakmice; scenarij s prekidom traje duze jer se na kraju igra zaustavi
  function tickDur() { const sc = M.sc, md = MODES[M.mode]; if (!sc) return md[1]; if (!sc.key) return md[1] * (sc.dead ? 1.6 : 1) * (sc.ko && md[1] < 1 ? 1.8 : 1); return md[2] * (sc.type === 'goal' ? 1.9 : sc.dead ? 1.35 : 1); }
  // koliko brzo tece vrijeme na terenu: mirne minute se premotavaju, kljucne akcije idu prirodnim tempom
  function timeScale() { const sc = M.sc; return sc && sc.mini ? 2.2 : M.mode === 2 ? 2 : 1; }
  // pocetni udarac: obje ekipe na svoju polovinu, kratak rez
  function kickoffReset() { for (let s = 0; s < 2; s++) for (let i = 0; i < 11; i++) { const bs = base(s, i); Object.assign(M.P[s][i], { x: s ? Math.max(52.5, bs.x) : Math.min(47.5, bs.x), y: bs.y, vx: 0, vy: 0 }); } Object.assign(M.ball, { x: 50, y: 50, h: 0 }); M.holder = null; M.trail = []; M.cutT = M.t; }
  // bakljada domacih navijaca u 2D prikazu i na slici stadiona
  function firePyro(d) { M.pyro = { t: M.t, d: d || 8 }; const el = $('#m-stad'); if (el) { el.classList.remove('pyro'); void el.offsetWidth; el.classList.add('pyro'); } }
  function loop(ts) {
    if (!M) return;
    const real = Math.min(.1, (ts - (M.last || ts)) / 1000); M.last = ts;
    if (M.intro) { if (M.tab === '3d') { introStep(real); paint3d(); M.raf = requestAnimationFrame(loop); return; } endIntro(false); }
    const m = M.m, live = M.run && !m.done, dead = M.sc && M.sc.dead ? 1.5 : 1, dur = tickDur();
    if (live) {
      M.acc += real; M.phase = Math.min(1, M.acc / dur * dead);
      update(real * timeScale(), true);
      if (M.acc >= dur) { M.acc = 0; M.phase = 0; tick(); }
    } else update(real, false);
    if (M.tab === '2d') paint(); else if (M.tab === '3d') paint3d();
    M.raf = requestAnimationFrame(loop);
  }
  function tick() {
    const m = M.m, n = m.ev.length, prev = M.sc, wasGoal = prev && prev.type === 'goal';
    G.step(APP.S, m);
    M.flight = null; M.shotLive = null; M.frozen = false;
    const fr = m.frame, setNext = fr && ['corner', 'fk', 'fkc', 'pen'].includes(fr.kind);
    // kako se igra nastavlja: pocetni udarac, gol-aut, golman, slobodan udarac s mjesta prekida ili aut
    let rs = null;
    if (m.min === 1 || m.min === 46 || m.min === 91 || m.min === 106) rs = { k: 'ko', s: m.min === 46 || m.min === 106 ? 1 : 0 };
    else if (wasGoal) rs = { k: 'ko', s: 1 - prev.side };
    else if (prev && !setNext) {
      if (prev.type === 'miss') rs = { k: 'gk', s: 1 - prev.side };
      else if (prev.type === 'save') rs = { k: 'hand', s: 1 - prev.side };
      else if (prev.dead && prev.off != null) rs = { k: 'fk', s: 1 - prev.side, x: clamp(prev.off, 6, 94), y: clamp(M.ball.y, 8, 92) };
      else if (prev.dead) rs = { k: 'fk', s: prev.side, x: clamp(M.ball.x, 4, 96), y: clamp(M.ball.y, 4, 96) };
      else if (prev.out) rs = { k: 'thr', s: prev.out.s, x: prev.out.x, y: prev.out.y };
    }
    if (rs && rs.k === 'ko') kickoffReset();
    if (rs && rs.k === 'hand') { M.holder = { s: rs.s, i: 0 }; }
    M.sc = fr && fr.idx >= 0 ? buildScript(fr, wasGoal ? null : prev, rs) : null;
    if (M.sc) { M.sc.ko = !!(rs && rs.k === 'ko'); if (M.sc.cut) { M.cutT = M.t; snapSet(M.sc); } M.cap = M.sc.cap ? { t: M.t, txt: M.sc.cap, s: M.sc.side } : null; }
    if (m.min === 1 && !m.neutral && !m.fr) firePyro(7);
    M.card = fr && fr.card ? { s: fr.card.s, pid: fr.card.pid, c: fr.card.c, t: M.t, x: M.ball.x, y: M.ball.y } : null;
    if (m.sc[0] + m.sc[1] > (M.goals || 0)) { M.goals = m.sc[0] + m.sc[1]; M.pendingScore = true; }
    if (m.half || m.done) { m.half = false; M.run = false; M.sc = null; if (M.pendingScore) showScore(); }
    else if (M.pendingScore) setTimeout(() => { if (M) showScore(); }, tickDur() * 360);
    if (!M.pendingScore) head(); else { $('#m-min').textContent = m.done ? 'Kraj' : G.fmtMin(m, m.min); if (m.done || !M.run) { const sc = $('#m-sc').textContent; head(); if (M.pendingScore) $('#m-sc').textContent = sc; } }
    M.evn = n; setTimeout(() => { if (!M) return; if (M.m.ev.length > n || M.m.done) { if (M.tab === '2d' || M.tab === '3d') last(); else if (M.tab !== 'izm') body(); } }, M.pendingScore ? tickDur() * 380 : M.sc ? tickDur() * (M.sc.dead ? 480 : 620) : 0);
    if (M.tab === 'stat' && m.min % 5 === 0) body();
  }
  // rez na prekid: igraci su vec blizu svojih mjesta, kao kad prenos predje na kljucnu akciju
  function snapSet(sc) { for (const k in sc.ov) { const v = sc.ov[k]; if (v.f || v.t0 || v.x == null) continue; const [s, i] = k.split(':').map(Number), P = M.P[s][i]; if (!P || !M.m.lu[s][i]) continue; const dx = v.x - P.x, dy = v.y - P.y, d = Math.hypot(dx, dy); if (d > 9) { P.x = v.x - dx / d * rnd(4, 8); P.y = clamp(v.y - dy / d * rnd(4, 8), 2, 98); P.vx = P.vy = 0; } } }
  function showScore() { M.pendingScore = false; const m = M.m, el = $('#m-sc'); if (!el) return; el.textContent = m.sc[0] + ':' + m.sc[1] + (m.pens ? ' (' + m.pens[0] + ':' + m.pens[1] + ')' : ''); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }

  // ---------- crtanje ----------
  function crowdLayer(W, H, cols) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.fillStyle = '#20262d'; g.fillRect(0, 0, W, H);
    const band = H * .075, pal = [cols[0][0], cols[0][1], '#d9cfc0', '#2b3138', '#b98f6e', cols[0][0], '#8c9aa8'];
    for (let y = 2; y < band - 2; y += 4) for (let x = 2; x < W; x += 4) { g.fillStyle = pal[Math.floor(Math.random() * pal.length)]; g.fillRect(x, y, 3, 3); g.fillStyle = pal[Math.floor(Math.random() * pal.length)]; g.fillRect(x, H - band + y, 3, 3); }
    return cv;
  }
  function ensureCols() { const h = club(0), a = club(1);
    if (!M.cols) { const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }, dist = (p, q) => { const x = rgb(p), y = rgb(q); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
      const ok = c => dist(c, h.c1) > 130 && (h.pat === 'solid' || dist(c, h.c2) > 130);
      M.cols = [[h.c1, h.c2, h.pat, 'kit:' + h.id], ok(a.c1) && (a.pat === 'solid' || dist(a.c2, h.c1) > 90) ? [a.c1, a.c2, a.pat, 'kit:' + a.id] : ok(a.a1 || '#ffffff') ? [a.a1, a.a2, 'solid', 'kit2:' + a.id] : ok('#f2b705') ? ['#f2b705', '#111111', 'solid'] : ['#111111', '#f2b705', 'solid']]; }
  }
  // uvod u utakmicu: izlazak iz tunela, postrojavanje, sastavi, odlazak na pozicije
  const I_T1 = 8.5, I_T2 = 14.5, I_T3 = 19;
  function introStep(dt) { const I = M.intro, S = APP.S, m = M.m; I.t += dt; M.t += dt; const t = I.t, LY = 63, sm = u => u * u * (3 - 2 * u), cl = u => Math.max(0, Math.min(1, u));
    for (let s = 0; s < 2; s++) for (let i = 0; i < 11; i++) { const p = M.P[s][i], sg = s ? 1 : -1, lx = 50 + sg * (2.4 + i * 2.15), sx = 50 + sg * 1.3, sy = 101 + i * 1.25, b = base(s, i); let x, y;
      if (t < I_T2) { const u = cl((t - i * .1) / (I_T1 - 1)); y = sy + (LY - sy) * sm(cl(u / .72)); x = sx + (lx - sx) * sm(cl((u - .5) / .5)); }
      else { const u = sm(cl((t - I_T2 - i * .05) / (I_T3 - I_T2 - .8))); x = lx + (b.x - lx) * u; y = LY + (b.y - LY) * u; }
      const vx = (x - p.x) / Math.max(dt, .001) * 1.05, vy = (y - p.y) / Math.max(dt, .001) * .68, v = Math.hypot(vx, vy); p.vx = I.t <= dt ? 0 : vx; p.vy = I.t <= dt ? 0 : vy; p.x = x; p.y = y; p.face = v > .5 ? Math.atan2(vy, vx) : (t < I_T2 ? Math.PI / 2 : (s ? Math.PI : 0)); }
    M.ball.x = 50; M.ball.y = 50; M.ball.h = 0;
    const ph = t < I_T1 ? 0 : t < I_T2 ? 1 : 2, lz = (LY - 50) * .68;
    if (ph === 0) APP.stadiumCamLook([7 - t * .8, 1.75 + t * .05, 1.5 - t * .25], [0, 1.7, 30], 36);
    else if (ph === 1) { const u = (t - I_T1) / (I_T2 - I_T1), x = -27 + u * 54; APP.stadiumCamLook([x, 1.75, lz + 6.5], [x + 2.5, 1.55, lz], 44); }
    if (ph !== I.ph) { I.ph = ph; const ov = $('#m3ov'), h = club(0), a = club(1), nm = pid => { const p = S.players[pid]; return p ? `<li><b>${p.num || ''}</b>${esc(p.name)}</li>` : ''; };
      if (ph === 2) { APP.stadiumView('tv'); }
      if (ov) ov.innerHTML = ph === 0 ? `<div class="mi-card"><div class="mi-k">${m.fr ? 'Pripremna utakmica' : m.cup ? 'Kup BiH' : 'Premijer liga BiH'}</div><div class="mi-vs"><div>${APP.crest(h.id, 96)}<b>${esc(h.name)}</b></div><i>VS</i><div>${APP.crest(a.id, 96)}<b>${esc(a.name)}</b></div></div><div class="mi-s">${esc(h.stadium)}</div></div>`
        : ph === 1 ? `<div class="mi-lu"><div><h4>${APP.crest(h.id, 34)}${esc(h.name)}</h4><ol>${m.lu[0].map(nm).join('')}</ol></div><div><h4>${APP.crest(a.id, 34)}${esc(a.name)}</h4><ol>${m.lu[1].map(nm).join('')}</ol></div></div>` : `<div class="m3n big">POČETAK UTAKMICE</div>`; M.ovKey = 'intro' + ph; }
    if (t >= I_T3) endIntro(true); }
  function endIntro(start) { if (!M || !M.intro) return; M.intro = null; M.ovKey = null; for (let s = 0; s < 2; s++) for (let i = 0; i < 11; i++) { const b = base(s, i); Object.assign(M.P[s][i], { x: b.x, y: b.y, vx: 0, vy: 0, face: s ? Math.PI : 0 }); } if (M.tab === '3d') APP.stadiumView(M.view3 || 'tv'); head(); if (start && !M.run && M.m.min === 0) MA.mrun(); }
  function paint3d() { const m = M.m, ov = $('#m3ov'), hd = M.intro || !M.run ? null : M.holder; APP.stadiumMatch(M.P, M.ball, m.lu, M.t, hd); if (APP.stadiumOffside) APP.stadiumOffside(M.sc && M.sc.off != null && M.frozen ? M.sc.off : null);
    { const tg = $('#m3tag'); if (tg) { let pr = null, nm = ''; if (hd && M.P[hd.s] && M.P[hd.s][hd.i]) { const p = M.P[hd.s][hd.i], pl = APP.S.players[m.lu[hd.s][hd.i]]; nm = pl ? pl.name.split(' ').slice(-1)[0] : ''; pr = APP.stadiumProject((p.x - 50) * 1.05, 3.6, (p.y - 50) * .68); } if (pr && nm) { if (tg.textContent !== nm) tg.textContent = nm; tg.style.transform = `translate(${Math.round(pr[0])}px,${Math.round(pr[1])}px) translate(-50%,-100%)`; tg.style.opacity = 1; } else tg.style.opacity = 0; } }
    if (!ov || M.intro) return; let h = '', key = ''; if (APP.stadiumTvZoom) APP.stadiumTvZoom(M.celeb && M.t - M.celeb.t < 2.6 ? 22 : M.sc && ['save', 'miss', 'post', 'goal'].includes(M.sc.type) ? 30 : 38);
    if (M.celeb && M.t - M.celeb.t < 2.6) { key = 'g' + M.celeb.t; h = `<div class="m3g"><b>GOL!</b><span>${esc(M.celeb.who || '')}</span></div>`; if (M.pyroT !== M.celeb.t) { M.pyroT = M.celeb.t; if (M.celeb.s === 0 && APP.stadiumPyro) APP.stadiumPyro(14); } }
    else if (M.note && M.t - M.note.t < 1.5) { key = 'n' + M.note.t; h = `<div class="m3n${M.note.big ? ' big' : ''}">${esc(M.note.txt || '')}</div>`; }
    else if (!M.run && !m.done && m.min > 0) { key = 'p' + m.min; h = `<div class="m3n big">${m.min === 45 ? 'POLUVRIJEME' : 'PAUZA'}</div>`; }
    else if (m.done) { key = 'k'; h = '<div class="m3n big">KRAJ UTAKMICE</div>'; }
    if (M.ovKey !== key) { M.ovKey = key; ov.innerHTML = h; } }
  function paint() {
    const cv = $('#pitch'); if (!cv) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height, m = M.m, S = APP.S;
    const h = club(0), a = club(1);
    ensureCols();
    const cols = M.cols;
    if (!M.crowd) M.crowd = crowdLayer(W, H, cols);
    const band = H * .075, px = W * .035, py = band + H * .03, pw = W - 2 * px, ph = H - 2 * py;
    const X = x => px + x / 100 * pw, Y = y => py + y / 100 * ph;
    const cel = M.celeb && M.t - M.celeb.t < 2.6, jump = cel ? Math.abs(Math.sin(M.t * 14)) * 3 : 0;
    g.drawImage(M.crowd, 0, cel ? -jump : 0);
    g.fillStyle = '#2a7a3e'; g.fillRect(0, band, W, H - 2 * band);
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#2d8041' : '#338a46'; g.fillRect(X(i * 100 / 12), Y(0), pw / 12 + 1, ph); }
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1.2, W / 380);
    g.strokeRect(X(0), Y(0), pw, ph); g.beginPath(); g.moveTo(X(50), Y(0)); g.lineTo(X(50), Y(100)); g.stroke();
    g.beginPath(); g.arc(X(50), Y(50), ph * .135, 0, 7); g.stroke();
    [[0, 1], [100, -1]].forEach(([x0, d]) => { g.strokeRect(Math.min(X(x0), X(x0 + d * 15.7)), Y(20.4), pw * .157, ph * .592); g.strokeRect(Math.min(X(x0), X(x0 + d * 5.2)), Y(36.5), pw * .052, ph * .27); g.beginPath(); g.arc(X(x0 + d * 10.5), Y(50), ph * .135, d > 0 ? -.92 : Math.PI - .92, d > 0 ? .92 : Math.PI + .92); g.stroke(); });
    // golovi s mrezom
    const gw = W * .022; [[0, -1], [100, 1]].forEach(([x0, d]) => { const bulge = M.celeb && M.t - M.celeb.t < .9 && ((M.celeb.s === 0) === (d > 0)) ? Math.sin((M.t - M.celeb.t) * 10) * gw * .5 : 0; const gx = X(x0); g.fillStyle = 'rgba(255,255,255,.16)'; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(gx, Y(44.6)); g.lineTo(gx + d * (gw + bulge), Y(45.4)); g.lineTo(gx + d * (gw + bulge), Y(54.6)); g.lineTo(gx, Y(55.4)); g.closePath(); g.fill(); g.stroke(); g.lineWidth = .6; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(gx + d * gw * k / 4, Y(44.8)); g.lineTo(gx + d * gw * k / 4, Y(55.2)); g.stroke(); } g.lineWidth = Math.max(1.2, W / 380); });
    const r = Math.max(8, W * .0225);
    // golmani uvijek u boji koja se razlikuje od oba dresa
    if (!M.gk) { const rgb = h => /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(q => parseInt(h.slice(q, q + 2), 16)) : null, far = (x, y) => { const p = rgb(x), q = rgb(String(y)); return !p || !q || Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 170; }, ok = k => far(k, cols[0][0]) && far(k, cols[1][0]), g0 = ['#22c3a6', '#8e44ad', '#ff6a00', '#c9ced3'].find(ok) || '#22c3a6', g1 = ['#f2b705', '#ff6a00', '#c9ced3', '#8e44ad', '#111111'].find(k => ok(k) && k !== g0) || '#f2b705'; M.gk = [g0, g1]; }
    // trag lopte
    if (M.trail.length > 2) { g.lineCap = 'round'; for (let i = 1; i < M.trail.length; i++) { if (!M.trail[i][2]) continue; g.strokeStyle = `rgba(255,255,255,${i / M.trail.length * .45})`; g.lineWidth = r * .28; g.beginPath(); g.moveTo(X(M.trail[i - 1][0]), Y(M.trail[i - 1][1])); g.lineTo(X(M.trail[i][0]), Y(M.trail[i][1])); g.stroke(); } }
    // igraci, sortirani po y radi preklapanja
    const list = []; for (let s = 0; s < 2; s++) for (let i = 0; i < 11; i++) if (m.lu[s][i]) list.push([s, i]);
    list.sort((p, q) => M.P[p[0]][p[1]].y - M.P[q[0]][q[1]].y);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [s, i] of list) {
      const P = M.P[s][i], p = S.players[m.lu[s][i]], x = X(P.x), sp = Math.hypot(P.vx, P.vy), hop = cel && M.celeb.s === s && i ? Math.abs(Math.sin(M.t * 9 + i)) * r * .5 : 0, y = Y(P.y) - hop;
      const gkc = M.gk[s], c1 = i === 0 ? gkc : cols[s][0], c2 = i === 0 ? '#111' : cols[s][1];
      g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x + r * .15, Y(P.y) + r * .75, r * .9, r * .42, 0, 0, 7); g.fill();
      // noge u trku
      if (sp > 1.5) { const sw = Math.sin(M.t * 16 + P.ph) * r * .55; g.strokeStyle = '#1b1b1b'; g.lineWidth = r * .3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(P.face) * r * .2, y); g.lineTo(x - Math.cos(P.face) * r * .9 + Math.sin(P.face) * sw * .3, y - Math.sin(P.face) * r * .9 + sw); g.stroke(); }
      g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = c1; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      if (i && cols[s][2] === 'stripes') { g.fillStyle = c2; for (let k = -1; k <= 1; k++) g.fillRect(x + k * r * .7 - r * .16, y - r, r * .32, 2 * r); }
      if (i && cols[s][2] === 'halves') { g.fillStyle = c2; g.fillRect(x, y - r, r, 2 * r); }
      g.restore();
      const hold = M.holder && M.holder.s === s && M.holder.i === i;
      g.lineWidth = hold ? r * .3 : r * .18; g.strokeStyle = hold ? '#fff' : (APP.lum(c1) > .7 ? c2 : 'rgba(0,0,0,.55)'); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
      g.font = '700 ' + Math.round(r * 1.05) + 'px Barlow Condensed, Arial Narrow, sans-serif';
      const tc = APP.lum(c1) > .6 ? '#111' : '#fff'; if (i && cols[s][2] !== 'solid') { g.lineWidth = r * .22; g.strokeStyle = tc === '#fff' ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.7)'; g.strokeText(p.num || '', x, y + 1); }
      g.fillStyle = tc; g.fillText(p.num || '', x, y + 1);
      if (hold || (M.flight && M.flight.to && M.flight.to.s === s && M.flight.to.i === i)) { g.font = '600 ' + Math.round(r * .95) + 'px Barlow Condensed, Arial Narrow, sans-serif'; const nm = p.name.split(' ').slice(-1)[0]; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(nm, x, y - r * 1.75); g.fillStyle = '#fff'; g.fillText(nm, x, y - r * 1.75); }
      if (M.card && M.card.pid === p.id && M.t - M.card.t < 1.6) { g.fillStyle = M.card.c === 'r' ? '#d92b2b' : '#f5d000'; g.strokeStyle = '#111'; g.lineWidth = 1; g.fillRect(x + r * .7, y - r * 2.4, r * .8, r * 1.15); g.strokeRect(x + r * .7, y - r * 2.4, r * .8, r * 1.15); }
    }
    if (M.card && M.card.c === 'r' && M.t - M.card.t < 1.6 && !list.some(([s, i]) => m.lu[s][i] === M.card.pid)) { g.fillStyle = '#d92b2b'; g.fillRect(X(M.card.x), Y(M.card.y) - r * 2, r * .9, r * 1.3); }
    // lopta
    const b = M.ball, bs = r * .46 * (1 + b.h * .06);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(X(b.x) + b.h * 1.2, Y(b.y) + r * .3 + b.h * 1.5, bs, bs * .55, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(X(b.x), Y(b.y) - b.h * 2.2, bs, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = '#111'; g.stroke();
    if (M.sc && M.sc.off != null) { g.save(); g.setLineDash([r * .6, r * .5]); g.strokeStyle = '#ffd400'; g.lineWidth = Math.max(2, r * .16); g.beginPath(); g.moveTo(X(M.sc.off), Y(0)); g.lineTo(X(M.sc.off), Y(100)); g.stroke(); g.restore(); }
    // bakljada domacih navijaca
    if (M.pyro && M.t - M.pyro.t < M.pyro.d) { const e = M.t - M.pyro.t, D = M.pyro.d, env = Math.min(1, e / .5) * Math.min(1, (D - e) / 2); g.save();
      for (let k = 0; k < 18; k++) { const top = k % 3 !== 2, fx = W * (.05 + .9 * ((k * .618 + .13) % 1)), fy = top ? band * (.3 + .5 * ((k * .37) % 1)) : H - band * (.3 + .5 * ((k * .37) % 1)), fl = .72 + .28 * Math.sin(M.t * 26 + k * 1.7);
        for (let j = 0; j < 4; j++) { const q = (e * .3 + j / 4 + k * .11) % 1, sx = fx + Math.sin(k + j * 2.1 + e) * r * 1.1 + q * r * 2, sy = fy + (top ? 1 : -1) * q * band * 1.7, rad = r * (1 + q * 2.1); g.globalAlpha = env * (1 - q) * .24; g.fillStyle = j % 2 ? '#ddd0cb' : '#c7624f'; g.beginPath(); g.arc(sx, sy, rad, 0, 7); g.fill(); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; const R2 = r * 2.8 * fl, gr = g.createRadialGradient(fx, fy, 0, fx, fy, R2); gr.addColorStop(0, 'rgba(255,244,210,' + env + ')'); gr.addColorStop(.22, 'rgba(255,80,34,' + env * .95 + ')'); gr.addColorStop(1, 'rgba(255,30,10,0)'); g.fillStyle = gr; g.beginPath(); g.arc(fx, fy, R2, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
      g.restore(); }
    // naziv kljucne akcije
    if (M.cap && M.run && M.t - M.cap.t < 2.4) { const e = M.t - M.cap.t, al = Math.min(1, e * 6) * Math.min(1, (2.4 - e) * 3), tx = M.cap.txt.toUpperCase(), sub = club(M.cap.s).name; g.save(); g.globalAlpha = al; g.font = '700 ' + Math.round(r * 1.7) + 'px Barlow Condensed, Arial Narrow, sans-serif'; const tw = Math.max(g.measureText(tx).width, r * 9) + r * 3, bx = W / 2 - tw / 2, by = band + r * .8, bh = r * 3.5; g.fillStyle = 'rgba(8,14,26,.86)'; g.beginPath(); g.moveTo(bx + r * .7, by); g.lineTo(bx + tw, by); g.lineTo(bx + tw - r * .7, by + bh); g.lineTo(bx, by + bh); g.closePath(); g.fill(); g.fillStyle = '#f6c21c'; g.fillRect(bx + r * .35, by + bh - 3, tw - r * .7, 3); g.fillText(tx, W / 2, by + r * 1.25); g.font = '600 ' + Math.round(r * .95) + 'px Barlow Condensed, Arial Narrow, sans-serif'; g.fillStyle = '#c9d3df'; g.fillText(sub, W / 2, by + r * 2.6); g.restore(); }
    // premotavanje mirnih minuta
    if (M.run && M.sc && M.sc.mini) { g.save(); g.font = '700 ' + Math.round(r * 1.15) + 'px Barlow Condensed, Arial Narrow, sans-serif'; g.textAlign = 'right'; g.fillStyle = 'rgba(8,14,26,.7)'; g.fillRect(W - px - r * 5.6, band + r * .5, r * 5.2, r * 1.9); g.fillStyle = '#f6c21c'; g.fillText('▶▶ ' + G.fmtMin(m, m.min), W - px - r * .8, band + r * 1.5); g.restore(); }
    if (M.cutT != null && M.t - M.cutT < .32) { g.fillStyle = 'rgba(6,10,18,' + ((1 - (M.t - M.cutT) / .32) * .8).toFixed(3) + ')'; g.fillRect(0, band, W, H - 2 * band); }
    // poruke na terenu
    if (M.note && M.t - M.note.t < 1.5) { const al = 1 - (M.t - M.note.t) / 1.5; g.globalAlpha = Math.min(1, al * 2); g.font = '700 ' + Math.round(r * (M.note.big ? 2.6 : 1.5)) + 'px Barlow Condensed, Arial Narrow, sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.65)'; const nx = clamp(X(M.note.x), W * .16, W * .84), ny = Y(M.note.y) - r * 3 - (1 - al) * r * 2; g.strokeText(M.note.txt, nx, ny); g.fillStyle = '#fff'; g.fillText(M.note.txt, nx, ny); g.globalAlpha = 1; }
    if (cel) { const t = (M.t - M.celeb.t) / 2.6, sc = 1 + Math.sin(Math.min(1, t * 4) * Math.PI / 2) * .35; g.save(); g.globalAlpha = t > .8 ? (1 - t) * 5 : 1; g.fillStyle = 'rgba(8,18,36,.62)'; g.fillRect(0, H * .34, W, H * .32); g.font = '700 ' + Math.round(H * .15 * sc) + 'px Barlow Condensed, Arial Narrow, sans-serif'; g.fillStyle = '#f6c21c'; g.fillText('GOL!', W / 2, H * .47); g.font = '600 ' + Math.round(H * .055) + 'px Barlow Condensed, Arial Narrow, sans-serif'; g.fillStyle = '#fff'; g.fillText(M.celeb.who + ' · ' + club(M.celeb.s).name, W / 2, H * .6); g.restore(); }
    if (!M.run && !m.done && m.min > 0) { g.fillStyle = 'rgba(8,18,36,.5)'; g.fillRect(0, H * .43, W, H * .14); g.font = '700 ' + Math.round(H * .07) + 'px Barlow Condensed, Arial Narrow, sans-serif'; g.fillStyle = '#fff'; g.fillText(m.min === 45 ? 'POLUVRIJEME' : 'PAUZA', W / 2, H * .5); }
  }

  const MA = {
    mview(d) { M.view3 = d.v; if (APP.stadiumView(d.v) === false) APP.toast('Ovaj pogled nije dostupan.'); }, mnight() { M.night = !M.night; APP.stadiumSetNight(M.night); },
    mintro() { endIntro(false); },
    mspeedc() { M.mode = (M.mode + 1) % MODES.length; head(); },
    mcamc() { let i = CAMS.findIndex(x => x[0] === (M.tab === '2d' ? '2d' : (M.view3 || 'tv'))); const k = CAMS[(i + 1) % CAMS.length][0]; if (k === '2d') return MA.mtab({ v: '2d' }); M.view3 = k; if (M.tab !== '3d') MA.mtab({ v: '3d' }); else if (APP.stadiumView(k) === false) return MA.mcamc(); head(); },
    mtab(d) { if (M.intro) endIntro(false); if (M.tab === '3d' && d.v !== '3d' && APP.disposeStadium) APP.disposeStadium(); M.ovKey = null; M.tab = d.v; if (d.v === 'izm') M.run = false; M.sel = null; body(); head(); },
    mrun() { M.run = !M.run; if (M.run && M.tab === 'izm') { M.tab = '2d'; body(); } if (M.run && M.m.min === 0 && !M.sc) { M.acc = 1e9; } head(); },
    mspeed(d) { M.speed = +d.v; head(); },
    mskip() { M.run = false; M.m.auto = true; M.pendingScore = false; M.sc = null; M.flight = null; let g = 0; while (!M.m.done && g++ < 200) { G.step(APP.S, M.m); M.m.half = false; } M.goals = M.m.sc[0] + M.m.sc[1]; body(); head(); },
    msel(d) { M.sel = M.sel === +d.i ? null : +d.i; body(); },
    msub(d) { const m = M.m; if (M.sel == null) return APP.toast('Prvo izaberi igrača na terenu.'); if (m.subs[m.user] >= 5) return APP.toast('Iskorišteno je svih 5 izmjena.'); G.doSub(APP.S, m, m.user, M.sel, d.id); M.sel = null; body(); },
    mend() {
      const S = APP.S, wk = S.cal[S.week], m = M.m; cancelAnimationFrame(M.raf); M = null; APP.UI.match = null;
      G.playWeek(S, m); APP.UI.rd = null; APP.UI.view = 'home'; APP.UI.drawer = false; APP.UI.modal = { t: 'results', wk }; APP.save(); APP.render(); window.scrollTo(0, 0);
    }
  };
  document.addEventListener('keydown', e => { if (!M || e.target.matches('input,textarea,select')) return; if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (M.intro) endIntro(false); else if (!M.m.done) MA.mrun(); } else if (e.key === '+' || e.key === '=') MA.mspeedc(); }, true);
  APP.MA = MA; APP.startMatch = startMatch; APP.matchRefresh = () => { if (M) body(); };
})();
