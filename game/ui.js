// Prikaz igre: meni, ekrani, karijera (ugovor, uprava, pripreme, kraj sezone), sastav, taktika, transferi, klub, editor, cuvanje.
(function () {
  const G = window.G;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IMG = {};
  const UI = { view: 'home', tab: { trans: 'trziste', tact: 'postava', fix: 'moj' }, sel: null, modal: null, rd: null, posF: '', edClub: null, match: null, drawer: false, step: 1, pick: null };
  let S = null, PRE = null, uid = 0;
  const DESK = /Electron/i.test(navigator.userAgent);
  let SAVES = [], SLOT = null, DB = { clubs: {} }, ADMIN = false;
  const ADMIN_USER = 'ensar.selimovic', ADMIN_PASS = 'bihliga';
  const DB_ID = ['name', 'short', 'stadium', 'city', 'c1', 'c2', 'pat', 'nick', 'founded', 'a1', 'a2', 'seat', 'scen'], DB_LAY = ['stands', 'roof', 'track', 'bowl', 'corners', 'cx', 'sx'];
  const clone = o => JSON.parse(JSON.stringify(o));
  // baza kluba koju je uredio admin: primjenjuje se na nove karijere (sve) i na postojece (identitet i okolina)
  function applyDB(g, full) { for (const id in DB.clubs) { const c = g.clubs[id], b = DB.clubs[id]; if (!c || !b) continue; for (const k of DB_ID.concat(full ? DB_LAY : [])) if (b[k] != null) c[k] = clone(b[k]); c.cap = G.capOf(c); } return g; }
  function dbPut(cid) { const c = S && S.clubs[cid]; if (!c) return; const b = {}; for (const k of DB_ID.concat(DB_LAY)) if (c[k] != null) b[k] = clone(c[k]); DB.clubs[cid] = b; Store.set('db', clone(DB)); }
  const ctx = () => S || PRE || (PRE = applyDB(G.newGame('zri'), true));

  const Store = {
    db: null, mem: new Map(),
    open() { return new Promise(res => { const t = setTimeout(res, 2500); try { const r = indexedDB.open('bih-manager', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { this.db = r.result; clearTimeout(t); res(); }; r.onerror = () => { clearTimeout(t); res(); }; } catch (e) { clearTimeout(t); res(); } }); },
    get(k) { return new Promise(res => { if (!this.db) return res(this.mem.get(k)); try { const q = this.db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); } catch (e) { res(undefined); } }); },
    set(k, v) { this.mem.set(k, v); if (!this.db) return; try { this.db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) { } },
    del(k) { this.mem.delete(k); if (!this.db) return; try { this.db.transaction('kv', 'readwrite').objectStore('kv').delete(k); } catch (e) { } },
    keys() { return new Promise(res => { if (!this.db) return res([...this.mem.keys()]); try { const q = this.db.transaction('kv').objectStore('kv').getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); } catch (e) { res([]); } }); }
  };
  let saveT = null;
  function flush() { clearTimeout(saveT); if (!S) return; if (ADMIN && (UI.view === 'editor' || UI.view === 'builder')) dbPut(UI.edClub || S.user); if (!SLOT) return; Store.set('save:' + SLOT, clone(S)); const c = S.clubs[S.user], m = { id: SLOT, cid: S.user, club: c.name, mgr: (S.mgr && S.mgr.name) || '', season: S.season, t: Date.now() }; SAVES = [m].concat(SAVES.filter(x => x.id !== SLOT)); Store.set('saves', clone(SAVES)); }
  function save() { clearTimeout(saveT); saveT = setTimeout(flush, 250); }
  function toast(msg) { const t = $('#toast'); t.innerHTML = '<div class="toast" role="status">' + esc(msg) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(() => t.innerHTML = '', 3600); }

  const lum = h => { const n = parseInt(h.slice(1), 16); return (.299 * (n >> 16 & 255) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
  const SHAPES = ['M5 3h30v20c0 8-7 12-15 15C12 35 5 31 5 23z', 'M20 2a18 18 0 1 0 .01 0z', 'M20 2l15 6v14c0 9-8 13-15 16C12 35 5 31 5 22V8z', 'M6 4h28l-2 24-12 10L8 28z'];
  function crest(cid, size) {
    const c = ctx().clubs[cid]; size = size || 40;
    if (IMG['crest:' + cid]) return `<img class="crest" src="${IMG['crest:' + cid]}" width="${size}" height="${size}" alt="">`;
    const tc = lum(c.c1) > .6 ? '#111' : '#fff', sh = SHAPES[(cid.charCodeAt(0) + cid.charCodeAt(2)) % 4], id = 'cr' + (++uid);
    const pat = c.pat === 'stripes' ? [9, 17, 25].map(x => `<rect x="${x}" y="0" width="4" height="40" fill="${esc(c.c2)}" opacity=".85"/>`).join('') : c.pat === 'halves' ? `<rect x="20" y="0" width="20" height="40" fill="${esc(c.c2)}"/>` : `<rect x="0" y="25" width="40" height="3.5" fill="${esc(c.c2)}"/>`;
    return `<svg class="crest" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><defs><clipPath id="${id}"><path d="${sh}"/></clipPath></defs><path d="${sh}" fill="${esc(c.c1)}"/><g clip-path="url(#${id})">${pat}<rect x="0" y="11" width="40" height="12" fill="${esc(c.c1)}"/></g><path d="${sh}" fill="none" stroke="${lum(c.c1) > .6 || lum(c.c2) < .2 ? esc(c.c2) : '#0b1220'}" stroke-width="2"/><text x="20" y="21" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="11" fill="${tc}">${esc(c.short)}</text>${c.founded && size >= 44 ? `<text x="20" y="32.5" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="600" font-size="5" fill="${lum(c.pat === 'solid' ? c.c1 : c.c2) > .6 ? '#111' : '#fff'}">${c.founded}</text>` : ''}</svg>`;
  }
  const spK = (c, k1) => { const sp = c.spon && c.spon.shirt; if (!sp) return ''; const im = IMG['spon:' + sp.name]; return im ? `<image href="${im}" x="13.5" y="18" width="13" height="6.5" preserveAspectRatio="xMidYMid meet"/>` : `<rect x="13" y="19" width="14" height="4.6" fill="${lum(k1) > .6 ? 'rgba(0,0,0,.82)' : 'rgba(255,255,255,.92)'}"/><text x="20" y="22.5" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="700" font-size="3.3" textLength="${Math.min(12.5, sp.name.length * 1.5)}" lengthAdjust="spacingAndGlyphs" fill="${lum(k1) > .6 ? '#fff' : '#111'}">${esc(sp.name.toUpperCase())}</text>`; };
  const edge0 = k => lum(k) > .6 ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.35)';
  function kit(cid, size, away) {
    const c = ctx().clubs[cid]; size = size || 56;
    if (away && IMG['kit2:' + cid]) return `<img class="crest" src="${IMG['kit2:' + cid]}" width="${size}" height="${size}" alt="">`;
    if (!away && IMG['kit:' + cid]) return `<img class="crest" src="${IMG['kit:' + cid]}" width="${size}" height="${size}" alt="">`;
    const k1 = away ? c.a1 : c.c1, k2 = away ? c.a2 : c.c2, pat = away ? 'solid' : c.pat, id = 'k' + (++uid);
    const body = 'M12 3l8 3 8-3 9 6-4 7-4-2v19H11V14l-4 2-4-7z', shorts = 'M11.5 35h17l1.5 12h-7.5l-2.5-7-2.5 7H10z';
    let fill = '';
    if (pat === 'stripes') fill = [14, 20, 26].map(x => `<rect x="${x - 1.5}" y="3" width="3" height="31" fill="${esc(k2)}"/>`).join('');
    if (pat === 'halves') fill = `<rect x="20" y="0" width="20" height="40" fill="${esc(k2)}"/>`;
    const edge = lum(k1) > .6 ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.3)', sc = pat === 'solid' ? k1 : k2;
    return `<svg class="crest" width="${size}" height="${Math.round(size * 1.25)}" viewBox="0 0 40 50" aria-hidden="true"><defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs><path d="${body}" fill="${esc(k1)}"/><g clip-path="url(#${id})">${fill}<path d="M15 4l5 4 5-4v-2H15z" fill="${esc(k2)}"/><rect x="3" y="12.5" width="6" height="2" fill="${esc(k2)}" transform="rotate(-28 6 13)"/><rect x="31" y="12.5" width="6" height="2" fill="${esc(k2)}" transform="rotate(28 34 13)"/></g>${IMG['crest:' + cid] ? `<image href="${IMG['crest:' + cid]}" x="22.2" y="10.5" width="6.6" height="6.6" preserveAspectRatio="xMidYMid meet"/>` : `<path d="M23 11h5v3.4c0 1.6-1.2 2.4-2.5 3-1.3-.6-2.5-1.4-2.5-3z" fill="${esc(lum(k1) > .6 ? (lum(k2) > .6 ? '#0b1220' : k2) : (lum(k2) > .6 ? k2 : '#fff'))}" stroke="${edge0(k1)}" stroke-width=".4"/>`}${spK(c, k1)}<path d="${body}" fill="none" stroke="${edge}" stroke-width="1"/><path d="${shorts}" fill="${esc(sc)}" stroke="${edge}" stroke-width="1"/><rect x="11.5" y="35" width="17" height="1.6" fill="${esc(pat === 'solid' ? k2 : k1)}"/></svg>`;
  }
  const fitbar = p => `<span class="bar" title="Kondicija ${Math.round(p.fit)}"><i class="${p.fit < 60 ? 'vlo' : p.fit < 78 ? 'lo' : ''}" style="width:${Math.round(p.fit)}%"></i></span>`;
  const me = () => S.clubs[S.user];
  const stat = p => (ctx().clubs[p.club] && ctx().clubs[p.club].capt === p.id ? `<em class="mut">(K)</em>` : '') + (p.inj ? `<em class="bad">POV ${p.inj}s</em>` : '') + (p.susp ? `<em class="bad">SUS</em>` : '') + (p.listed ? `<em class="mut">TL</em>` : '');
  function prow(p, o) {
    o = o || {};
    return `<div class="prow ${UI.sel === p.id ? 'sel' : ''}" data-a="${o.act || 'pinfo'}" data-id="${p.id}" ${o.i != null ? `data-i="${o.i}"` : ''} tabindex="0"><span class="tag">${o.tag || p.role}</span><span class="num">${p.num || ''}</span><span class="nm">${esc(p.name)}${stat(p)}${o.sub ? `<br><span class="mut sm" style="font-weight:400">${o.sub}</span>` : ''}</span><span class="ov">${G.ovr(p)}</span>${o.extra != null ? `<span class="x">${o.extra}</span>` : fitbar(p)}${o.noinfo ? '<span></span>' : `<button class="ib" data-a="pinfo" data-id="${p.id}" aria-label="Detalji igrača">i</button>`}</div>`;
  }
  const phdr = x => `<div class="prow hdr"><span>Poz</span><span>Br</span><span>Igrač</span><span>Ocj</span><span style="text-align:right">${x || 'Kond'}</span><span></span></div>`;
  const tabs = (key, list) => `<div class="tabs">${list.map(([k, n]) => `<button class="${UI.tab[key] === k ? 'on' : ''}" data-a="tab" data-k="${key}" data-v="${k}">${n}</button>`).join('')}</div>`;
  const seasonTxt = s => (s || S.season) + '/' + String(((s || S.season) + 1) % 100).padStart(2, '0');
  const short = n => (n < 0 ? '-' : '') + (Math.abs(n) >= 1e6 ? (Math.abs(n) / 1e6).toFixed(1) + 'M' : Math.round(Math.abs(n) / 1000) + 'k');
  const num = n => Math.round(n).toLocaleString('de-DE');
  const wkName = w => w.type === 'L' ? w.rd + '. kolo Premijer lige' : w.name;
  const expOf = (list, id) => { const rk = list.slice().sort((a, b) => b.rep - a.rep).findIndex(c => c.id === id); return rk <= 1 ? 'osvajanje titule' : rk <= 3 ? 'plasman među prva četiri' : rk <= 6 ? 'sredina tabele' : 'opstanak u ligi'; };

  // ---------- pocetak i karijera ----------
  function startView() {
    const St = ctx(), L = G.league(St).sort((a, b) => b.rep - a.rep);
    if (UI.club) return `<div class="start">${clubPage(St, UI.club, true)}</div>`;
    if (!UI.pickClub) { const last = SAVES[0], dt = t => { const d = new Date(t); return d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear() + '.'; };
      let body;
      if (UI.ts === 'saves') body = `<div class="tpanel"><h2>Sačuvane karijere</h2>${SAVES.length ? SAVES.map(x => `<div class="srow">${ctx().clubs[x.cid] ? crest(x.cid, 44) : ''}<div><b>${esc(x.club)}</b><div class="mut sm">${esc(x.mgr || 'Menadžer')} · sezona ${seasonTxt(x.season)} · ${dt(x.t)}</div></div><button class="pri" data-a="loadSlot" data-v="${x.id}">Učitaj</button><button data-a="delSlot" data-v="${x.id}" class="${UI.delAsk === x.id ? 'cant' : ''}">${UI.delAsk === x.id ? 'Potvrdi' : 'Obriši'}</button></div>`).join('') : '<p class="mut">Nema sačuvanih karijera.</p>'}<button data-a="ts" data-v="">Nazad</button></div>`;
      else if (UI.ts === 'login') body = `<div class="tpanel"><h2>Admin prijava</h2><label>Korisničko ime<input type="text" id="ad-user" autocomplete="off" value="${ADMIN_USER}"></label><label>Lozinka<input type="password" id="ad-pass" autocomplete="off"></label><div class="g2"><button data-a="ts" data-v="">Nazad</button><button class="pri" data-a="login">Prijava</button></div><p class="mut sm" style="margin:0">Admin uređuje klubove, stadione i okolinu. Izmjene se čuvaju u bazi i važe za sve karijere na ovom računaru.</p></div>`;
      else { const it = (a, v, ico, t, d, pri) => `<button class="t2i${pri ? ' pri2' : ''}" data-a="${a}" ${v != null ? `data-v="${v}"` : ''}>${ic(ico, 26)}<span><b>${t}</b><small>${d}</small></span></button>`;
        body = `<nav class="t2menu">${last ? it('loadSlot', last.id, 'play', 'Nastavi', esc(last.club) + ' · sezona ' + seasonTxt(last.season), true) : ''}${it('pickClub', null, 'newg', 'Nova karijera', 'Izaberi klub i preuzmi ga', !last)}${SAVES.length ? it('ts', 'saves', 'fixtures', 'Učitaj karijeru', SAVES.length + (SAVES.length === 1 ? ' sačuvana karijera' : ' sačuvane karijere')) : ''}${ADMIN ? it('adminDb', null, 'builder', 'Graditelj stadiona', 'Stadioni, okolina, navijači, grbovi') : ''}${DESK ? it('quit', null, 'quit', 'Izlaz', 'Zatvori igru') : ''}</nav>`; }
      const side = !UI.ts && last && ctx().clubs[last.cid] ? `<aside class="t2card"><div class="kick">Zadnja karijera</div>${crest(last.cid, 120)}<h2>${esc(last.club)}</h2><p>${esc(last.mgr || 'Menadžer')}</p><p class="mut">Sezona ${seasonTxt(last.season)} · ${dt(last.t)}</p><button class="pri" data-a="loadSlot" data-v="${last.id}">Nastavi karijeru</button></aside>` : '';
      return `<canvas id="st3d" class="bg3d"></canvas><div class="title t2"><div class="t2col"><header><div class="kick">Sezona 2026/27</div><h1>Premijer <span>manager</span> BiH</h1></header>${body}<footer class="t2foot"><label class="t2l"><input type="file" accept=".json,application/json" data-c="pack" style="position:absolute;opacity:0;width:1px;height:1px">Uvezi paket podataka</label>${ADMIN ? `<button class="t2l" data-a="logout">Odjava admina</button>` : `<button class="t2l" data-a="ts" data-v="login">Admin prijava</button>`}<span class="thint">↑ ↓ Enter${DESK ? ' · F11 prozor' : ''}${window.BUILD ? ' · verzija ' + window.BUILD : ''}</span></footer></div>${side}</div>`; }
    return `<div class="start"><div class="hd"><h2>Izaberi klub</h2><button data-a="pickClub">Nazad</button></div><p class="mut" style="margin:0">Otvori klub da vidiš dresove, sastav, finansije i stadion, pa prihvati ponudu.</p>
    <div class="card flush">${L.map(c => `<button class="crow" data-a="club" data-id="${c.id}">${crest(c.id, 48)}<span><b>${esc(c.name)}</b><br><span class="mut sm">${esc(c.stadium)} · cilj: ${expOf(L, c.id)}</span></span>${kit(c.id, 30)}</button>`).join('')}</div>
    <p class="mut sm" style="margin:0">Imena igrača su iz stvarnih rostera. Ocjene, godine i vrijednosti su generisane i mijenjaju se u editoru.</p></div>`;
  }
  const RORD = ['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST'];
  function clubPage(St, cid, start) {
    const c = St.clubs[cid], sq = G.squad(St, cid).sort((a, b) => RORD.indexOf(a.role) - RORD.indexOf(b.role) || G.ovr(b) - G.ovr(a)), lu = c.lineup.map(id => St.players[id]).filter(Boolean);
    const val = sq.reduce((a, p) => a + G.value(p), 0), avg = lu.reduce((a, p) => a + G.ovr(p), 0) / Math.max(1, lu.length), tb = G.tableSorted(St), pos = tb.findIndex(r => r.id === cid) + 1, L = G.league(St);
    const photo = IMG['stad:' + cid], mine = S && cid === S.user;
    return `<div class="card"><div class="hd"><div>${crest(cid, 84)}</div><div style="display:flex;gap:14px;text-align:center"><div>${kit(cid, 54)}<div class="mut sm">Domaći</div></div><div>${kit(cid, 54, true)}<div class="mut sm">Gostujući</div></div></div></div>
      <h2>${esc(c.name)}</h2><div class="mut">${[c.nick ? '"' + esc(c.nick) + '"' : '', c.founded ? 'osnovan ' + c.founded + '.' : '', esc(c.city)].filter(Boolean).join(' · ')}</div>
      <div style="display:flex;height:10px;border-radius:2px;overflow:hidden;border:1px solid var(--line)"><i style="flex:3;background:${esc(c.c1)}"></i><i style="flex:1;background:${esc(c.c2)}"></i></div>
      <div class="g3"><div class="fact"><b>${c.rep}</b><span>snaga kluba</span></div><div class="fact"><b>${avg.toFixed(1)}</b><span>prosjek prvih 11</span></div><div class="fact"><b>${short(val)}</b><span>vrijednost rostera KM</span></div></div>
      ${start ? `<div class="g2"><button data-a="club" data-id="">Nazad</button><button class="pri" data-a="newgame" data-id="${cid}">Preuzmi klub</button></div>` : ''}</div>
    <div class="card"><h3>Stadion</h3><div class="hd"><b style="font:700 20px var(--disp);text-transform:uppercase">${esc(c.stadium)}</b><span class="mut sm">${num(G.capOf(c))} mjesta</span></div>
      ${UI.club3d ? `<canvas id="st3d"></canvas><div class="vbtn">${[['zrak', 'Iz zraka'], ['tribina', 'S tribine'], ['teren', 'S terena'], ['gol', 'Iza gola'], ['vani', 'Izvana']].map(([k, n]) => `<button data-a="sview" data-v="${k}">${n}</button>`).join('')}<button data-a="snight">Dan / noć</button></div>` : (photo ? `<img src="${photo}" alt="" style="width:100%;border-radius:3px;display:block">` : '') + `<button data-a="club3d">Prikaži stadion u 3D</button>`}
      <table>${Object.keys(G.STANDS).filter(k => c.stands[k] > 0).map(k => `<tr><td class="l">Tribina ${G.STANDS[k]}</td><td class="mut sm">${c.roof[k] ? 'natkrivena' : 'otvorena'}</td><td><b>${num(c.stands[k])}</b></td></tr>`).join('')}</table>
      <p class="mut sm" style="margin:0">${[c.track ? 'Atletska staza oko terena.' : 'Tribine uz sam teren.', c.fac.reflektori ? 'Reflektori.' : 'Bez reflektora.', c.fac.grijanje ? 'Grijanje terena.' : ''].filter(Boolean).join(' ')}</p></div>
    <div class="card"><h3>Finansije</h3><div class="kv"><span>Stanje računa</span><b>${G.fmt(c.money)}</b><span>Plate sedmično</span><b>${G.fmt(G.wagesOf(St, c))}</b><span>Sponzori i TV sedmično</span><b>${G.fmt(G.sponsorWeek(c))}</b><span>Cijena karte</span><b>${c.ticket} KM</b><span>Očekivana posjeta</span><b>${num(Math.min(G.demand(St, c), G.capOf(c)))}</b><span>Cilj uprave</span><b>${c.tier === 1 ? expOf(L, cid) : 'povratak u ligu'}</b>${pos ? `<span>Trenutno mjesto</span><b>${pos}.</b>` : ''}</div></div>
    <div class="card flush"><div class="sect">Sastav (${sq.length} igrača, formacija ${c.tactics.form})</div>${phdr('God.')}${sq.map(p => prow(p, { extra: p.age, noinfo: start, act: start ? 'noop' : 'pinfo', sub: (c.lineup.includes(p.id) ? 'prvih 11 · ' : '') + esc(p.nat) + ' · ' + short(G.value(p)) + ' KM' })).join('')}</div>
    ${start ? `<button class="pri" data-a="newgame" data-id="${cid}">Preuzmi ${esc(c.name)}</button>` : `<div class="g2"><button data-a="nav" data-v="clubs">Svi klubovi</button>${mine ? `<button data-a="nav" data-v="editor">Uredi klub</button>` : `<button data-a="edit" data-id="${cid}">Uredi klub</button>`}</div>`}`;
  }
  const clubsView = () => { const tb = G.tableSorted(S); return `<div class="card flush">${tb.map((r, i) => { const c = S.clubs[r.id]; return `<button class="crow" data-a="club" data-id="${c.id}">${crest(c.id, 48)}<span><b>${esc(c.name)}</b><br><span class="mut sm">${i + 1}. mjesto · ${esc(c.stadium)}</span></span>${kit(c.id, 30)}</button>`; }).join('')}</div><h3>Niži rang (Kup)</h3><div class="card flush">${Object.values(S.clubs).filter(c => c.tier !== 1).map(c => `<button class="crow" data-a="club" data-id="${c.id}">${crest(c.id, 40)}<span><b>${esc(c.name)}</b><br><span class="mut sm">${esc(c.stadium)}</span></span><span></span></button>`).join('')}</div>`; };
  function introView() {
    const c = me(), sq = G.squad(S, c.id), best = sq.slice().sort((a, b) => G.ovr(b) - G.ovr(a))[0], wages = G.wagesOf(S, c);
    let body;
    if (UI.step === 1) body = `<div class="step">Korak 1 od 3 · Ugovor</div><div class="hd">${crest(c.id, 72)}${kit(c.id, 72)}</div><h2>${esc(c.name)} ti nudi ugovor</h2>
      <div class="kv"><span>Stadion</span><b>${esc(c.stadium)} (${num(G.capOf(c))})</b><span>Cilj uprave</span><b>${S.board.txt}</b><span>Trajanje</span><b>do kraja sezone ${seasonTxt()}</b><span>Roster</span><b>${sq.length} igrača, prosjek ${(sq.reduce((a, p) => a + p.age, 0) / sq.length).toFixed(1)} god.</b><span>Najbolji igrač</span><b>${esc(best.name)} (${G.ovr(best)})</b></div>
      <label>Tvoje ime i prezime<input type="text" id="mgr-name" maxlength="40" value="${esc(S.mgr.name === 'Menadžer' ? '' : S.mgr.name)}" placeholder="Ime menadžera"></label>
      <div class="g2"><button data-a="backStart">Nazad</button><button class="pri" data-a="intro" data-v="2">Potpiši ugovor</button></div>`;
    if (UI.step === 2) body = `<div class="step">Korak 2 od 3 · Budžet sezone</div><h2>Raspodjela budžeta</h2><p class="mut" style="margin:0">Uprava ti daje novac za odštete i sedmični okvir za plate. Možeš prebaciti dio s jedne strane na drugu.</p>
      <div class="g2"><div class="fact"><b>${short(c.tbudget)} KM</b><span>transfer budžet</span></div><div class="fact"><b>${num(c.wbudget)} KM</b><span>plate sedmično (troši se ${num(wages)})</span></div></div>
      <div class="g2"><button data-a="shift" data-v="-1">Više za transfere</button><button data-a="shift" data-v="1">Više za plate</button></div>
      <div class="kv"><span>Stanje računa</span><b>${G.fmt(c.money)}</b><span>Slobodno za stadion i objekte</span><b>${G.fmt(c.money - c.tbudget)}</b></div>
      <div class="g2"><button data-a="intro" data-v="1" ${S.mgr.hist.length || S.season > 2026 || S.week > 0 ? 'disabled' : ''}>Nazad</button><button class="pri" data-a="intro" data-v="3">Dalje</button></div>`;
    if (UI.step === 3) { const fr = S.cal.filter(w => w.type === 'F'), first = S.cal.find(w => w.type === 'L'), fm = first.matches.find(f => f.h === c.id || f.a === c.id);
      body = `<div class="step">Korak 3 od 3 · Pripreme</div><h2>Plan do početka lige</h2><p class="mut" style="margin:0">Tri pripremne utakmice služe za uigravanje sastava i taktike. Ljetni prelazni rok je otvoren do 6. kola.</p>
      <table>${fr.map((w, i) => { const f = w.matches[0], o = S.clubs[f.h === c.id ? f.a : f.h]; return `<tr><td class="l mut sm">${G.dateOf(S, i)}</td><td class="l">${esc(o.name)}</td><td>${f.h === c.id ? 'kući' : 'u gostima'}</td></tr>`; }).join('')}<tr class="me"><td class="l sm">${G.dateOf(S, S.cal.indexOf(first))}</td><td class="l">1. kolo: ${esc(S.clubs[fm.h === c.id ? fm.a : fm.h].name)}</td><td>${fm.h === c.id ? 'kući' : 'u gostima'}</td></tr></table>
      <div class="g2"><button data-a="intro" data-v="2">Nazad</button><button class="pri" data-a="introDone">Počni pripreme</button></div>`; }
    return `<div class="start narrow"><div class="card">${body}</div></div>`;
  }
  function summaryView() {
    const m = S.summary;
    return `<div class="start narrow"><div class="card"><div class="step">Kraj sezone ${seasonTxt(m.season)}</div><h2>${esc(m.club)}: ${m.pos}. mjesto</h2>
    <p style="margin:0" class="${m.ok ? 'good' : 'bad'}">Cilj uprave je bio ${m.txt}. ${m.ok ? 'Cilj je ispunjen i uprava je zadovoljna.' : 'Cilj nije ispunjen.'}</p>
    <div class="kv"><span>Prvak</span><b>${esc(m.champ)}</b><span>Osvajač Kupa</span><b>${esc(m.cup)}</b><span>Najbolji strijelac lige</span><b>${esc(m.top)}</b><span>Tvoj igrač sezone</span><b>${esc(m.best)}</b><span>Nagrade</span><b>${G.fmt(m.prize)}</b><span>Ispali</span><b>${esc(m.down.join(', '))}</b><span>Ušli u ligu</span><b>${esc((m.ups || []).join(', '))}</b></div>
    <table><tr><th>#</th><th class="l">Klub</th><th>Bod</th></tr>${m.table.map((r, i) => `<tr class="${r[2] ? 'me' : ''}"><td>${i + 1}</td><td class="l">${esc(r[0])}</td><td><b>${r[1]}</b></td></tr>`).join('')}</table>
    <button class="pri" data-a="sumDone">${m.sacked ? 'Dalje' : 'Nova sezona: budžet i pripreme'}</button></div></div>`;
  }
  function sackedView() { return `<div class="start narrow"><div class="card"><h2>Smijenjen si</h2><p style="margin:0">${esc(S.sackMsg || 'Uprava je raskinula ugovor.')} Izaberi novu ponudu.</p></div><div class="card flush">${G.league(S).filter(c => c.id !== S.user).map(c => `<button class="crow" data-a="take" data-id="${c.id}">${crest(c.id, 44)}<span><b>${esc(c.name)}</b><br><span class="mut sm">${esc(c.stadium)} · cilj: ${expOf(G.league(S), c.id)}</span></span><span class="mut sm">Snaga ${c.rep}</span></button>`).join('')}</div></div>`; }

  // ---------- okvir: meni ----------
  const IC = {
    quit: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9', builder: 'M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6', home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z', myclub: 'M5 3h14v9c0 5-4 7.5-7 9-3-1.5-7-4-7-9z', board: 'M3 8h18v12H3zM9 8V5h6v3M3 13h18', finance: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 15c.6 1 1.7 1.5 3 1.5 1.7 0 3-.9 3-2.2 0-3-6-1.6-6-4.6 0-1.3 1.3-2.2 3-2.2 1.3 0 2.300.5 2.900 1.500M12 5.500v13',
    stadium: 'M2 9c0-2.500 4.500-4 10-4s10 1.500 10 4v7c0 2.500-4.500 4-10 4S2 18.500 2 16zM2 9c0 2.500 4.500 4 10 4s10-1.500 10-4M7 12.500v7M17 12.500v7', squad: 'M8 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM1.500 20c0-3.500 3-6 6.500-6s6.500 2.500 6.500 6M16.500 11a3 3 0 1 0 0-6M18 14.300c2.600.6 4.500 2.700 4.500 5.700', tactics: 'M3 4h18v16H3zM12 4v16M12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM3 9h3v6H3M21 9h-3v6h3',
    training: 'M6 7v10M3 9.500v5M18 7v10M21 9.500v5M6 12h12', youth: 'M12 3l2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100-4.400-4.300 6.100-.9z', trans: 'M4 8h13l-3.500-3.500M20 16H7l3.500 3.500', table: 'M4 5h16M4 10h16M4 15h16M4 20h10', clubs: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', fixtures: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', stats: 'M5 20V11M12 20V4M19 20v-6', cup: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.500 4.500 3.500 4.500M17 6h3c0 3-1.500 4.500-3.500 4.500M12 14v4M8 20h8', hist: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.500 2', editor: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM14 6.500l3.500 3.500', menu: 'M4 6h16M4 12h16M4 18h16', sponsors: 'M3 12l9-9h8v8l-9 9zM15.5 8.5h.01', trophies: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.5 4.5 3.5 4.5M17 6h3c0 3-1.5 4.5-3.5 4.5M12 14v4M8 20h8', assets: 'M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M15 9.5h.01', play: 'M7 4l13 8-13 8z', newg: 'M12 5v14M5 12h14'
  };
  const ic = (k, sz) => `<svg class="ic" width="${sz || 20}" height="${sz || 20}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${(IC[k] || IC.home).replace(/(\d)00(?=[^\d]|$)/g, '$1')}"/></svg>`;
  const MENU = [['Klub', [['home', 'Početna'], ['myclub', 'Pregled kluba'], ['board', 'Uprava i karijera'], ['finance', 'Finansije'], ['sponsors', 'Sponzori'], ['stadium', 'Stadion'], ['trophies', 'Kabinet trofeja']]], ['Tim', [['squad', 'Sastav'], ['tactics', 'Taktika'], ['training', 'Trening'], ['youth', 'Omladinci']]], ['Transferi', [['trans', 'Transfer centar']]], ['Takmičenja', [['table', 'Tabela'], ['clubs', 'Klubovi'], ['fixtures', 'Raspored'], ['stats', 'Statistika'], ['cup', 'Kup BiH'], ['hist', 'Historija']]], ['Igra', [['assets', 'Baza slika'], ['editor', 'Editor baze'], ['builder', 'Graditelj stadiona']]]];
  const TITLE = { club: 'Klub' }; MENU.forEach(g => g[1].forEach(([k, n]) => TITLE[k] = n));
  function sideBar() {
    const c = me();
    return `<aside class="side ${UI.drawer ? 'open' : ''}"><div class="club">${crest(c.id, 44)}<div><b>${esc(c.name)}</b><span>${esc(S.mgr.name)} · ${seasonTxt()}</span></div></div>
    <nav class="sgn">${MENU.map(([g, it]) => [g, it.filter(([k]) => ADMIN || (k !== 'editor' && k !== 'builder'))]).map(([g, items]) => { const act = k => UI.view === k || (k === 'myclub' && UI.view === 'club' && UI.club === S.user), open = items.some(([k]) => act(k)) || (UI.view === 'club' && g === 'Takmičenja' && UI.club !== S.user), gi = { Klub: 'myclub', Tim: 'squad', Transferi: 'trans', 'Takmičenja': 'cup', Igra: 'assets' }[g] || 'home', bd = g === 'Transferi' && S.offers.length ? `<span class="bdg">${S.offers.length}</span>` : '';
      return `<button class="sg ${open ? 'on' : ''}" data-a="nav" data-v="${items[0][0]}">${ic(gi, 24)}<b>${g}</b>${bd}</button>${open && items.length > 1 ? `<div class="sgi">${items.map(([k, n]) => `<button class="${act(k) ? 'on' : ''}" data-a="nav" data-v="${k}">${n}</button>`).join('')}</div>` : ''}`; }).join('')}</nav>
    <div class="sgf"><button data-a="mainMenu">${ic('home', 18)}Meni</button><button data-a="snd">Zvuk: ${SND.on ? 'da' : 'ne'}</button>${DESK ? `<button data-a="quitGame">${ic('quit', 18)}Izađi</button>` : ''}</div></aside>${UI.drawer ? '<div class="shade" data-a="drawer"></div>' : ''}`;
  }
  function topBar() {
    const c = me(), f = G.userFixture(S), wk = S.cal[S.week], v = Math.round(S.board.conf), tb = G.tableSorted(S), pos = tb.findIndex(r => r.id === c.id) + 1;
    const opp = f ? S.clubs[f.h === c.id ? f.a : f.h] : null;
    return `<div class="top hud"><div class="hud-l">${crest(c.id, 38)}<div><div class="t1">${TITLE[UI.view] || ''}</div><div class="t2">${G.dateOf(S)}</div></div></div>
    <div class="hud-m"><div class="hs"><b>${G.fmt(c.money)}</b><span>račun</span></div><div class="hs"><b>${pos}.</b><span>mjesto</span></div><div class="hs"><b class="${v < 25 ? 'bad' : ''}">${v}%</b><span>uprava</span></div><div class="hs wide">${opp ? `<b>${crest(opp.id, 18)} ${esc(opp.short)} (${f.h === c.id ? 'K' : 'G'})</b><span>sljedeći protivnik</span>` : '<b>-</b><span>slobodna sedmica</span>'}</div></div>
    <button class="pri go" data-a="next">${ic('play', 16)}<span>${f ? (wk.type === 'F' ? 'Pripremna' : 'Utakmica') : 'Nastavi'}</span></button></div>`;
  }
  const navBar = () => `<nav class="nav">${[['home', 'Početna'], ['squad', 'Sastav'], ['tactics', 'Taktika'], ['fixtures', 'Raspored']].map(([k, n]) => `<button class="${UI.view === k ? 'on' : ''}" data-a="nav" data-v="${k}">${ic(k, 22)}<span>${n}</span></button>`).join('')}<button data-a="drawer" class="${UI.drawer ? 'on' : ''}">${ic('menu', 22)}<span>Meni</span></button></nav>`;

  // ---------- klub ----------
  function tableHtml(compact) {
    const tb = G.tableSorted(S);
    return `<div class="scroll"><table><tr><th>#</th><th class="l">Klub</th><th>U</th>${compact ? '' : '<th>P</th><th>N</th><th>I</th>'}<th>GR</th><th>Bod</th></tr>${tb.map((r, i) => `<tr class="${r.id === S.user ? 'me' : ''}"><td>${i + 1}</td><td class="l">${crest(r.id, 20)} ${esc(S.clubs[r.id].name)}</td><td>${r.p}</td>${compact ? '' : `<td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>`}<td>${r.gf}:${r.ga}</td><td><b>${r.pts}</b></td></tr>`).join('')}</table></div>`;
  }
  const confBar = () => { const v = Math.round(S.board.conf); return `<div class="hd"><span>Povjerenje uprave</span><b>${v}%</b></div><div class="conf"><i class="${v < 25 ? 'vlo' : v < 50 ? 'lo' : ''}" style="width:${v}%"></i></div>`; };
  function homeView() {
    const c = me(), f = G.userFixture(S), wk = S.cal[S.week], tb = G.tableSorted(S), pos = tb.findIndex(r => r.id === c.id) + 1;
    let next;
    if (f) {
      const host = S.clubs[f.h], bg = IMG['stad:' + f.h];
      next = `<div class="next" ${bg ? `style="background-image:url(${bg})"` : ''}><div class="in"><div class="sm">${wkName(wk)} · ${G.dateOf(S)}</div><div class="vs"><div>${crest(f.h, 56)}<div class="tn">${esc(host.name)}</div></div><div class="x">VS</div><div>${crest(f.a, 56)}<div class="tn">${esc(S.clubs[f.a].name)}</div></div></div><div class="sm" style="text-align:center">${f.neutral ? 'Neutralan teren' : esc(host.stadium) + ' · kapacitet ' + num(G.capOf(host))}</div><div class="g2"><button data-a="nav" data-v="tactics" data-t="protivnik">Analiza protivnika</button><button class="pri" data-a="next">Idi na utakmicu</button></div></div></div>`;
    } else next = `<div class="card"><h2>Slobodna sedmica</h2><p class="mut" style="margin:0">${wkName(wk)}. Nemaš utakmicu, ostali igraju.</p><button class="pri" data-a="next">Nastavi na sljedeću sedmicu</button></div>`;
    const sq = G.squad(S, c.id), out = sq.filter(p => p.inj || p.susp).length, ys = G.squad(S, c.id, true).length, exp = sq.filter(p => p.contract <= 1).length;
    const tiles = [['squad', 'Sastav', out ? out + ' nedostupnih' : 'svi dostupni'], ['tactics', 'Taktika', c.tactics.form + ' · ' + G.TACT[0].o[c.tactics.ment].toLowerCase()], ['trans', 'Transferi', (G.isWindow(S) ? 'rok otvoren' : 'rok zatvoren') + (S.offers.length ? ' · ' + S.offers.length + ' ponuda' : '')], ['stadium', 'Stadion', num(G.capOf(c)) + ' mjesta'], ['training', 'Trening', G.TRAIN[c.trainFocus].n.toLowerCase() + ' · ' + G.INTENS[c.trainInt].toLowerCase()], ['youth', 'Omladinci', ys + ' igrača'], ['finance', 'Finansije', short(c.tbudget) + ' KM za transfere'], ['table', 'Tabela', pos + '. mjesto, cilj ' + S.board.tgt + '.'], ['fixtures', 'Raspored', wkName(wk)], ['myclub', 'Klub', exp ? exp + ' ugovora ističe' : 'pregled kluba'], ['board', 'Uprava', 'povjerenje ' + Math.round(S.board.conf) + '%'], ['sponsors', 'Sponzori', Object.keys(c.spon || {}).length + ' ugovora' + ((S.spOffers || []).length ? ' · ' + S.spOffers.length + ' ponuda' : '')]];
    return next + `<div class="hub">${tiles.map(([k, n, st]) => `<button class="tile" data-a="nav" data-v="${k}">${ic(k, 30)}<b>${n}</b><span>${esc(st)}</span></button>`).join('')}</div>
    <div class="card"><h3>Poruke</h3><div>${S.news.slice(0, 12).map(n => `<div class="msg"><time>${n.s === S.season ? G.dateOf(S, n.w).split(', ')[1].replace(/\s\d{4}\.$/, '') : seasonTxt(n.s)}</time><span class="${n.k === 'bad' ? 'bad' : ''}">${esc(n.t)}${n.k === 'offer' ? ` <button class="ib" style="width:auto;padding:0 8px" data-a="nav" data-v="trans" data-t="ponude">Ponude</button>` : ''}</span></div>`).join('') || '<p class="mut" style="margin:0">Nema poruka.</p>'}</div></div>
    <div class="card"><h3>Tabela</h3>${tableHtml(true)}</div>`;
  }
  function boardView() {
    const c = me(), h = S.mgr.hist;
    return `<div class="card"><h2>${esc(S.mgr.name)}</h2><div class="kv"><span>Klub</span><b>${esc(c.name)}</b><span>Cilj sezone</span><b>${S.board.txt} (do ${S.board.tgt}. mjesta)</b><span>Trofeji</span><b>${h.filter(x => x.champ).length} titula, ${h.filter(x => x.cup).length} kupova</b></div>${confBar()}<p class="mut sm" style="margin:0">Povjerenje raste s bodovima iznad očekivanja i prolascima u Kupu. Ako padne skoro na nulu ili klub ispadne, uprava raskida ugovor.</p></div>
    <div class="card"><h3>Karijera</h3>${h.length ? `<table><tr><th class="l">Sezona</th><th class="l">Klub</th><th>Mjesto</th><th>Trofej</th></tr>${h.map(x => `<tr><td class="l">${seasonTxt(x.season)}</td><td class="l">${esc(x.club)}</td><td>${x.pos}.</td><td>${x.champ ? 'Liga' : ''}${x.champ && x.cup ? ', ' : ''}${x.cup ? 'Kup' : ''}${!x.champ && !x.cup ? '-' : ''}</td></tr>`).join('')}</table>` : '<p class="mut" style="margin:0">Prva sezona je u toku.</p>'}</div>`;
  }
  function financeView() {
    const c = me(), f = S.fin, wages = G.wagesOf(S, c);
    const rows = [['Karte', f.tickets], ['Hrana, piće, shop, parking', f.extra], ['Sponzori i TV', f.sponsor], ['Prodaja igrača', f.tin], ['Nagrade', f.prize], ['Plate', -f.wages], ['Održavanje stadiona', -f.upkeep], ['Kupovina igrača', -f.tout], ['Ulaganja u objekte', -f.fac]];
    const tot = rows.reduce((a, r) => a + r[1], 0);
    return `<div class="card"><div class="g2"><div class="fact"><b>${short(c.money)} KM</b><span>stanje računa</span></div><div class="fact"><b class="${tot < 0 ? 'bad' : 'good'}">${short(tot)} KM</b><span>bilans sezone</span></div></div></div>
    <div class="card"><h3>Budžeti</h3><div class="g2"><div class="fact"><b>${short(c.tbudget)} KM</b><span>transfer budžet</span></div><div class="fact"><b>${num(wages)} / ${num(c.wbudget)}</b><span>plate sedmično KM</span></div></div><div class="g2"><button data-a="shift" data-v="-1">Više za transfere</button><button data-a="shift" data-v="1">Više za plate</button></div><p class="mut sm" style="margin:0">Jedan korak: 10.000 KM transfera za 250 KM sedmično plata. Za stadion i objekte slobodno je ${G.fmt(c.money - c.tbudget)}. Od prodaje igrača 60% ide u transfer budžet.</p></div>
    <div class="card"><h3>Sezona ${seasonTxt()}</h3><table>${rows.map(r => `<tr><td class="l">${r[0]}</td><td class="${r[1] < 0 ? 'bad' : ''}">${G.fmt(r[1])}</td></tr>`).join('')}</table><p class="mut sm" style="margin:0">Sedmično: plate ${G.fmt(wages)}, održavanje ${G.fmt(G.upkeep(c))}, sponzori ${G.fmt(G.sponsorWeek(c))}.</p></div>
    <div class="card"><h3>Test alat</h3><p class="mut sm" style="margin:0">Finansijska injekcija za isprobavanje svega u igri. Novac ide na račun, u transfer budžet i u budžet za plate.</p><button data-a="inject">Dodaj 100.000.000 KM</button></div>`;
  }
  const lv = (n, max) => `<span class="lv" aria-label="Nivo ${n} od ${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
  const ST_CATS = [['trib', 'Tribine'], ['teren', 'Teren', ['trava', 'grijanje', 'navodnjavanje', 'mreze']], ['teh', 'Tehnika', ['reflektori', 'show', 'semafor', 'videozid', 'ozvucenje', 'solar', 'kapije']], ['sad', 'Sadržaji', ['svlacionice', 'press', 'parking', 'hrana', 'shop', 'fanzona', 'statua', 'muzej']], ['klub', 'Klub', ['bus', 'trening', 'teretana', 'hotel', 'skola']], ['karte', 'Karte']];
  const upRow = (name, desc, btn, lvl) => `<div class="up"><div class="upn"><b>${name}</b>${lvl || ''}</div>${btn}<div class="mut sm upd">${desc}</div></div>`;
  function standsBody(c) {
    G.ensureSx(c); const k = UI.tab.stand || 'W', free = c.money - c.tbudget, pb = (cost, attrs, dis) => `<button ${attrs} class="${!dis && cost > free ? 'cant' : ''}" ${dis ? 'disabled' : ''}>${short(cost)} KM</button>`;
    let body;
    if (k === 'C') body = c.bowl ? '<p class="mut" style="margin:0">Ovalni stadion već ima zatvorene krivine.</p>' : Object.keys(G.CORNERS).map(q => upRow(G.CORNERS[q], c.corners[q] ? 'Izgrađen, +800 mjesta.' : 'Spaja dvije tribine u luku, +800 mjesta. Ako su obje natkrivene, i ugao dobija krov.', c.corners[q] ? '<button disabled>Gotovo</button>' : pb(300e3, `data-a="corner" data-v="${q}"`)) + (c.corners[q] ? (() => { const x = (c.cx && c.cx[q]) || {}, rf = x.roof == null ? (c.roof[q[1]] && c.roof[q[0]]) : x.roof; return `<div class="cxo"><div class="seg"><button class="${rf ? 'on' : ''}" data-a="cxRoof" data-v="${q}">${rf ? 'Krov: ima' : 'Krov: nema'}</button>${['Bez ograde', 'Niska', 'Visoka'].map((t, i) => `<button class="${(x.fence || 0) === i ? 'on' : ''}" data-a="cxFence" data-v="${q}" data-k="${i}">${t}</button>`).join('')}</div></div>`; })() : '')).join('');
    else { const sx = c.sx[k], has = c.stands[k] > 0;
      body = `<div class="g2"><div class="fact"><b>${num(c.stands[k])}</b><span>mjesta</span></div><div class="fact"><b>${has ? (c.roof[k] ? (sx.glass ? 'Stakleni' : 'Limeni') : 'Nema') : '-'}</b><span>krov</span></div></div>` +
        upRow('Proširenje', '+1.000 mjesta na ovoj tribini.', pb(G.standCost(c), `data-a="expand" data-v="${k}"`)) +
        upRow('Krov', c.roof[k] ? 'Tribina je natkrivena. Krov možeš skinuti i kasnije vratiti besplatno.' : '+2,5% posjete.', c.roof[k] || sx._roof ? `<button data-a="roof" data-v="${k}" ${has ? '' : 'disabled'}>${c.roof[k] ? 'Skini' : 'Vrati'}</button>` : pb(G.roofCost(c, k), `data-a="roof" data-v="${k}"`, !has)) +
        upRow('Ograda prema terenu', 'Niska ograda ili visoka zaštitna mreža ispred prvog reda.', '<span></span>') + `<div class="seg">${['Nema', 'Niska', 'Visoka'].map((t, i) => `<button class="${(sx.fence || 0) === i ? 'on' : ''}" data-a="fence" data-v="${k}" data-k="${i}" ${has ? '' : 'disabled'}>${t}</button>`).join('')}</div>` +
        G.WORKS.map(w => upRow(w.n, w.d, sx[w.k] || sx['_' + w.k] ? `<button data-a="work" data-v="${k}" data-k="${w.k}" ${!has || (sx[w.k] && !w.toggle) ? 'disabled' : ''}>${sx[w.k] ? (w.toggle ? 'Ukloni' : 'Gotovo') : 'Vrati'}</button>` : pb(w.cost, `data-a="work" data-v="${k}" data-k="${w.k}"`, !has))).join(''); }
    return `<div class="seg">${[['W', 'Zapad'], ['E', 'Istok'], ['N', 'Sjever'], ['S', 'Jug'], ['C', 'Uglovi']].map(([q, n]) => `<button class="${k === q ? 'on' : ''}" data-a="tab" data-k="stand" data-v="${q}">${n}</button>`).join('')}</div>${body}`;
  }
  const B_TOOLS = [['sel', 'Odaberi i uredi'], ['blok', 'Zgrada'], ['kuca', 'Kuća'], ['drvo', 'Drvo'], ['bor', 'Bor'], ['brdo', 'Brdo'], ['lampa', 'Ulična lampa'], ['cesta', 'Cesta'], ['parking', 'Parking'], ['natpis', 'Natpis']], B_NAME = { blok: 'Zgrada', kuca: 'Kuća', drvo: 'Drvo', bor: 'Bor', brdo: 'Brdo', lampa: 'Ulična lampa', cesta: 'Cesta', parking: 'Parking', natpis: 'Natpis' };
  function builderView() {
    const cid = UI.edClub || S.user, c = S.clubs[cid]; G.ensureSx(c); if (!c.scen) c.scen = {}; const sc = c.scen, objs = sc.objs || [], tool = UI.bt || 'sel', rot = UI.br || 0, sz = UI.bs || 1, tab = UI.tab.bld || 'obj';
    const si = UI.bsel != null && objs[UI.bsel] ? UI.bsel : null, so = si != null ? objs[si] : null; window.APP._sel = so ? { id: cid, i: si } : null;
    const sel = (k, n) => `<label>${n}<select data-c="st" data-k="scen.${k}">${[['', 'Nema'], ['W', 'Iza zapada'], ['E', 'Iza istoka'], ['N', 'Iza sjevera'], ['S', 'Iza juga'], ['EN', 'Istok i sjever'], ['WS', 'Zapad i jug']].map(([v, t]) => `<option value="${v}" ${(sc[k] || '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
    let body;
    if (tab === 'obj') body = `<div class="btools">${B_TOOLS.map(([k, n]) => `<button class="${tool === k ? 'on' : ''}" data-a="btool" data-v="${k}">${n}</button>`).join('')}</div>
      <p class="mut sm" style="margin:0">${tool === 'sel' ? 'Klikni na objekat u 3D prikazu da ga odabereš. Odabrani objekat dobija žuti krug.' : tool === 'move' ? 'Klikni na novo mjesto za odabrani objekat.' : 'Klikni na tlo da postaviš: ' + B_NAME[tool] + '.'}</p>
      ${tool !== 'sel' && tool !== 'move' ? `<div class="g2"><div><div class="mut sm">Rotacija novog: ${Math.round(rot * 180 / Math.PI)}°</div><div class="seg"><button data-a="brot" data-v="-1">-45°</button><button data-a="brot" data-v="1">+45°</button></div></div><div><div class="mut sm">Veličina novog: ${sz.toFixed(2)}x</div><div class="seg"><button data-a="bsize" data-v="-1">Manje</button><button data-a="bsize" data-v="1">Veće</button></div></div></div>${tool === 'natpis' ? `<label>Tekst natpisa<input type="text" data-c="btxt" maxlength="30" value="${esc(UI.btxt || '')}" placeholder="${esc(c.name)}"></label>` : ''}` : ''}
      ${so ? `<div class="bsel"><div class="hd"><b>Odabrano: ${B_NAME[so.t] || so.t}</b><span class="mut sm">x ${so.x}, z ${so.z} · ${Math.round((so.r || 0) * 180 / Math.PI)}° · ${(so.s || 1).toFixed(2)}x</span></div>
        <div class="bpad"><span></span><button data-a="bmv" data-x="0" data-z="-5">▲</button><span></span><button data-a="bmv" data-x="-5" data-z="0">◀</button><button data-a="btool" data-v="move">Premjesti klikom</button><button data-a="bmv" data-x="5" data-z="0">▶</button><span></span><button data-a="bmv" data-x="0" data-z="5">▼</button><span></span></div>
        <div class="seg"><button data-a="bedit" data-k="r" data-v="-1">Okreni -15°</button><button data-a="bedit" data-k="r" data-v="1">Okreni +15°</button><button data-a="bedit" data-k="s" data-v="-1">Manje</button><button data-a="bedit" data-k="s" data-v="1">Veće</button></div>
        ${so.t === 'natpis' ? `<label>Tekst natpisa<input type="text" data-c="bseltxt" maxlength="30" value="${esc(so.txt || '')}" placeholder="${esc(c.name)}"></label>` : ''}
        <div class="g2"><button data-a="bdup">Dupliciraj</button><button data-a="bdel" class="cant">Obriši</button></div></div>` : ''}
      <div class="g2"><button data-a="bundo" ${objs.length ? '' : 'disabled'}>Poništi zadnji</button><button data-a="bclear" ${objs.length ? '' : 'disabled'}>Ukloni sve (${objs.length})</button></div>
      <button data-a="bconv" ${sc.auto === false && !sc.blocks ? 'disabled' : ''}>Pretvori postojeće zgrade, kuće i drveće u objekte</button>
      <p class="mut sm" style="margin:0">Pretvaranje zamjenjuje automatsku okolinu pojedinačnim objektima, pa svaku zgradu, kuću i drvo možeš pomjeriti, okrenuti, povećati ili obrisati.</p>`;
    else if (tab === 'trib') { const k = UI.tab.bst || 'W', sx = c.sx[k];
      body = `<div class="seg">${Object.keys(G.STANDS).map(q => `<button class="${k === q ? 'on' : ''}" data-a="tab" data-k="bst" data-v="${q}">${G.STANDS[q]}</button>`).join('')}</div>
      <div class="g2"><label>Broj mjesta (0 = nema tribine)<input type="number" data-c="st" data-k="stands.${k}" min="0" max="30000" step="100" value="${c.stands[k]}"></label><div><div class="mut sm">Brzo</div><div class="seg"><button data-a="bseats" data-v="${k}" data-k="-500">-500</button><button data-a="bseats" data-v="${k}" data-k="500">+500</button><button data-a="bseats" data-v="${k}" data-k="2000">+2000</button></div></div></div>
      <div class="bopts"><button class="${c.roof[k] ? 'on' : ''}" data-a="bopt" data-v="${k}" data-k="roof">Krov</button>${G.WORKS.map(w => `<button class="${sx[w.k] ? 'on' : ''}" data-a="bopt" data-v="${k}" data-k="${w.k}">${w.n}</button>`).join('')}</div>
      <div class="bcor"><span class="sm">Ograda</span><div class="seg">${['Bez', 'Niska', 'Visoka'].map((t, i) => `<button class="${(sx.fence || 0) === i ? 'on' : ''}" data-a="fence" data-v="${k}" data-k="${i}">${t}</button>`).join('')}</div></div>
      <h3>Uglovi</h3>${c.bowl ? '<p class="mut sm" style="margin:0">Ovalni stadion već ima zatvorene krivine.</p>' : Object.keys(G.CORNERS).map(q => { const x = (c.cx && c.cx[q]) || {}, on = !!(c.corners && c.corners[q]), rf = x.roof == null ? (c.roof[q[1]] && c.roof[q[0]]) : x.roof; return `<div class="bcor"><button class="${on ? 'on' : ''}" data-a="bcorner" data-v="${q}">${G.CORNERS[q]}</button>${on ? `<div class="seg"><button class="${rf ? 'on' : ''}" data-a="cxRoof" data-v="${q}">Krov</button>${['Bez', 'Niska', 'Visoka'].map((t, i) => `<button class="${(x.fence || 0) === i ? 'on' : ''}" data-a="cxFence" data-v="${q}" data-k="${i}">${t}</button>`).join('')}</div>` : '<span class="mut sm">nema</span>'}</div>`; }).join('')}
      <h3>Stadion</h3><div class="g2"><label>Naziv stadiona<input type="text" data-c="cf" data-k="stadium" value="${esc(c.stadium)}"></label><label>Boja sjedala<input type="color" data-c="st" data-k="seat.0" value="${esc(c.seat[0])}" style="height:38px;width:100%"></label><label>Druga boja sjedala<input type="color" data-c="st" data-k="seat.1" value="${esc(c.seat[1])}" style="height:38px;width:100%"></label><div class="bopts" style="align-self:end"><button class="${c.track ? 'on' : ''}" data-a="bflag" data-v="track">Atletska staza</button><button class="${c.bowl ? 'on' : ''}" data-a="bflag" data-v="bowl">Ovalne krivine</button></div></div>`; }
    else if (tab === 'fan') body = `<label>Naziv grupe<input type="text" data-c="fan" data-k="name" maxlength="28" value="${esc((sc.fan && sc.fan.name) || '')}" placeholder="npr. Robijaši"></label>
      <label>Transparenti (jedan po redu, do 5)<textarea rows="5" data-c="fan" data-k="ban" placeholder="Prazno: naziv grupe i grad">${esc(((sc.fan && sc.fan.ban) || []).join('\n'))}</textarea></label><label>Grafiti na zidovima (jedan po redu, do 4)<textarea rows="4" data-c="fan" data-k="graf" placeholder="Prazno: naziv grupe">${esc(((sc.fan && sc.fan.graf) || []).join('\n'))}</textarea></label>
      <p class="mut sm" style="margin:0">Prvi transparent visi na ogradi ispred navijačke tribine, ostale navijači drže na motkama. Grafiti idu na vanjske zidove tribina. Navijačka tribina je ona s opcijom "Navijačka tribina", inače sjever.</p><div class="g2"><button data-a="sview" data-v="navijaci">Pogled na navijače</button><button data-a="pyro">Bakljada</button></div>`;
    else body = `<div class="seg"><button class="${sc.auto !== false ? 'on' : ''}" data-a="bauto" data-v="1">Automatske kuće i drveće</button><button class="${sc.auto === false ? 'on' : ''}" data-a="bauto" data-v="0">Samo moji objekti</button></div>
      <div class="g2">${sel('blocks', 'Niz stambenih zgrada')}${sel('river', 'Rijeka')}${sel('hill', 'Brdo uz stadion')}</div>
      <h3>Grad oko stadiona</h3><div class="seg">${[['0', 'Bez grada'], ['1', 'Manje mjesto'], ['2', 'Veliki grad']].map(([v, n]) => `<button class="${String(sc.city != null ? sc.city : (['sar', 'zel', 'bor', 'bsk', 'zri', 'vel', 'cel', 'tuz'].includes(cid) ? 2 : 1)) === v ? 'on' : ''}" data-a="bcity" data-v="${v}">${n}</button>`).join('')}</div>
      <h3>Položaj okoline</h3><button class="pri" data-a="brotall">Okreni sve oko stadiona za 90°</button>
      <p class="mut sm" style="margin:0">Okreće cestu, parking, rijeku, brdo, zgrade, trening centar i tvoje objekte oko stadiona. Isto je kao da okreneš stadion.</p>
      ${(() => { const P = [['cesta', 'Glavna cesta'], ['parking', 'Glavni parking'], ['rijeka', 'Rijeka'], ['brdo', 'Brdo'], ['trening', 'Trening centar'], ['grad', 'Grad']], pk = UI.bpart || 'cesta', pp = (sc.parts && sc.parts[pk]) || {}; return `<div class="seg w">${P.map(([q, n]) => `<button class="${pk === q ? 'on' : ''}" data-a="bpart" data-v="${q}">${n}</button>`).join('')}</div>
      <div class="bsel"><div class="hd"><b>${P.find(x => x[0] === pk)[1]}</b><span class="mut sm">${pp.off ? 'sakriveno · ' : ''}pomak ${pp.x || 0}, ${pp.z || 0} · ${Math.round(((pp.r || 0) * 180 / Math.PI) % 360)}°</span></div>
      <div class="bpad"><span></span><button data-a="bpmv" data-x="0" data-z="-10">▲</button><span></span><button data-a="bpmv" data-x="-10" data-z="0">◀</button><button data-a="bprot">Okreni oko stadiona 90°</button><button data-a="bpmv" data-x="10" data-z="0">▶</button><span></span><button data-a="bpmv" data-x="0" data-z="10">▼</button><span></span></div>
      <div class="g2"><button data-a="bpoff">${pp.off ? 'Prikaži' : 'Sakrij'}</button><button data-a="bpreset">Vrati na početno</button></div></div>`; })()}
      <div class="g2"><label>Naziv kluba<input type="text" data-c="cf" data-k="name" value="${esc(c.name)}"></label><label>Grad<input type="text" data-c="cf" data-k="city" value="${esc(c.city)}"></label><label>Glavna boja<input type="color" data-c="cf" data-k="c1" value="${esc(c.c1)}" style="height:38px;width:100%"></label><label>Druga boja<input type="color" data-c="cf" data-k="c2" value="${esc(c.c2)}" style="height:38px;width:100%"></label></div>
      <button data-a="nav" data-v="editor">Editor baze: dresovi, roster, igrači</button>`;
    return `<div class="stb"><div class="card stv"><div class="hd"><h2>${esc(c.stadium)}</h2><span class="mut sm">${esc(c.name)} · ${num(G.capOf(c))} mjesta · ${objs.length} objekata</span></div><canvas id="st3d" class="pick"></canvas>
      <div class="vt">${[['zrak', 'Iz zraka'], ['tribina', 'Tribina'], ['teren', 'Teren'], ['vani', 'Izvana'], ['ulaz', 'Ulaz']].map(([q, n]) => `<button data-a="sview" data-v="${q}">${n}</button>`).join('')}<button data-a="snight">Dan / noć</button></div></div>
      <div class="card stp"><div class="hd"><h3>Graditelj stadiona</h3><span class="sm">admin · čuva se odmah</span></div>
      <div class="bhead">${crest(cid, 52)}<label style="margin:0"><select data-c="edclub">${Object.values(S.clubs).map(x => `<option value="${x.id}" ${x.id === cid ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><label class="tbtn2"><input type="file" accept="image/*" data-c="img" data-k="crest" style="position:absolute;opacity:0;width:1px;height:1px">Ubaci grb</label></div>
      <div class="tabs stt2">${[['obj', 'Objekti'], ['trib', 'Tribine'], ['fan', 'Navijači'], ['oko', 'Okolina i klub']].map(([q, n]) => `<button class="${tab === q ? 'on' : ''}" data-a="tab" data-k="bld" data-v="${q}">${n}</button>`).join('')}</div><div class="bbody">${body}</div></div></div>`;
  }
  function stadiumView() {
    const c = me(), dem = G.demand(S, c), cap = G.capOf(c), free = c.money - c.tbudget, cat = UI.tab.sb || 'trib', def = ST_CATS.find(x => x[0] === cat) || ST_CATS[0];
    const known = new Set([].concat(...ST_CATS.map(x => x[2] || []))), keys = (def[2] || []).concat(cat === 'sad' ? G.FAC.map(f => f.k).filter(q => !known.has(q)) : []);
    const facRow = f => { const n = c.fac[f.k], max = f.cost.length; return upRow(f.n, f.d, n >= max ? '<button disabled>Maks.</button>' : `<button data-a="upg" data-v="${f.k}" class="${f.cost[n] > free ? 'cant' : ''}">${short(f.cost[n])} KM</button>`, lv(n, max)) + (f.k === 'reflektori' && n ? `<div class="seg">${['Četiri jarbola', 'Šest jarbola', 'Krovni niz'].map((t, i) => `<button class="${(c.reftip || 0) === i ? 'on' : ''}" data-a="reftip" data-v="${i}">${t}</button>`).join('')}</div>` : ''); };
    let body;
    if (cat === 'trib') body = standsBody(c);
    else if (cat === 'karte') body = `<div class="g3"><div class="fact"><b>${num(Math.min(dem, cap))}</b><span>očekivana posjeta</span></div><div class="fact"><b>${num(dem)}</b><span>potražnja</span></div><div class="fact"><b>${(c.ticket + G.perFan(c)).toFixed(1)} KM</b><span>po gledaocu</span></div></div>
      <div class="hd"><span>Cijena karte: <b>${c.ticket} KM</b></span><div class="g2"><button data-a="ticket" data-v="-1" aria-label="Niža cijena">-</button><button data-a="ticket" data-v="1" aria-label="Viša cijena">+</button></div></div>
      <p class="mut sm" style="margin:0">${dem > cap ? 'Potražnja je veća od kapaciteta: proširenje tribina ili skuplja karta donose više.' : 'Stadion se ne puni: nova tribina još ne donosi zaradu, oprema i rezultati dižu potražnju.'}</p>`;
    else body = (cat === 'teren' ? upRow('Atletska staza', c.track ? 'Staza oko terena. Tribine su dalje od igre.' : 'Dodaje atletsku stazu oko terena. Tribine se odmiču.', c.track ? '<button data-a="track">Ukloni</button>' : `<button data-a="track" class="${250e3 > free ? 'cant' : ''}">250k KM</button>`) : '') + keys.map(q => G.FAC.find(f => f.k === q)).filter(Boolean).map(facRow).join('');
    const vs = [['zrak', 'Iz zraka'], ['tribina', 'Tribina'], ['teren', 'Teren'], ['gol', 'Iza gola'], ['vani', 'Izvana'], ['ulaz', 'Ulaz'], ['navijaci', 'Navijači'], ['svlacionica', 'Svlačionica'], ['trening', 'Trening']];
    return `<div class="stb"><div class="card stv"><div class="hd"><h2>${esc(c.stadium)}</h2><span class="mut sm">${num(cap)} mjesta · posjeta ${num(Math.min(dem, cap))}</span></div><canvas id="st3d"></canvas>
      <div class="vt">${vs.map(([q, n]) => `<button data-a="sview" data-v="${q}">${n}</button>`).join('')}<button data-a="snight">Dan / noć</button><button data-a="pyro">Bakljada</button></div></div>
      <div class="card stp"><div class="hd"><h3>Radovi</h3><span class="sm">Raspoloživo: <b>${G.fmt(free)}</b></span></div><div class="tabs stt2">${ST_CATS.map(([q, n]) => `<button class="${cat === q ? 'on' : ''}" data-a="tab" data-k="sb" data-v="${q}">${n}</button>`).join('')}</div><div class="upl">${body}</div></div></div>`;
  }

  function sponsorsView() {
    const c = me(), perf = G.sponPerf(S), tv = Math.round(G.sponBase(c) * .35), sum = Object.values(c.spon || {}).reduce((a, x) => a + x.wk, 0), offs = S.spOffers || [];
    return `<div class="card wide"><div class="g3"><div class="fact"><b>${G.fmt(tv)}</b><span>TV i liga, sedmično</span></div><div class="fact"><b>${G.fmt(sum)}</b><span>sponzori, sedmično</span></div><div class="fact"><b class="${perf >= 1 ? 'good' : 'bad'}">${perf >= 1 ? '+' : ''}${Math.round((perf - 1) * 100)}%</b><span>tržišna vrijednost kluba</span></div></div><p class="mut sm" style="margin:0">Ponude rastu kad si iznad cilja uprave i kad uprava ima povjerenja. Nove stižu na početku sezone i tokom sezone ako ide dobro. Sponzor s dresa se vidi na dresu, autobusu i reklamama uz teren. Nazivi sponzora su izmišljeni, možeš ih preimenovati i ubaciti logo u Bazi slika.</p></div>` +
      G.SLOTS.map(sl => { const cur = c.spon[sl.k], os = offs.filter(o => o.slot === sl.k), lock = sl.need && !c.fac[sl.need];
        return `<div class="card"><h3>${sl.n}</h3>${lock ? `<p class="mut" style="margin:0">Traži: ${G.FAC.find(f => f.k === sl.need).n}.</p>` : cur ? `<div class="kv"><span>Sponzor</span><b>${IMG['spon:' + cur.name] ? `<img src="${IMG['spon:' + cur.name]}" alt="" style="height:22px;vertical-align:middle"> ` : ''}${esc(cur.name)}</b><span>Iznos</span><b>${G.fmt(cur.wk)} sedmično</b><span>Trajanje</span><b>još ${cur.years} sez.</b><span>Bonus za titulu</span><b>${cur.bonus ? G.fmt(cur.bonus) : '-'}</b></div><div class="g2"><label>Naziv<input type="text" id="sp-${sl.k}" data-c="spname" data-k="${sl.k}" value="${esc(cur.name)}"></label><button data-a="spDrop" data-v="${sl.k}" style="align-self:end">Raskini (${short(cur.wk * 6)} KM)</button></div>` : '<p class="mut" style="margin:0">Nema ugovora.</p>'}
        ${os.map(o => `<div class="fac"><div><b>${esc(o.name)}</b><div class="mut sm">${G.fmt(o.wk)} sedmično · ${o.years} sez. · bonus za titulu ${G.fmt(o.bonus)}${cur ? (o.wk > cur.wk ? ' · bolje od trenutnog' : ' · slabije od trenutnog') : ''}</div></div><button class="${!cur || o.wk > cur.wk ? 'pri' : ''}" data-a="spSign" data-v="${o.id}">${cur ? 'Zamijeni' : 'Potpiši'}</button></div>`).join('')}</div>`; }).join('');
  }
  const CUP_SVG = (t, sz) => t === 'liga' ? `<svg width="${sz}" height="${sz * 1.25}" viewBox="0 0 60 75" aria-hidden="true"><defs><linearGradient id="gl${++uid}" x1="0" x2="1"><stop offset="0" stop-color="#b8860b"/><stop offset=".35" stop-color="#ffe680"/><stop offset=".6" stop-color="#f6c21c"/><stop offset="1" stop-color="#9a6f00"/></linearGradient></defs><path d="M14 6h32v16c0 12-7 20-16 22-9-2-16-10-16-22z" fill="url(#gl${uid})" stroke="#7a5600" stroke-width="1.2"/><path d="M14 10H5c0 11 4 17 11 18M46 10h9c0 11-4 17-11 18" fill="none" stroke="url(#gl${uid})" stroke-width="3.2"/><rect x="26" y="43" width="8" height="12" fill="url(#gl${uid})"/><path d="M17 55h26l3 8H14z" fill="url(#gl${uid})" stroke="#7a5600"/><rect x="10" y="63" width="40" height="9" fill="#2a1c0c"/><path d="M22 11c-1 8 0 16 4 23" stroke="rgba(255,255,255,.7)" stroke-width="2" fill="none"/></svg>` : `<svg width="${sz}" height="${sz * 1.25}" viewBox="0 0 60 75" aria-hidden="true"><defs><linearGradient id="gs${++uid}" x1="0" x2="1"><stop offset="0" stop-color="#8d949c"/><stop offset=".4" stop-color="#f4f6f8"/><stop offset=".65" stop-color="#c3c9cf"/><stop offset="1" stop-color="#737a82"/></linearGradient></defs><path d="M18 8h24l-2 20c-1 8-5 12-10 13-5-1-9-5-10-13z" fill="url(#gs${uid})" stroke="#5a6068" stroke-width="1.2"/><ellipse cx="30" cy="8" rx="12" ry="3" fill="#dfe3e7" stroke="#5a6068"/><rect x="27.500" y="41" width="5" height="14" fill="url(#gs${uid})"/><ellipse cx="30" cy="57" rx="13" ry="4" fill="url(#gs${uid})" stroke="#5a6068"/><rect x="12" y="61" width="36" height="11" fill="#1c2733"/><path d="M24 12c0 8 1 14 4 20" stroke="rgba(255,255,255,.8)" stroke-width="2" fill="none"/></svg>`.replace('27.500', '27.5');
  function trophiesView() {
    const c = me(), all = S.troph || [], mine = all.filter(t => t.club === c.id), h = S.mgr.hist, shelf = (list, n) => `<div class="shelf">${list.map(t => `<div class="tro">${CUP_SVG(t.t, 64)}<b>${t.t === 'liga' ? 'Premijer liga' : 'Kup BiH'}</b><span>${seasonTxt(t.season)}</span></div>`).join('')}${Array.from({ length: Math.max(0, n - list.length) }, () => '<div class="tro empty"><i></i><span>prazno mjesto</span></div>').join('')}</div>`;
    const rows = []; for (let i = 0; i < Math.max(2, Math.ceil(mine.length / 4)); i++) rows.push(shelf(mine.slice(i * 4, i * 4 + 4), 4));
    const mgr = all.filter(t => h.some(x => x.season === t.season && x.club === t.name));
    return `<div class="card wide"><div class="hd"><h2>Kabinet trofeja</h2>${crest(c.id, 44)}</div><p class="mut sm" style="margin:0">${esc(c.name)}: trofeji osvojeni u ovoj igri. ${mine.length ? '' : 'Vitrina još čeka prvi pehar.'}</p><div class="cab">${rows.join('')}</div></div>
    <div class="card"><h3>Tvoji trofeji kao menadžera</h3>${mgr.length ? `<table>${mgr.map(t => `<tr><td class="l">${t.t === 'liga' ? 'Premijer liga' : 'Kup BiH'}</td><td class="l">${esc(t.name)}</td><td>${seasonTxt(t.season)}</td></tr>`).join('')}</table>` : '<p class="mut" style="margin:0">Još nema trofeja.</p>'}</div>
    <div class="card"><h3>Svi osvajači</h3>${all.length ? `<table><tr><th class="l">Sezona</th><th class="l">Takmičenje</th><th class="l">Klub</th></tr>${all.map(t => `<tr class="${t.club === c.id ? 'me' : ''}"><td class="l">${seasonTxt(t.season)}</td><td class="l">${t.t === 'liga' ? 'Liga' : 'Kup'}</td><td class="l">${esc(t.name)}</td></tr>`).join('')}</table>` : '<p class="mut" style="margin:0">Prva sezona je u toku.</p>'}</div>`;
  }
  function assetsView() {
    const slot = (key, label, max) => `<label class="aslot"><input type="file" accept="image/*" data-c="asset" data-key="${esc(key)}" data-max="${max || 256}" style="position:absolute;opacity:0;width:1px;height:1px">${IMG[key] ? `<img src="${IMG[key]}" alt="">` : '<i>+</i>'}<span>${label}</span></label>${IMG[key] ? `<button class="adel" data-a="assetDel" data-v="${esc(key)}" aria-label="Ukloni ${label}">x</button>` : ''}`;
    const cl = Object.values(S.clubs).sort((a, b) => a.tier - b.tier || (a.name < b.name ? -1 : 1)), names = [...new Set(Object.values(me().spon || {}).map(x => x.name).concat((S.spOffers || []).map(o => o.name)).concat(G.SPON))];
    return `<div class="card wide"><h3>Baza slika</h3><p class="mut sm" style="margin:0">Jedno mjesto za sve slike. Dodirni polje i izaberi sliku s uređaja. PNG s prozirnom pozadinom izgleda najbolje. Slike ostaju sačuvane, a drugom igraču ih prenosiš kroz Editor baze, Paket podataka.</p></div>
    <div class="card wide"><h3>Klubovi</h3>${cl.map(c => `<div class="arow"><div class="an">${crest(c.id, 30)}<b>${esc(c.name)}</b></div><div class="as"><span class="ac">${slot('crest:' + c.id, 'Grb')}</span><span class="ac">${slot('kit:' + c.id, 'Dres')}</span><span class="ac">${slot('kit2:' + c.id, 'Gostujući')}</span><span class="ac">${slot('stad:' + c.id, 'Stadion', 1280)}</span><span class="ac">${slot('fan:' + c.id, 'Navijači', 1024)}</span></div></div>`).join('')}</div>
    <div class="card wide"><h3>Logotipi sponzora</h3><div class="as wrap">${names.map(n => `<span class="ac">${slot('spon:' + n, esc(n))}</span>`).join('')}</div></div>`;
  }
  // ---------- tim ----------
  function squadView() {
    const c = me(), slots = G.FORM[c.tactics.form], all = G.squad(S, c.id);
    const inLu = new Set(c.lineup.concat(c.bench));
    const rest = all.filter(p => !inLu.has(p.id)).sort((a, b) => G.ovr(b) - G.ovr(a));
    return `<div class="hd"><h2>${c.tactics.form}</h2><button data-a="auto">Auto sastav</button></div>
    <p class="mut sm" style="margin:0">Dodirni igrača, pa drugog, i zamijenit će mjesta. Dugme "i" otvara detalje, ugovor i transfer opcije.</p>
    <div class="card flush"><div class="sect">Prvih 11</div>${phdr()}${slots.map((s, i) => { const p = S.players[c.lineup[i]]; return p ? prow(p, { tag: s[0], act: 'pick' }) : `<div class="prow" data-a="pickslot" data-i="${i}" tabindex="0"><span class="tag">${s[0]}</span><span></span><span class="nm bad">Prazno mjesto</span><span></span><span></span><span></span></div>`; }).join('')}
    <div class="sect">Klupa (${c.bench.length}/7)</div>${c.bench.map(pid => prow(S.players[pid], { act: 'pick' })).join('')}
    <div class="sect">Ostali (${rest.length})</div>${rest.map(p => prow(p, { act: 'pick' })).join('')}</div>`;
  }
  function loc(c, pid) { let i = c.lineup.indexOf(pid); if (i >= 0) return ['L', i]; i = c.bench.indexOf(pid); if (i >= 0) return ['B', i]; return ['R', -1]; }
  function put(c, l, pid) { if (l[0] === 'L') c.lineup[l[1]] = pid; else if (l[0] === 'B') c.bench[l[1]] = pid; }
  function swapPlayers(a, b) {
    const c = me(), la = loc(c, a), lb = loc(c, b), pa = S.players[a], pb = S.players[b];
    if ((la[0] !== 'R' && !G.avail(pb)) || (lb[0] !== 'R' && !G.avail(pa))) return toast('Povrijeđen ili suspendovan igrač ne može u sastav.');
    if (la[0] === 'R' && lb[0] === 'R') { if (c.bench.length < 7) c.bench.push(a); else return toast('Klupa je puna.'); }
    else { put(c, la, b); put(c, lb, a); }
  }
  function assignSlot(i, pid) {
    const c = me(), l = loc(c, pid), old = c.lineup[i];
    if (l[0] === 'L') { c.lineup[l[1]] = old; c.lineup[i] = pid; }
    else if (l[0] === 'B') { if (old) c.bench[l[1]] = old; else c.bench.splice(l[1], 1); c.lineup[i] = pid; }
    else c.lineup[i] = pid;
  }
  function pitchSvg(c, click) {
    const slots = G.FORM[c.tactics.form];
    return `<svg viewBox="0 0 100 126" style="width:100%;max-width:420px;margin:0 auto;display:block;background:var(--pitch);border-radius:3px" role="group" aria-label="Postava na terenu"><g fill="none" stroke="rgba(255,255,255,.7)" stroke-width=".6"><rect x="4" y="4" width="92" height="118"/><line x1="4" y1="63" x2="96" y2="63"/><circle cx="50" cy="63" r="10"/><rect x="28" y="106" width="44" height="16"/><rect x="28" y="4" width="44" height="16"/></g>${slots.map((s, i) => { const p = S.players[c.lineup[i]], x = 8 + s[1] * .84, y = 116 - s[2] * 1.2, fit = p ? G.fitOf(p.role, s[0]) : 0; return `<g class="slot" ${click ? `data-a="slot" data-i="${i}" tabindex="0" role="button" aria-label="${s[0]} ${p ? esc(p.name) : 'prazno'}"` : ''}><circle cx="${x}" cy="${y}" r="5.2" fill="${p ? esc(c.c1) : 'rgba(0,0,0,.35)'}" stroke="${p ? (fit < .9 ? '#f2b705' : esc(c.c2)) : '#fff'}" stroke-width="${p && fit < .9 ? 1.6 : 1}"/><text x="${x}" y="${y + 1.7}" text-anchor="middle" font-size="4.4" font-weight="700" fill="${p ? (lum(c.c1) > .6 ? '#111' : '#fff') : '#fff'}">${p ? p.num || '' : '+'}</text><text x="${x}" y="${y + 9.6}" text-anchor="middle" font-size="3.5" fill="#fff">${p ? esc(p.name.split(' ').slice(-1)[0].slice(0, 11)) : ''}</text><text x="${x}" y="${y - 6.6}" text-anchor="middle" font-size="3" fill="rgba(255,255,255,.75)">${s[0]}${p ? ' ' + G.ovr(p) : ''}</text></g>`; }).join('')}</svg>`;
  }
  const PHASE = [['U posjedu', ['ment', 'tempo', 'width', 'pass']], ['U tranziciji', ['trans', 'lost']], ['Bez posjeda', ['press', 'line', 'tackle']]];
  function tacticsControls(c) {
    return PHASE.map(([n, keys]) => `<h3>${n}</h3>` + keys.map(k => { const t = G.TACT.find(x => x.k === k); return `<div class="card"><div><b>${t.n}</b><div class="mut sm">${t.d}</div></div><div class="seg ${t.o.length > 3 ? 'w' : ''}">${t.o.map((o, i) => `<button class="${c.tactics[t.k] === i ? 'on' : ''}" data-a="tact" data-k="${t.k}" data-v="${i}">${o}</button>`).join('')}</div></div>`; }).join('')).join('');
  }
  const str3 = (c) => { const s = G.strength(S, Object.assign({}, c.tactics, { _capt: c.capt }), c.lineup, false); return [Math.round(s.att), Math.round(s.mid), Math.round(s.def)]; };
  function formOf(cid) { const r = []; for (let i = S.week - 1; i >= 0 && r.length < 5; i--) { const f = S.cal[i].matches.find(x => x.res && (x.h === cid || x.a === cid)); if (!f) continue; const us = f.h === cid ? 0 : 1, d = f.res.sc[us] - f.res.sc[1 - us]; r.push(d > 0 ? 'P' : d < 0 ? 'I' : 'N'); } return r.reverse().join(' ') || '-'; }
  function tacticsView() {
    const c = me(), t = UI.tab.tact; let body = '';
    if (t === 'postava') {
      const s = str3(c), lu = c.lineup.map(id => S.players[id]).filter(Boolean);
      const sel = (id, key) => `<select id="${id}" data-c="role" data-k="${key}"><option value="">Automatski</option>${lu.map(p => `<option value="${p.id}" ${c[key] === p.id ? 'selected' : ''}>${esc(p.name)}${key === 'pen' ? ' (šut ' + p.a.sho + ')' : ''}</option>`).join('')}</select>`;
      body = `<div class="card"><b>Formacija</b><div class="seg w">${Object.keys(G.FORM).map(f => `<button class="${c.tactics.form === f ? 'on' : ''}" data-a="form" data-v="${f}">${f}</button>`).join('')}</div>${pitchSvg(c, true)}<p class="mut sm" style="margin:0">Dodirni poziciju na terenu za izbor igrača. Žuti obrub znači da igrač nije na svojoj poziciji.</p>
      <div class="g3"><div class="fact"><b>${s[0]}</b><span>napad</span></div><div class="fact"><b>${s[1]}</b><span>sredina</span></div><div class="fact"><b>${s[2]}</b><span>odbrana</span></div></div></div>
      <div class="card"><div class="g2"><label>Kapiten${sel('t-capt', 'capt')}</label><label>Izvođač penala${sel('t-pen', 'pen')}</label></div><p class="mut sm" style="margin:0">Kapiten na terenu daje malu prednost cijelom timu.</p></div>`;
    }
    if (t === 'upute') body = tacticsControls(c);
    if (t === 'protivnik') {
      const f = G.userFixture(S);
      if (!f) body = '<div class="card"><p class="mut" style="margin:0">Ove sedmice nemaš utakmicu.</p></div>';
      else { const o = S.clubs[f.h === c.id ? f.a : f.h]; G.autoLineup(S, o); const a = str3(c), b = str3(o), key = o.lineup.map(id => S.players[id]).filter(Boolean).sort((x, y) => G.ovr(y) - G.ovr(x)).slice(0, 4), ot = o.tactics;
        body = `<div class="card"><div class="hd"><h2>${esc(o.name)}</h2>${crest(o.id, 44)}</div><div class="kv"><span>Formacija</span><b>${ot.form}</b><span>Stil</span><b>${G.TACT[0].o[ot.ment]}, presing ${G.TACT[2].o[ot.press].toLowerCase()}${ot.trans ? ', kontre' : ''}</b><span>Forma (zadnjih 5)</span><b>${formOf(o.id)}</b><span>Tvoja forma</span><b>${formOf(c.id)}</b></div>
        <table><tr><th class="l">Linija</th><th>Ti</th><th>Oni</th></tr>${['Napad', 'Sredina', 'Odbrana'].map((n, i) => `<tr><td class="l">${n}</td><td class="${a[i] >= b[i] ? 'good' : 'bad'}"><b>${a[i]}</b></td><td><b>${b[i]}</b></td></tr>`).join('')}</table></div>
        <div class="card flush"><div class="sect">Ključni igrači</div>${key.map(p => prow(p, { extra: p.age })).join('')}</div>`; }
    }
    return tabs('tact', [['postava', 'Postava'], ['upute', 'Upute timu'], ['protivnik', 'Protivnik']]) + body;
  }
  function trainingView() { const c = me(); return `<div class="card"><b>Fokus treninga</b><div class="seg w">${G.TRAIN.map((x, i) => `<button class="${c.trainFocus === i ? 'on' : ''}" data-a="tfocus" data-v="${i}">${x.n}</button>`).join('')}</div></div><div class="card"><b>Intenzitet</b><div class="mut sm">Jak trening ubrzava napredak, ali sporije vraća kondiciju i nosi više povreda.</div><div class="seg">${G.INTENS.map((x, i) => `<button class="${c.trainInt === i ? 'on' : ''}" data-a="tint" data-v="${i}">${x}</button>`).join('')}</div></div><div class="card"><div>Trening centar ${lv(c.fac.trening, 4)}</div><p class="mut sm" style="margin:0">Mlađi igrači s višim potencijalom napreduju brže. Nadogradnja je na ekranu Stadion.</p></div>
    <div class="card flush"><div class="sect">Najveći potencijal u timu</div>${phdr('Pot.')}${G.squad(S, c.id).filter(p => p.pot - G.ovr(p) >= 3).sort((a, b) => b.pot - a.pot).slice(0, 8).map(p => prow(p, { extra: p.pot, sub: p.age + ' god.' })).join('') || '<p class="mut" style="padding:12px;margin:0">Nema igrača s prostorom za napredak.</p>'}</div>`; }
  function youthView() { const c = me(), ys = G.squad(S, c.id, true).sort((a, b) => b.pot - a.pot); return `<div class="card"><div>Omladinska škola ${lv(c.fac.skola, 4)}</div><p class="mut sm" style="margin:0">Nova generacija stiže sredinom i na kraju sezone. S 20 godina omladinac mora u prvi tim ili napušta klub.</p></div><div class="card flush">${phdr('Pot.')}${ys.map(p => prow(p, { extra: p.pot, sub: p.age + ' god.' })).join('') || '<p class="mut" style="padding:12px;margin:0">Nema omladinaca.</p>'}</div>`; }

  // ---------- transferi ----------
  function transView() {
    const t = UI.tab.trans; let body = ''; const win = G.isWindow(S), c = me();
    const posF = `<div class="seg">${[['', 'Svi'], ['GK', 'GK'], ['DF', 'Odbrana'], ['MF', 'Vezni'], ['FW', 'Napad']].map(([k, n]) => `<button class="${UI.posF === k ? 'on' : ''}" data-a="posf" data-v="${k}">${n}</button>`).join('')}</div>`;
    const flt = p => !UI.posF || G.ROLES[p.role].pos === UI.posF;
    const sub = p => (p.club ? esc(S.clubs[p.club].short) : 'slobodan') + ' · ' + p.age + ' god.';
    if (t === 'trziste') { const ps = Object.values(S.players).filter(p => p.club && p.club !== S.user && !p.youth && flt(p)).sort((a, b) => G.ovr(b) - G.ovr(a)).slice(0, 70); body = posF + `<div class="card flush">${phdr('Vrijed.')}${ps.map(p => prow(p, { extra: short(G.value(p)), sub: sub(p) })).join('')}</div>`; }
    if (t === 'slobodni') { const ps = S.free.map(id => S.players[id]).filter(p => p && flt(p)).sort((a, b) => G.ovr(b) - G.ovr(a)); body = posF + `<div class="card flush">${phdr('Plata')}${ps.map(p => prow(p, { extra: G.askWage(S, p), sub: sub(p) })).join('')}</div>`; }
    if (t === 'izbor') { const ps = S.short.map(id => S.players[id]).filter(Boolean); body = `<div class="card flush">${phdr('Vrijed.')}${ps.map(p => prow(p, { extra: short(G.value(p)), sub: sub(p) })).join('') || '<p class="mut" style="padding:12px;margin:0">Uži izbor je prazan. Dodaj igrača iz njegovih detalja.</p>'}</div>`; }
    if (t === 'ponude') body = `<div class="card">${S.offers.length ? S.offers.map((o, i) => `<div class="fac"><div><b>${esc(S.players[o.pid].name)}</b><div class="mut sm">${esc(S.clubs[o.from].name)} nudi ${G.fmt(o.fee)} (vrijednost ${G.fmt(G.value(S.players[o.pid]))})</div></div><div class="g2"><button class="pri" data-a="offYes" data-i="${i}">Prihvati</button><button data-a="offNo" data-i="${i}">Odbij</button></div></div>`).join('') : '<p class="mut" style="margin:0">Nema ponuda. Stavi igrača na transfer listu (detalji igrača) i ponude stižu dok je rok otvoren.</p>'}</div>`;
    if (t === 'liga') body = `<div class="card">${S.tlog.length ? `<table><tr><th class="l">Igrač</th><th class="l">Iz</th><th class="l">U</th><th>Odšteta</th></tr>${S.tlog.slice(0, 30).map(x => `<tr><td class="l">${esc(x.n)}</td><td class="l mut sm">${esc(x.from)}</td><td class="l sm">${esc(x.to)}</td><td>${x.fee ? short(x.fee) : 'sl.'}</td></tr>`).join('')}</table>` : '<p class="mut" style="margin:0">Još nema završenih transfera.</p>'}</div>`;
    return `<div class="card"><div class="hd"><b class="${win ? 'good' : 'bad'}">Prelazni rok je ${win ? 'otvoren' : 'zatvoren'}</b><span class="mut sm">${G.squad(S, c.id).length} igrača</span></div><div class="g2"><div class="fact"><b>${short(c.tbudget)} KM</b><span>transfer budžet</span></div><div class="fact"><b>${num(Math.max(0, c.wbudget - G.wagesOf(S, c)))} KM</b><span>slobodno za plate sedm.</span></div></div></div>` + tabs('trans', [['trziste', 'Tržište'], ['slobodni', 'Slobodni'], ['izbor', 'Izbor'], ['ponude', 'Ponude' + (S.offers.length ? ' ' + S.offers.length : '')], ['liga', 'Liga']]) + body;
  }

  // ---------- takmicenja ----------
  function fixRow(f) { const r = f.res; return `<tr class="${f.h === S.user || f.a === S.user ? 'me' : ''}"><td class="l">${esc(S.clubs[f.h].name)}</td><td style="text-align:center;white-space:nowrap"><b>${r ? r.sc[0] + ':' + r.sc[1] + (r.pens ? ' (p. ' + r.pens[0] + ':' + r.pens[1] + ')' : '') : '-'}</b></td><td>${esc(S.clubs[f.a].name)}</td></tr>`; }
  function fixturesView() {
    let body;
    if (UI.tab.fix === 'moj') body = `<div class="card"><table><tr><th class="l">Datum</th><th class="l">Protivnik</th><th></th><th>Rez.</th></tr>${S.cal.map((w, i) => { const f = w.matches.find(x => x.h === S.user || x.a === S.user), tag = w.type === 'L' ? w.rd + '. kolo' : w.type === 'F' ? 'Pripr.' : 'Kup'; if (!f) return w.type === 'C' && !w.matches.length ? `<tr class="${i === S.week ? 'me' : ''}"><td class="l mut sm">${G.dateOf(S, i).split(', ')[1]}</td><td class="l mut">${w.name.replace('Kup BiH: ', 'Kup: ')}</td><td></td><td>-</td></tr>` : ''; const home = f.h === S.user, o = S.clubs[home ? f.a : f.h], r = f.res, us = home ? 0 : 1; return `<tr class="${i === S.week ? 'me' : ''}"><td class="l mut sm">${G.dateOf(S, i).split(', ')[1]}<br>${tag}</td><td class="l">${crest(o.id, 20)} ${esc(o.name)}</td><td class="mut sm">${home ? 'K' : 'G'}</td><td class="${r ? (r.sc[us] > r.sc[1 - us] ? 'good' : r.sc[us] < r.sc[1 - us] ? 'bad' : '') : ''}"><b>${r ? r.sc[us] + ':' + r.sc[1 - us] : '-'}</b></td></tr>`; }).join('')}</table></div>`;
    else { const i = UI.rd == null ? S.week : UI.rd, w = S.cal[i]; body = `<div class="card"><div class="hd"><button data-a="rd" data-v="${i - 1}" ${i <= 0 ? 'disabled' : ''} aria-label="Prethodno kolo">&lt;</button><div style="text-align:center"><b>${wkName(w)}</b><div class="mut sm">${G.dateOf(S, i)}</div></div><button data-a="rd" data-v="${i + 1}" ${i >= S.cal.length - 1 ? 'disabled' : ''} aria-label="Sljedeće kolo">&gt;</button></div>${w.matches.length ? `<table>${w.matches.map(fixRow).join('')}</table>` : '<p class="mut">Parovi se izvlače u sedmici utakmice.</p>'}</div>`; }
    return tabs('fix', [['moj', 'Moj raspored'], ['kolo', 'Po kolima']]) + body;
  }
  const tableView = () => `<div class="card">${tableHtml(false)}<p class="mut sm" style="margin:0">Posljednja dva kluba ispadaju iz lige. Tvoj cilj: ${S.board.txt}.</p></div>`;
  function statsView() { const all = Object.values(S.players).filter(p => p.club && S.clubs[p.club].tier === 1), tbl = (ps, col, fn) => `<table><tr><th class="l">Igrač</th><th class="l">Klub</th><th>${col}</th></tr>${ps.map(p => `<tr class="${p.club === S.user ? 'me' : ''}"><td class="l">${esc(p.name)}</td><td class="l mut sm">${esc(S.clubs[p.club].short)}</td><td><b>${fn(p)}</b></td></tr>`).join('') || '<tr><td class="l mut" colspan="3">Još nema podataka.</td></tr>'}</table>`;
    return `<div class="card"><h3>Strijelci</h3>${tbl(all.filter(p => p.g > 0).sort((a, b) => b.g - a.g).slice(0, 10), 'Gol', p => p.g)}</div><div class="card"><h3>Asistenti</h3>${tbl(all.filter(p => p.as > 0).sort((a, b) => b.as - a.as).slice(0, 10), 'Asist', p => p.as)}</div><div class="card"><h3>Prosječna ocjena (min. 5 nastupa)</h3>${tbl(all.filter(p => p.apps >= 5).sort((a, b) => b.rs / b.apps - a.rs / a.apps).slice(0, 10), 'Ocj', p => (p.rs / p.apps).toFixed(2))}</div>`; }
  const cupView = () => S.cal.filter(w => w.type === 'C').map(w => `<div class="card"><h3>${w.name.replace('Kup BiH: ', '')}</h3>${w.matches.length ? `<table>${w.matches.map(fixRow).join('')}</table>` : '<p class="mut" style="margin:0">Još nije izvučeno.</p>'}</div>`).join('') + '<p class="mut sm">Kup je pojednostavljen na 16 klubova: 10 iz Premijer lige i 6 iz nižeg ranga.</p>';
  const histView = () => `<div class="card">${S.hist.length ? `<table><tr><th class="l">Sezona</th><th class="l">Prvak</th><th class="l">Kup</th><th class="l">Strijelac</th></tr>${S.hist.map(h => `<tr><td class="l">${seasonTxt(h.season)}</td><td class="l">${esc(h.champ)}</td><td class="l">${esc(h.cup)}</td><td class="l sm">${esc(h.top)}</td></tr>`).join('')}</table>` : '<p class="mut" style="margin:0">Prva sezona je u toku.</p>'}</div>`;

  // ---------- editor ----------
  function editorView() {
    const cid = UI.edClub || S.user, c = S.clubs[cid];
    const up = (k, n) => `<div class="fac"><div><b>${n}</b><div class="mut sm">${IMG[k + ':' + cid] ? 'Slika je ubačena.' : 'Koristi se generisani prikaz.'}</div></div><div class="g2"><label style="display:block"><input type="file" accept="image/*" data-c="img" data-k="${k}" style="position:absolute;opacity:0;width:1px;height:1px"><span style="display:block;border:1px solid var(--line);border-radius:3px;padding:8px 12px;color:var(--ink);font-size:15px;cursor:pointer;text-align:center">Izaberi</span></label><button data-a="imgdel" data-k="${k}" ${IMG[k + ':' + cid] ? '' : 'disabled'}>Ukloni</button></div></div>`;
    return `<label>Klub<select id="ed-club" data-c="edclub">${Object.values(S.clubs).map(x => `<option value="${x.id}" ${x.id === cid ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <div class="card"><div class="hd">${crest(cid, 56)}${kit(cid, 56)}</div>
    <div class="g2"><label>Naziv<input type="text" id="ed-name" data-c="cf" data-k="name" value="${esc(c.name)}"></label><label>Skraćenica<input type="text" id="ed-short" data-c="cf" data-k="short" maxlength="4" value="${esc(c.short)}"></label>
    <label>Stadion<input type="text" id="ed-stadium" data-c="cf" data-k="stadium" value="${esc(c.stadium)}"></label><label>Grad<input type="text" id="ed-city" data-c="cf" data-k="city" value="${esc(c.city)}"></label>
    <label>Glavna boja<input type="color" id="ed-c1" data-c="cf" data-k="c1" value="${esc(c.c1)}" style="height:38px;width:100%"></label><label>Druga boja<input type="color" id="ed-c2" data-c="cf" data-k="c2" value="${esc(c.c2)}" style="height:38px;width:100%"></label></div>
    <label>Uzorak dresa<select id="ed-pat" data-c="cf" data-k="pat">${[['solid', 'Jednobojan'], ['stripes', 'Pruge'], ['halves', 'Polovine']].map(([k, n]) => `<option value="${k}" ${c.pat === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div class="card"><h3>Identitet</h3><div class="g2"><label>Nadimak<input type="text" id="ed-nick" data-c="cf" data-k="nick" value="${esc(c.nick)}"></label><label>Godina osnivanja<input type="number" id="ed-founded" data-c="st" data-k="founded" min="0" max="2030" value="${c.founded || ''}"></label><label>Gostujući dres<input type="color" id="ed-a1" data-c="cf" data-k="a1" value="${esc(c.a1)}" style="height:38px;width:100%"></label><label>Gostujući, druga boja<input type="color" id="ed-a2" data-c="cf" data-k="a2" value="${esc(c.a2)}" style="height:38px;width:100%"></label></div><div class="hd">${kit(cid, 48)}${kit(cid, 48, true)}</div></div>
    <div class="card"><h3>Izgled stadiona</h3><p class="mut sm" style="margin:0">Podesi tribine da odgovaraju stvarnom stadionu. Zapad je glavna tribina, sjever i jug su iza golova.</p>
    <div class="g2">${Object.keys(G.STANDS).map(k => `<label>${G.STANDS[k]}: mjesta<input type="number" id="ed-st-${k}" data-c="st" data-k="stands.${k}" min="0" max="20000" step="100" value="${c.stands[k]}"></label><label style="grid-auto-flow:column;justify-content:start;align-items:center;gap:8px;align-self:end;min-height:38px"><input type="checkbox" id="ed-rf-${k}" data-c="st" data-k="roof.${k}" ${c.roof[k] ? 'checked' : ''}> ${G.STANDS[k]} natkrivena</label>`).join('')}
    <label>Boja sjedala<input type="color" id="ed-s0" data-c="st" data-k="seat.0" value="${esc(c.seat[0])}" style="height:38px;width:100%"></label><label>Druga boja sjedala<input type="color" id="ed-s1" data-c="st" data-k="seat.1" value="${esc(c.seat[1])}" style="height:38px;width:100%"></label>
    <label style="grid-auto-flow:column;justify-content:start;align-items:center;gap:8px"><input type="checkbox" id="ed-track" data-c="st" data-k="track" ${c.track ? 'checked' : ''}> Atletska staza</label><label style="grid-auto-flow:column;justify-content:start;align-items:center;gap:8px"><input type="checkbox" id="ed-bowl" data-c="st" data-k="bowl" ${c.bowl ? 'checked' : ''}> Ovalne tribine iza golova</label>
    ${[['blocks', 'Stambene zgrade'], ['river', 'Rijeka'], ['hill', 'Brdo']].map(([k, n]) => `<label>${n}<select id="ed-sc-${k}" data-c="st" data-k="scen.${k}">${[['', 'Nema'], ['W', 'Iza zapada'], ['E', 'Iza istoka'], ['N', 'Iza sjevera'], ['S', 'Iza juga'], ['EN', 'Istok i sjever'], ['WS', 'Zapad i jug']].map(([v, t]) => `<option value="${v}" ${c.scen[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`).join('')}</div>
    <button data-a="edview" data-id="${cid}">Pogledaj stadion u 3D</button></div>
    <div class="card"><h3>Slike s tvog uređaja</h3>${up('crest', 'Grb')}${up('kit', 'Dres')}${up('stad', 'Fotografija stadiona')}<p class="mut sm" style="margin:0">Slike ostaju sačuvane u ovom pregledniku.</p></div>
    <div class="card"><h3>Uvoz rostera</h3><label>Jedan igrač po redu: broj, pozicija (GK, DF, MF, FW), država, ime<textarea id="ed-roster" rows="5" placeholder="9, FW, BIH, Ime Prezime"></textarea></label><label style="grid-auto-flow:column;justify-content:start;align-items:center;gap:8px"><input type="checkbox" id="ed-repl"> Zamijeni postojeći roster</label><button data-a="import">Uvezi igrače</button></div>
    <div class="card"><h3>Paket podataka</h3><p class="mut sm" style="margin:0">Paket sadrži sve ubačene slike (grbove, dresove, stadione), a po želji i trenutnu igru s bazom. Tako drugi igrač dobije isto što i ti. ${DESK ? '' : 'Izvoz u datoteku radi u desktop verziji igre.'}</p><div class="g2"><button data-a="packOut" data-v="img" ${DESK ? '' : 'disabled'}>Izvezi slike</button><button data-a="packOut" data-v="all" ${DESK ? '' : 'disabled'}>Izvezi slike i igru</button></div><label style="display:block"><input type="file" accept=".json,application/json" data-c="pack" style="position:absolute;opacity:0;width:1px;height:1px"><span style="display:block;border:1px solid var(--line);border-radius:3px;padding:8px 12px;color:var(--ink);font-size:15px;cursor:pointer;text-align:center">Uvezi paket</span></label></div>
    <div class="card flush"><div class="sect">Igrači (dodirni za uređivanje)</div>${G.squad(S, cid).sort((a, b) => G.ovr(b) - G.ovr(a)).map(p => prow(p, { extra: p.age, act: 'pedit' })).join('')}</div>`;
  }

  // ---------- modal ----------
  function modalHtml() {
    const m = UI.modal; if (!m) return '';
    let h = '';
    if (m.t === 'player') h = playerModal(m);
    if (m.t === 'results') h = `<h2>${wkName(m.wk)}</h2><table>${m.wk.matches.map(fixRow).join('')}</table><button class="pri" data-a="close">Dalje</button>`;
    if (m.t === 'confirm') h = `<h2>${esc(m.title)}</h2><p style="margin:0">${esc(m.text)}</p><div class="g2"><button data-a="close">Odustani</button><button class="pri" data-a="confirmYes">Potvrdi</button></div>`;
    if (m.t === 'slot') { const c = me(), role = G.FORM[c.tactics.form][m.i][0], ps = G.squad(S, c.id).filter(G.avail).sort((a, b) => G.eff(b, role) - G.eff(a, role)); const fl = p => { const x = G.fitOf(p.role, role); return x === 1 ? 'prirodna pozicija' : x >= .9 ? 'može igrati' : 'nije mu pozicija'; }; const where = p => { const l = loc(c, p.id); return l[0] === 'L' ? 'u 11' : l[0] === 'B' ? 'klupa' : 'van'; };
      h = `<h2>${role} · ${G.ROLES[role].n}</h2><div class="card flush">${phdr()}${ps.map(p => prow(p, { act: 'slotpick', i: m.i, tag: p.role, sub: fl(p) + ' · ' + where(p) })).join('')}</div><button data-a="close">Zatvori</button>`; }
    return `<div class="modal" data-a="closeBg"><div class="box" role="dialog" aria-modal="true">${h}</div></div>`;
  }
  function playerModal(m) {
    const p = S.players[m.id]; if (!p) return '<p>Igrač više nije u bazi.</p><button data-a="close">Zatvori</button>';
    const mine = p.club === S.user, c = S.clubs[p.club], keys = p.role === 'GK' ? ['gk', 'phy', 'pas', 'pac'] : G.ATTRS.filter(k => k !== 'gk');
    let act = '';
    if (m.edit) {
      act = `<div class="g2"><label>Ime<input type="text" id="pe-name" value="${esc(p.name)}"></label><label>Broj<input type="number" id="pe-num" min="1" max="99" value="${p.num}"></label><label>Pozicija<select id="pe-role">${Object.keys(G.ROLES).map(r => `<option ${r === p.role ? 'selected' : ''} value="${r}">${r} · ${G.ROLES[r].n}</option>`).join('')}</select></label><label>Godine<input type="number" id="pe-age" min="15" max="42" value="${p.age}"></label><label>Država<input type="text" id="pe-nat" maxlength="3" value="${esc(p.nat)}"></label><label>Potencijal<input type="number" id="pe-pot" min="30" max="95" value="${p.pot}"></label>${G.ATTRS.map(k => `<label>${G.ATTR_NAME[k]}<input type="number" id="pe-${k}" min="5" max="95" value="${p.a[k]}"></label>`).join('')}</div><div class="g2"><button data-a="pdel" data-id="${p.id}">Obriši igrača</button><button class="pri" data-a="psave" data-id="${p.id}">Sačuvaj</button></div>`;
    } else if (mine && p.youth) act = `<div class="g2"><button data-a="prel" data-id="${p.id}">Otpusti</button><button class="pri" data-a="promote" data-id="${p.id}">U prvi tim</button></div>`;
    else if (mine) act = `<div class="hd"><span class="mut sm">Produži ugovor (plata oko ${G.fmt(Math.max(p.wage, Math.round(G.wageDemand(p) * 1.1)))} sedm.)</span></div><div class="g3">${[1, 2, 3].map(y => `<button data-a="renew" data-id="${p.id}" data-v="${y}">${y} god.</button>`).join('')}</div><div class="g2"><button data-a="plist" data-id="${p.id}">${p.listed ? 'Skini s transfer liste' : 'Na transfer listu'}</button><button data-a="prel" data-id="${p.id}">Otpusti (${short(p.wage * 8)} KM)</button></div>`;
    else act = `<div class="g2">${p.club ? `<label>Odšteta (KM)<input type="number" id="bid-fee" step="1000" min="0" value="${m.fee != null ? m.fee : Math.round(G.value(p) * 1.05 / 1000) * 1000}"></label>` : '<div class="mut sm" style="align-self:center">Slobodan igrač, bez odštete.</div>'}<label>Plata sedmično (KM)<input type="number" id="bid-wage" step="10" min="0" value="${G.askWage(S, p)}"></label></div>${m.note ? `<p class="bad" style="margin:0">${esc(m.note)}</p>` : ''}<div class="g2"><button data-a="pshort" data-id="${p.id}">${S.short.includes(p.id) ? 'Ukloni iz izbora' : 'U uži izbor'}</button><button class="pri" data-a="bid" data-id="${p.id}">${p.club ? 'Pošalji ponudu' : 'Ponudi ugovor'}</button></div>`;
    return `<div class="hd"><div><h2>${esc(p.name)}</h2><div class="mut sm">${G.ROLES[p.role].n} · ${p.age} god. · ${esc(p.nat)} · ${c ? esc(c.name) : 'slobodan igrač'}${p.youth ? ' (omladinac)' : ''}</div></div><div class="fact" style="min-width:64px"><b>${G.ovr(p)}</b><span>pot. ${p.pot}</span></div></div>
    ${keys.map(k => `<div class="attr"><span>${G.ATTR_NAME[k]}</span><span class="bar"><i class="${p.a[k] < 50 ? 'vlo' : p.a[k] < 65 ? 'lo' : ''}" style="width:${p.a[k]}%"></i></span><b>${p.a[k]}</b></div>`).join('')}
    <div class="g3"><div class="fact"><b>${short(G.value(p))}</b><span>vrijednost KM</span></div><div class="fact"><b>${p.wage}</b><span>plata sedm.</span></div><div class="fact"><b>${p.contract} g.</b><span>ugovor</span></div></div>
    <div class="g3"><div class="fact"><b>${p.apps}</b><span>nastupa</span></div><div class="fact"><b>${p.g} / ${p.as}</b><span>golovi / asist.</span></div><div class="fact"><b>${p.apps ? (p.rs / p.apps).toFixed(2) : '-'}</b><span>prosj. ocjena</span></div></div>
    <p class="mut sm" style="margin:0">Kondicija ${Math.round(p.fit)}%, moral ${Math.round(p.mor)}%${p.inj ? ', povrijeđen još ' + p.inj + ' sedm.' : ''}${p.susp ? ', suspendovan' : ''}.</p>${act}
    <div class="g2"><button data-a="ptoggle">${m.edit ? 'Nazad' : 'Uredi podatke'}</button><button data-a="close">Zatvori</button></div>`;
  }

  // ---------- render ----------
  const VIEWS = { builder: builderView, sponsors: sponsorsView, trophies: trophiesView, assets: assetsView, clubs: clubsView, club: () => clubPage(S, S.clubs[UI.club] ? UI.club : S.user, false), home: homeView, board: boardView, finance: financeView, stadium: stadiumView, squad: squadView, tactics: tacticsView, training: trainingView, youth: youthView, trans: transView, table: tableView, fixtures: fixturesView, stats: statsView, cup: cupView, hist: histView, editor: editorView };
  function render() {
    const app = $('#app');
    if (window.APP.disposeStadium) window.APP.disposeStadium();
    if (!S) { app.innerHTML = startView(); if (window.APP.mountStadium) { if (UI.club && UI.club3d) window.APP.mountStadium($('#st3d'), ctx().clubs[UI.club], ctx()); else if (!UI.club && !UI.pickClub) { const ids = ['cel', 'sar', 'zel', 'bor']; window.APP.mountStadium($('#st3d'), ctx().clubs[ids[Math.floor(Math.random() * ids.length)]], ctx()); } } return; }
    if (UI.match) return;
    if (S.summary) { app.innerHTML = summaryView() + modalHtml(); return; }
    if (S.sacked) { app.innerHTML = sackedView() + modalHtml(); return; }
    if (S.intro) { app.innerHTML = introView() + modalHtml(); return; }
    if (!VIEWS[UI.view]) UI.view = 'home';
    app.innerHTML = sideBar() + '<div class="wrap">' + topBar() + '<main class="' + (UI.anim ? 'scr' : '') + '">' + VIEWS[UI.view]() + '</main></div>' + navBar() + '<div class="keys"><span><b>Space</b>Nastavi</span><span><b>Esc</b>Nazad</span></div>' + modalHtml(); UI.anim = false;
    window.APP.onStadiumPick = null; if ((UI.view === 'builder' || UI.view === 'editor') && !ADMIN) UI.view = 'home';
    if (UI.view === 'stadium' && window.APP.mountStadium) window.APP.mountStadium($('#st3d'), me(), S);
    if (UI.view === 'builder' && window.APP.mountStadium) { const bc = S.clubs[UI.edClub || S.user]; window.APP.mountStadium($('#st3d'), bc, S);
      window.APP.onStadiumPick = (x, z) => { const sc = bc.scen || (bc.scen = {}), objs = sc.objs || (sc.objs = []), tool = UI.bt || 'sel'; if (Math.abs(x) > 1200 || Math.abs(z) > 1200) return;
        if (tool === 'sel') { let bi = -1, bd = 1e9; objs.forEach((o, i) => { const d = Math.hypot(o.x - x, o.z - z) - ({ blok: 12, brdo: 45, cesta: 20, parking: 20 }[o.t] || 0) * (o.s || 1); if (d < bd) { bd = d; bi = i; } }); if (bi < 0 || bd > 18) { UI.bsel = null; if (!objs.length) toast('Još nema objekata. Postavi novi ili pretvori postojeće.'); return render(); } UI.bsel = bi; return render(); }
        if (tool === 'move') { const o = objs[UI.bsel]; if (o) { o.x = x; o.z = z; } UI.bt = 'sel'; flush(); return render(); }
        if (objs.length >= 700) return toast('Najviše 700 objekata po stadionu.'); const ob = { t: tool, x, z, r: UI.br || 0, s: UI.bs || 1 }; if (tool === 'natpis') ob.txt = (UI.btxt || '').slice(0, 30); objs.push(ob); UI.bsel = objs.length - 1;
        flush(); render(); }; }
    if (UI.view === 'club' && UI.club3d && window.APP.mountStadium) window.APP.mountStadium($('#st3d'), S.clubs[UI.club] || me(), S);
  }
  const bpartCfg = () => { const c = S.clubs[UI.edClub || S.user], sc = c.scen || (c.scen = {}), ps = sc.parts || (sc.parts = {}), k = UI.bpart || 'cesta'; return ps[k] || (ps[k] = {}); };
  const bobj = () => { const c = S.clubs[UI.edClub || S.user]; return c.scen && c.scen.objs && UI.bsel != null ? c.scen.objs[UI.bsel] : null; };
  // uvoz paketa slika i baze; fill = dodaj samo ono cega jos nema (automatski uvoz ne gazi rucno ubacene slike)
  function importPack(p, fill) { let n = 0; if (!p || p.pack !== 'premijer-manager-bih') return -1; if (p.db && p.db.clubs) { for (const id in p.db.clubs) if (!fill || !DB.clubs[id]) DB.clubs[id] = p.db.clubs[id]; Store.set('db', clone(DB)); PRE = null; if (S) applyDB(S, false); } for (const k in (p.images || {})) { if (typeof p.images[k] === 'string' && p.images[k].startsWith('data:image/') && (!fill || !IMG[k])) { IMG[k] = p.images[k]; Store.set('img:' + k, p.images[k]); n++; } } return n; }
  // kratki zvukovi interfejsa (klik i prelazak misem), mogu se iskljuciti
  const SND = { on: true, ctx: null, last: null, play(f, d, v) { if (!this.on) return; try { const c = this.ctx || (this.ctx = new (window.AudioContext || window.webkitAudioContext)()), o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v || .05, c.currentTime); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + d); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + d); } catch (e) { } } };
  document.addEventListener('click', e => { if (e.target.closest('button,[data-a],.tbtn2,.t2l')) SND.play(640, .08, .05); }, true);
  document.addEventListener('mouseover', e => { const t = e.target.closest('.t2i,.sg,.hub>*'); if (t && t !== SND.last) { SND.last = t; SND.play(960, .04, .018); } });
  const tgt = () => UI.view === 'builder' ? S.clubs[UI.edClub || S.user] : me();
  const done = r => { if (r && r.msg) toast(r.msg); save(); render(); };

  const A = {
    noop() { }, quit() { window.close(); }, quitGame() { flush(); setTimeout(() => window.close(), 350); }, pickClub() { UI.pickClub = !UI.pickClub; render(); window.scrollTo(0, 0); }, club(d) { UI.club = d.id || null; UI.club3d = false; if (S) UI.view = 'club'; render(); window.scrollTo(0, 0); }, club3d() { UI.club3d = true; render(); },
    edit(d) { UI.edClub = d.id; UI.view = 'editor'; render(); window.scrollTo(0, 0); }, edview(d) { UI.club = d.id; UI.club3d = true; UI.view = 'club'; render(); window.scrollTo(0, 0); },
    roof(d) { done(G.roofStand(S, d.v)); },
    packOut(d) { const pack = { pack: 'premijer-manager-bih', v: 1, db: clone(DB), images: IMG, save: d.v === 'all' ? S : null }, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(pack)], { type: 'application/json' })); a.download = d.v === 'all' ? 'premijer-manager-paket-igra.json' : 'premijer-manager-paket-slike.json'; document.body.appendChild(a); a.click(); a.remove(); toast('Paket je izvezen u mapu za preuzimanja.'); },
    work(d) { done(G.standWork(S, d.v, d.k)); },
    fence(d) { const c = tgt(); G.ensureSx(c); c.sx[d.v].fence = +d.k; done(); },
    cxRoof(d) { const c = tgt(); if (!c.cx) c.cx = {}; const x = c.cx[d.v] || (c.cx[d.v] = {}), cur = x.roof == null ? (c.roof[d.v[1]] && c.roof[d.v[0]]) : x.roof; x.roof = !cur; done(); },
    cxFence(d) { const c = tgt(); if (!c.cx) c.cx = {}; (c.cx[d.v] || (c.cx[d.v] = {})).fence = +d.k; done(); },
    bcorner(d) { const c = tgt(); G.ensureSx(c); c.corners[d.v] = !c.corners[d.v]; c.cap = G.capOf(c); done(); },
    track() { const c = me(); if (c.track) { c.track = false; return done({ msg: 'Atletska staza je uklonjena.' }); } if (c.money - c.tbudget < 250e3) return toast('Nedovoljno sredstava.'); c.money -= 250e3; c.track = true; done({ msg: 'Atletska staza je izgrađena.' }); },
    pyro() { if (!window.APP.stadiumPyro(30)) toast('Bakljada trenutno nije moguća.'); },
    btool(d) { UI.bt = d.v; render(); },
    bmv(d) { const o = bobj(); if (!o) return; o.x += +d.x; o.z += +d.z; flush(); render(); },
    bedit(d) { const o = bobj(); if (!o) return; if (d.k === 'r') o.r = +((((o.r || 0) + (+d.v) * Math.PI / 12) % (Math.PI * 2)).toFixed(3)); else o.s = Math.max(.3, Math.min(4, +((o.s || 1) * (+d.v > 0 ? 1.15 : 1 / 1.15)).toFixed(2))); flush(); render(); },
    bdel() { const c = tgt(), o = bobj(); if (!o) return; c.scen.objs.splice(UI.bsel, 1); UI.bsel = null; flush(); render(); },
    bdup() { const c = tgt(), o = bobj(); if (!o) return; c.scen.objs.push(Object.assign({}, o, { x: o.x + 12, z: o.z + 12 })); UI.bsel = c.scen.objs.length - 1; flush(); render(); },
    bconv() { const c = tgt(), sc = c.scen || (c.scen = {}), au = window.APP.stadiumAuto().filter(o => sc.auto !== false || o.t === 'blok'); if (!au.length) return toast('Nema automatskih objekata za pretvaranje.'); sc.objs = (sc.objs || []).concat(au).slice(0, 700); sc.auto = false; sc.blocks = ''; UI.bt = 'sel'; UI.bsel = null; flush(); render(); toast('Pretvoreno objekata: ' + au.length + '. Sada je svaki pojedinačno uređiv.'); },
    bseats(d) { const c = tgt(); c.stands[d.v] = Math.max(0, Math.min(30000, c.stands[d.v] + (+d.k))); c.cap = G.capOf(c); flush(); render(); },
    bopt(d) { const c = tgt(); G.ensureSx(c); if (d.k === 'roof') c.roof[d.v] = !c.roof[d.v]; else c.sx[d.v][d.k] = !c.sx[d.v][d.k]; flush(); render(); },
    bflag(d) { const c = tgt(); c[d.v] = !c[d.v]; flush(); render(); },
    bpart(d) { UI.bpart = d.v; render(); }, bcity(d) { const c = tgt(); (c.scen || (c.scen = {})).city = +d.v; flush(); render(); },
    bpmv(d) { const p = bpartCfg(); p.x = (p.x || 0) + (+d.x); p.z = (p.z || 0) + (+d.z); flush(); render(); },
    bprot() { const p = bpartCfg(); p.r = ((p.r || 0) + Math.PI / 2) % (Math.PI * 2); flush(); render(); },
    bpoff() { const p = bpartCfg(); p.off = !p.off; flush(); render(); },
    bpreset() { const c = tgt(); if (c.scen && c.scen.parts) delete c.scen.parts[UI.bpart || 'cesta']; flush(); render(); },
    brotall() { const c = tgt(), sc = c.scen || (c.scen = {}), mp = { W: 'S', S: 'E', E: 'N', N: 'W' }, ps = sc.parts || (sc.parts = {}); ['blocks', 'river', 'hill'].forEach(k => { if (sc[k]) sc[k] = sc[k].split('').map(x => mp[x] || x).join(''); }); ['cesta', 'parking', 'trening', 'grad'].forEach(k => { const p = ps[k] || (ps[k] = {}); p.r = ((p.r || 0) + Math.PI / 2) % (Math.PI * 2); const x = p.x || 0, z = p.z || 0; p.x = z; p.z = -x; }); (sc.objs || []).forEach(o => { const x = o.x, z = o.z; o.x = z; o.z = -x; o.r = +((((o.r || 0) + Math.PI / 2) % (Math.PI * 2)).toFixed(3)); }); flush(); render(); toast('Okolina je okrenuta za 90°.'); }, brot(d) { UI.br = ((UI.br || 0) + (+d.v) * Math.PI / 4) % (Math.PI * 2); render(); }, bsize(d) { UI.bs = Math.max(.5, Math.min(2.5, +((UI.bs || 1) + (+d.v) * .25).toFixed(2))); render(); },
    bundo() { const c = S.clubs[UI.edClub || S.user]; if (c.scen && c.scen.objs) c.scen.objs.pop(); UI.bsel = null; flush(); render(); }, bclear() { const c = S.clubs[UI.edClub || S.user]; if (c.scen) c.scen.objs = []; UI.bsel = null; flush(); render(); }, bauto(d) { const c = S.clubs[UI.edClub || S.user]; (c.scen || (c.scen = {})).auto = d.v === '1'; flush(); render(); }, corner(d) { done(G.buildCorner(S, d.v)); },
    newgame(d) { S = applyDB(G.newGame(d.id), true); SLOT = 's' + Date.now(); PRE = null; UI.club = null; UI.club3d = false; UI.view = 'home'; UI.modal = null; UI.step = 1; save(); render(); window.scrollTo(0, 0); },
    backStart() { clearTimeout(saveT); if (SLOT) { Store.del('save:' + SLOT); SAVES = SAVES.filter(x => x.id !== SLOT); Store.set('saves', clone(SAVES)); } S = null; SLOT = null; UI.pickClub = true; render(); },
    snd() { SND.on = !SND.on; Store.set('snd', SND.on ? 1 : 0); render(); },
    mainMenu() { flush(); S = null; SLOT = null; PRE = null; UI.drawer = false; UI.pickClub = false; UI.ts = ''; UI.modal = null; UI.club = null; render(); window.scrollTo(0, 0); },
    ts(d) { UI.ts = d.v; UI.delAsk = null; render(); },
    loadSlot(d) { Store.get('save:' + d.v).then(sv => { if (!sv || !sv.clubs) { SAVES = SAVES.filter(x => x.id !== d.v); Store.set('saves', clone(SAVES)); toast('Ova karijera se ne može učitati.'); return render(); } try { S = applyDB(G.migrate(sv), false); } catch (e) { S = null; return toast('Ova karijera se ne može učitati.'); } SLOT = d.v; PRE = null; UI.ts = ''; UI.view = 'home'; UI.club = null; render(); window.scrollTo(0, 0); }); },
    delSlot(d) { if (UI.delAsk !== d.v) { UI.delAsk = d.v; return render(); } Store.del('save:' + d.v); SAVES = SAVES.filter(x => x.id !== d.v); Store.set('saves', clone(SAVES)); UI.delAsk = null; render(); },
    login() { const u = $('#ad-user').value.trim().toLowerCase(), pw = $('#ad-pass').value; if (u !== ADMIN_USER || pw !== ADMIN_PASS) return toast('Pogrešno korisničko ime ili lozinka.'); ADMIN = true; Store.set('admin', 1); UI.ts = ''; render(); toast('Prijavljen si kao admin.'); },
    logout() { ADMIN = false; Store.del('admin'); render(); },
    adminDb() { S = applyDB(G.newGame('cel'), true); S.intro = false; S.sandbox = true; SLOT = null; PRE = null; UI.edClub = 'cel'; UI.view = 'builder'; render(); window.scrollTo(0, 0); },
    intro(d) { if (UI.step === 1) { const n = $('#mgr-name').value.trim(); if (!n) return toast('Upiši ime menadžera.'); S.mgr.name = n.slice(0, 40); } UI.step = +d.v; save(); render(); window.scrollTo(0, 0); },
    introDone() { S.intro = false; UI.step = 1; UI.view = 'home'; done(); window.scrollTo(0, 0); },
    sumDone() { const sacked = S.summary.sacked; S.summary = null; if (!sacked) { S.intro = true; UI.step = 2; } done(); window.scrollTo(0, 0); },
    shift(d) { done(G.shiftBudget(S, +d.v)); }, inject() { done(G.inject(S, 100000000)); },
    confirmYes() { const y = UI.modal.yes; UI.modal = null; y(); save(); render(); },
    nav(d) { UI.anim = UI.view !== d.v; UI.view = d.v; UI.club3d = false; if (d.v === 'myclub') { UI.view = 'club'; UI.club = S.user; } UI.sel = null; UI.drawer = false; if (d.t) UI.tab[d.v === 'tactics' ? 'tact' : 'trans'] = d.t; render(); window.scrollTo(0, 0); },
    drawer() { UI.drawer = !UI.drawer; render(); },
    tab(d) { UI.tab[d.k] = d.v; render(); },
    close() { UI.modal = null; render(); }, closeBg(d, e) { if (e.target.classList.contains('modal')) { UI.modal = null; render(); } },
    next() {
      UI.drawer = false;
      const f = G.userFixture(S);
      if (f) { const ok = G.lineupOk(S, me()); const m = G.startUserMatch(S); if (!ok) toast('Sastav je bio nepotpun, popunjen je automatski.'); UI.modal = null; window.APP.startMatch(m); }
      else { const wk = S.cal[S.week]; G.playWeek(S, null); UI.rd = null; UI.modal = wk.matches.length ? { t: 'results', wk } : null; save(); render(); }
    },
    auto() { G.autoLineup(S, me()); UI.sel = null; done({ msg: 'Sastav je složen automatski.' }); },
    pick(d) { if (!UI.sel) { UI.sel = d.id; render(); return; } if (UI.sel !== d.id) swapPlayers(UI.sel, d.id); UI.sel = null; save(); render(); },
    pickslot(d) { const c = me(); if (!UI.sel) { UI.modal = { t: 'slot', i: +d.i }; return render(); } const p = S.players[UI.sel]; if (!G.avail(p)) return toast('Igrač nije dostupan.'); assignSlot(+d.i, UI.sel); UI.sel = null; save(); render(); },
    slot(d) { UI.modal = { t: 'slot', i: +d.i }; render(); },
    slotpick(d) { assignSlot(+d.i, d.id); UI.modal = null; done(); },
    pinfo(d) { UI.modal = { t: 'player', id: d.id }; render(); }, pedit(d) { UI.modal = { t: 'player', id: d.id, edit: true }; render(); },
    ptoggle() { UI.modal.edit = !UI.modal.edit; render(); },
    form(d) { const c = me(); c.tactics.form = d.v; G.autoLineup(S, c, true); done(); },
    tact(d) { me().tactics[d.k] = +d.v; if (UI.match) window.APP.matchRefresh(); else done(); },
    rd(d) { UI.rd = +d.v; render(); }, posf(d) { UI.posF = d.v; render(); },
    bid(d) { const fee = $('#bid-fee') ? +$('#bid-fee').value || 0 : 0, wage = +$('#bid-wage').value || 0; const r = G.bid(S, d.id, fee, wage); if (r.ok) UI.modal = null; else { UI.modal.note = r.msg; if (r.counter) UI.modal.fee = r.counter; else UI.modal.fee = fee; } done(r.ok ? r : null); },
    pshort(d) { const i = S.short.indexOf(d.id); if (i >= 0) S.short.splice(i, 1); else S.short.push(d.id); done(); },
    offYes(d) { const r = G.acceptOffer(S, +d.i); done(r && !r.ok ? r : { msg: 'Transfer je završen.' }); }, offNo(d) { S.offers.splice(+d.i, 1); done(); },
    renew(d) { done(G.renew(S, d.id, +d.v)); }, plist(d) { const p = S.players[d.id]; p.listed = !p.listed; done(); },
    prel(d) { const p = S.players[d.id]; UI.modal = { t: 'confirm', title: 'Otpusti igrača', text: p.name + ' napušta klub' + (p.youth ? '.' : ', uz otpremninu ' + G.fmt(p.wage * 8) + '.'), yes: () => toast(G.release(S, d.id).msg) }; render(); },
    promote(d) { UI.modal = null; done(G.promote(S, d.id)); },
    upg(d) { done(G.upgrade(S, d.v)); }, expand(d) { done(G.expand(S, d.v)); },
    sview(d) { if (window.APP.stadiumView(d.v) === false) toast(d.v === 'trening' ? 'Trening centar još nije izgrađen.' : 'Ovaj pogled trenutno nije dostupan.'); }, reftip(d) { done(G.setRef(S, +d.v)); },
    spSign(d) { done(G.signSponsor(S, d.v)); }, spDrop(d) { UI.modal = { t: 'confirm', title: 'Raskid ugovora', text: 'Raskid se plaća šest sedmičnih iznosa.', yes: () => toast(G.dropSponsor(S, d.v).msg || '') }; render(); }, assetDel(d) { delete IMG[d.v]; Store.del('img:' + d.v); render(); }, snight() { const r = window.APP.stadiumNight(); if (r === null) toast('Za noćni prikaz stadion mora imati reflektore.'); },
    ticket(d) { const c = me(); c.ticket = Math.max(2, Math.min(30, c.ticket + +d.v)); done(); },
    tfocus(d) { me().trainFocus = +d.v; done(); }, tint(d) { me().trainInt = +d.v; done(); },
    take(d) { G.takeClub(S, d.id); UI.view = 'home'; S.intro = true; UI.step = 2; done(); },
    psave(d) {
      const p = S.players[d.id], v = id => $('#pe-' + id).value, n = (id, a, b) => Math.max(a, Math.min(b, Math.round(+v(id)) || a));
      p.name = v('name').trim().slice(0, 40) || p.name; p.num = n('num', 1, 99); p.role = G.ROLES[v('role')] ? v('role') : p.role; p.age = n('age', 15, 42); p.nat = v('nat').toUpperCase().slice(0, 3) || 'BIH';
      G.ATTRS.forEach(k => p.a[k] = n(k, 5, 95)); p.pot = Math.max(G.ovr(p), n('pot', 30, 95)); UI.modal.edit = false; done({ msg: 'Igrač je sačuvan.' });
    },
    pdel(d) { const p = S.players[d.id]; UI.modal = { t: 'confirm', title: 'Obriši igrača', text: p.name + ' se briše iz baze.', yes: () => { const c = S.clubs[p.club]; delete S.players[d.id]; const fi = S.free.indexOf(d.id); if (fi >= 0) S.free.splice(fi, 1); S.short = S.short.filter(x => x !== d.id); if (c) { if (c.id === S.user) { c.lineup = c.lineup.map(x => x === d.id ? null : x); c.bench = c.bench.filter(x => x !== d.id); } else G.autoLineup(S, c); } } }; render(); },
    import() { const cid = UI.edClub || S.user, n = G.importRoster(S, cid, $('#ed-roster').value, $('#ed-repl').checked); done({ msg: n ? 'Uvezeno igrača: ' + n + '.' : 'Nijedan red nije prepoznat. Format: broj, pozicija, država, ime.' }); },
    imgdel(d) { const k = d.k + ':' + (UI.edClub || S.user); delete IMG[k]; Store.del('img:' + k); render(); }
  };
  document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el) return; const fn = A[el.dataset.a] || (window.APP.MA && window.APP.MA[el.dataset.a]); if (fn) fn(el.dataset, e); });
  document.addEventListener('keydown', e => { if (!S && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { const its = [...document.querySelectorAll('.t2i')]; if (its.length) { e.preventDefault(); const i = its.indexOf(document.activeElement); its[(i + (e.key === 'ArrowDown' ? 1 : -1) + its.length) % its.length].focus(); } }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.prow[data-a],.slot[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } if (e.key === 'Escape') { if (UI.modal) { UI.modal = null; render(); } else if (UI.drawer) { UI.drawer = false; render(); } else if (S && !UI.match && UI.view !== 'home') A.nav({ v: 'home' }); } if (e.key === ' ' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) && !e.target.matches('.prow,.slot')) { e.preventDefault(); if (UI.match) { const b = document.querySelector('[data-a="mrun"],[data-a="mend"]'); if (b) b.click(); } else if (UI.modal && UI.modal.t === 'results') { UI.modal = null; render(); } else if (S && !UI.modal && !S.intro && !S.summary && !S.sacked) A.next(); } });
  document.addEventListener('change', e => {
    const el = e.target.closest('[data-c]'); if (!el || (!S && el.dataset.c !== 'pack')) return; const cid = S ? (UI.edClub || S.user) : null, c = S ? S.clubs[cid] : null;
    if (el.dataset.c === 'edclub') { UI.edClub = el.value; UI.bsel = null; render(); }
    if (el.dataset.c === 'btxt') { UI.btxt = el.value.slice(0, 30); return; }
    if (el.dataset.c === 'bseltxt') { const o = bobj(); if (o) { o.txt = el.value.slice(0, 30); flush(); render(); } return; }
    if (el.dataset.c === 'role') { me()[el.dataset.k] = el.value || null; save(); render(); }
    if (el.dataset.c === 'st') { const path = el.dataset.k.split('.'); let o = c; for (let i = 0; i < path.length - 1; i++) o = o[path[i]]; const k = path[path.length - 1]; o[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? Math.max(0, Math.min(+el.max || 20000, Math.round(+el.value) || 0)) : el.value; c.cap = G.capOf(c); save(); render(); }
    if (el.dataset.c === 'pack' && el.files[0]) { const fr = new FileReader(); fr.onload = () => { let p; try { p = JSON.parse(fr.result); } catch (e) { p = null; } if (!p || p.pack !== 'premijer-manager-bih') return toast('Ovo nije paket za Premijer manager.'); let n = 0; if (p.db && p.db.clubs) { for (const id in p.db.clubs) DB.clubs[id] = p.db.clubs[id]; Store.set('db', clone(DB)); PRE = null; if (S) applyDB(S, false); } for (const k in (p.images || {})) { if (typeof p.images[k] === 'string' && p.images[k].startsWith('data:image/')) { IMG[k] = p.images[k]; Store.set('img:' + k, p.images[k]); n++; } } if (p.save && p.save.clubs && p.save.players && !S) { try { S = applyDB(G.migrate(p.save), false); SLOT = 's' + Date.now(); UI.view = 'home'; flush(); } catch (x) { S = null; } toast('Uvezeno slika: ' + n + ', i sačuvana igra.'); render(); } else if (p.save && p.save.clubs && p.save.players) { UI.modal = { t: 'confirm', title: 'Uvoz igre', text: 'Paket sadrži sačuvanu igru. Zamijeniti trenutnu igru onom iz paketa? Slike su već uvezene (' + n + ').', yes: () => { flush(); S = applyDB(G.migrate(p.save), false); SLOT = 's' + Date.now(); UI.view = 'home'; } }; render(); } else { toast('Uvezeno slika: ' + n + '.'); render(); } }; fr.readAsText(el.files[0]); return; }
    if (el.dataset.c === 'spname') { G.renameSponsor(S, el.dataset.k, el.value); save(); render(); return; }
    if (el.dataset.c === 'asset' && el.files[0]) { const key = el.dataset.key, max = +el.dataset.max || 256, fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); const url = max > 600 ? cv.toDataURL('image/jpeg', .82) : cv.toDataURL('image/png'); IMG[key] = url; Store.set('img:' + key, url); toast('Slika je ubačena.'); render(); }; im.onerror = () => toast('Ovu sliku nije moguće učitati. Probaj PNG ili JPG.'); im.src = fr.result; }; fr.readAsDataURL(el.files[0]); return; }
    if (el.dataset.c === 'fan') { const sc = c.scen || (c.scen = {}), fn = sc.fan || (sc.fan = {}), k = el.dataset.k; if (k === 'name') fn.name = el.value.trim().slice(0, 28); else fn[k] = el.value.split('\n').map(x => x.trim().slice(0, 28)).filter(Boolean).slice(0, k === 'ban' ? 5 : 4); flush(); render(); return; }
    if (el.dataset.c === 'cf') { const k = el.dataset.k; let v = el.value.trim(); if (!v) return; if (k === 'short') v = v.toUpperCase().slice(0, 4); c[k] = v.slice(0, 60); save(); render(); }
    if (el.dataset.c === 'img' && el.files[0]) {
      const k = el.dataset.k, max = k === 'stad' ? 1280 : 256, fr = new FileReader();
      fr.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); const url = k === 'stad' ? cv.toDataURL('image/jpeg', .82) : cv.toDataURL('image/png'); IMG[k + ':' + cid] = url; Store.set('img:' + k + ':' + cid, url); toast('Slika je ubačena.'); render(); }; im.onerror = () => toast('Ovu sliku nije moguće učitati. Probaj PNG ili JPG.'); im.src = fr.result; };
      fr.readAsDataURL(el.files[0]);
    }
  });

  window.APP = { get S() { return S; }, UI, IMG, esc, crest, toast, save, render, tacticsControls, fitbar, lum, me };
  (async function boot() {
    await Store.open();
    const keys = await Store.keys();
    for (const k of keys) if (String(k).startsWith('img:')) IMG[k.slice(4)] = await Store.get(k);
    SAVES = ((await Store.get('saves')) || []).filter(x => x && x.id); const d0 = await Store.get('db'); if (d0 && d0.clubs) DB = d0; ADMIN = !!(await Store.get('admin'));
    const s = await Store.get('save'); // stari format s jednom igrom: prebaci u prvu karijeru
    if (s && s.clubs && s.players) { try { const g = G.migrate(s), id = 's' + Date.now(), c = g.clubs[g.user]; Store.set('save:' + id, clone(g)); SAVES.unshift({ id, cid: g.user, club: c.name, mgr: (g.mgr && g.mgr.name) || '', season: g.season, t: Date.now() }); Store.set('saves', clone(SAVES)); Store.del('save'); } catch (e) { } }
    SAVES.sort((a, b) => b.t - a.t); { const sv = await Store.get('snd'); if (sv === 0) SND.on = false; }
    try { const q = new URLSearchParams(location.search), pu = q.get('pack'), ps = q.get('ps'); if (pu && ps && (await Store.get('packStamp')) !== ps) { const x = new XMLHttpRequest(); x.open('GET', pu); x.onload = () => { let p; try { p = JSON.parse(x.responseText); } catch (e) { p = null; } const n = importPack(p, true); if (n >= 0) { Store.set('packStamp', ps); if (n > 0) { PRE = null; render(); toast('Automatski uvezeno slika: ' + n + '.'); } } }; x.send(); } } catch (e) { }
    render();
  })();
})();
