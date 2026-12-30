// Logika igre: generisanje baze, liga, kup, simulacija utakmice, transferi, trening, omladinci, finansije.
(function (root) {
  const D = root.DATA;
  const R = () => Math.random();
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const pick = a => a[Math.floor(R() * a.length)];
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  const ATTRS = ['pac', 'sho', 'pas', 'def', 'phy', 'tec', 'gk'];
  const ATTR_NAME = { pac: 'Brzina', sho: 'Šut', pas: 'Dodavanje', def: 'Odbrana', phy: 'Fizika', tec: 'Tehnika', gk: 'Golman' };
  // c: doprinos [napad, sredina, odbrana]
  const ROLES = {
    GK: { pos: 'GK', n: 'Golman', w: { gk: .8, phy: .1, pas: .1 }, c: [0, 0, 0] },
    CB: { pos: 'DF', n: 'Štoper', w: { def: .5, phy: .25, pac: .1, pas: .1, tec: .05 }, c: [0, .1, 1] },
    LB: { pos: 'DF', n: 'Lijevi bek', w: { def: .35, pac: .25, pas: .15, phy: .15, tec: .1 }, c: [.15, .25, .7] },
    RB: { pos: 'DF', n: 'Desni bek', w: { def: .35, pac: .25, pas: .15, phy: .15, tec: .1 }, c: [.15, .25, .7] },
    DM: { pos: 'MF', n: 'Zadnji vezni', w: { def: .35, pas: .3, phy: .2, tec: .15 }, c: [.05, .6, .45] },
    CM: { pos: 'MF', n: 'Centralni vezni', w: { pas: .4, tec: .25, def: .15, phy: .1, sho: .1 }, c: [.15, .8, .15] },
    AM: { pos: 'MF', n: 'Ofanzivni vezni', w: { pas: .3, tec: .35, sho: .2, pac: .15 }, c: [.5, .55, 0] },
    LW: { pos: 'FW', n: 'Lijevo krilo', w: { pac: .35, tec: .3, sho: .15, pas: .2 }, c: [.6, .4, .05] },
    RW: { pos: 'FW', n: 'Desno krilo', w: { pac: .35, tec: .3, sho: .15, pas: .2 }, c: [.6, .4, .05] },
    ST: { pos: 'FW', n: 'Napadač', w: { sho: .5, pac: .2, phy: .15, tec: .15 }, c: [1, .1, 0] }
  };
  const NEAR = { CB: ['LB', 'RB', 'DM'], LB: ['RB', 'CB', 'LW'], RB: ['LB', 'CB', 'RW'], DM: ['CM', 'CB'], CM: ['DM', 'AM'], AM: ['CM', 'LW', 'RW', 'ST'], LW: ['RW', 'AM', 'ST', 'LB'], RW: ['LW', 'AM', 'ST', 'RB'], ST: ['AM', 'LW', 'RW'], GK: [] };
  const g4 = [['GK', 50, 4], ['LB', 15, 22], ['CB', 37, 18], ['CB', 63, 18], ['RB', 85, 22]];
  const FORM = {
    '4-4-2': [...g4, ['LW', 14, 52], ['CM', 38, 46], ['CM', 62, 46], ['RW', 86, 52], ['ST', 38, 78], ['ST', 62, 78]],
    '4-3-3': [...g4, ['DM', 50, 36], ['CM', 30, 50], ['CM', 70, 50], ['LW', 16, 74], ['ST', 50, 82], ['RW', 84, 74]],
    '4-2-3-1': [...g4, ['DM', 36, 38], ['DM', 64, 38], ['LW', 16, 62], ['AM', 50, 62], ['RW', 84, 62], ['ST', 50, 82]],
    '4-1-4-1': [...g4, ['DM', 50, 34], ['LW', 14, 56], ['CM', 36, 52], ['CM', 64, 52], ['RW', 86, 56], ['ST', 50, 80]],
    '3-5-2': [['GK', 50, 4], ['CB', 25, 18], ['CB', 50, 16], ['CB', 75, 18], ['LB', 10, 46], ['DM', 50, 38], ['CM', 32, 52], ['CM', 68, 52], ['RB', 90, 46], ['ST', 38, 78], ['ST', 62, 78]],
    '5-3-2': [['GK', 50, 4], ['LB', 10, 28], ['CB', 30, 18], ['CB', 50, 16], ['CB', 70, 18], ['RB', 90, 28], ['DM', 50, 40], ['CM', 30, 52], ['CM', 70, 52], ['ST', 38, 78], ['ST', 62, 78]]
  };
  const TACT = [
    { k: 'ment', n: 'Mentalitet', o: ['Vrlo defanzivno', 'Defanzivno', 'Uravnoteženo', 'Ofanzivno', 'Vrlo ofanzivno'], d: 'Više igrača u napadu znači više šansi, ali i više prostora iza leđa.' },
    { k: 'tempo', n: 'Tempo', o: ['Spor', 'Normalan', 'Brz'], d: 'Brz tempo stvara više šuteva i brže troši kondiciju.' },
    { k: 'press', n: 'Presing', o: ['Nizak', 'Srednji', 'Visok'], d: 'Visok presing osvaja sredinu, ali umara i donosi više prekršaja.' },
    { k: 'line', n: 'Odbrambena linija', o: ['Duboka', 'Srednja', 'Visoka'], d: 'Visoka linija pomaže sredini, a ranjiva je na brze napadače i kontre.' },
    { k: 'width', n: 'Širina napada', o: ['Kroz sredinu', 'Miješano', 'Po krilima'], d: 'Isplati se igrati tamo gdje su ti bolji igrači.' },
    { k: 'pass', n: 'Dodavanje', o: ['Kratko', 'Miješano', 'Dugo'], d: 'Kratko traži tehniku i dodavanje, dugo traži jakog napadača.' },
    { k: 'build', n: 'Izgradnja od golmana', o: ['Kratko preko štopera', 'Miješano', 'Dugo ispucavanje'], d: 'Kratka izgradnja traži dobre dodavače pozadi i ranjiva je na visok presing. Dugo ispucavanje traži jakog napadača.' },
    { k: 'focus', n: 'Strana napada', o: ['Lijeva', 'Obje', 'Desna'], d: 'Akcije češće idu preko izabrane strane. Isplati se tamo gdje su ti bolji bek i krilo.' },
    { k: 'final', n: 'Završnica', o: ['Strpljivo do čiste šanse', 'Miješano', 'Šut čim se ukaže prilika'], d: 'Strpljiva igra daje manje, ali boljih šansi. Rani šutevi daju više pokušaja slabijeg kvaliteta.' },
    { k: 'cross', n: 'Centaršutevi', o: ['Niski i oštri', 'Miješano', 'Visoki'], d: 'Visoke lopte traže snažnog napadača, niske brze igrače.' },
    { k: 'drib', n: 'Dribling', o: ['Rjeđe', 'Po situaciji', 'Češće'], d: 'Više igre jedan na jedan. Uspjeh zavisi od tehnike i brzine tvojih igrača.' },
    { k: 'free', n: 'Sloboda igrača', o: ['Disciplina', 'Uravnoteženo', 'Kreativna sloboda'], d: 'Disciplina čuva raspored u odbrani, sloboda donosi više proboja i prodora uz slabiju odbranu.' },
    { k: 'trans', n: 'Kad osvojimo loptu', o: ['Strpljiva izgradnja', 'Kontranapad'], d: 'Kontra daje manje posjeda, ali opasnije šanse protiv visoke linije.' },
    { k: 'lost', n: 'Kad izgubimo loptu', o: ['Povlačenje u blok', 'Kontrapresing'], d: 'Kontrapresing pojačava sredinu i troši kondiciju, blok čuva odbranu.' },
    { k: 'tackle', n: 'Startovi', o: ['Čisto', 'Oštro'], d: 'Oštri startovi pomažu odbrani uz više kartona.' }
  ];
  const DEF_T = { form: '4-4-2', ment: 2, tempo: 1, press: 1, line: 1, width: 1, pass: 1, trans: 0, lost: 0, tackle: 0, build: 1, focus: 1, final: 1, cross: 1, drib: 1, free: 1 };
  const tv = (t, k) => t[k] == null ? 1 : t[k];
  // uloge po poziciji: c = pomak doprinosa [napad, sredina, odbrana], w = osobine koje uloga trazi, sh/as/cr/fo = koliko cesto sutira, asistira, centrira, pravi prekrsaje
  const VAR = {
    GK: [{ k: 'gk', n: 'Golman', d: 'Ostaje na liniji i čuva gol.' }, { k: 'gks', n: 'Golman-libero', d: 'Izlazi daleko iz gola. Pomaže protiv lopti iza visoke linije, a ranjiviji je na udarce s distance.', sw: 1 }],
    CB: [{ k: 'cb', n: 'Štoper', d: 'Čuva zonu, dobija duele i izbija.' }, { k: 'cbp', n: 'Štoper graditelj', d: 'Iznosi loptu i otvara igru. Traži dodavanje i tehniku.', c: [0, .12, -.08], w: { def: .4, pas: .3, tec: .15, phy: .15 }, as: 1.2 }, { k: 'cbs', n: 'Čistač', d: 'Bez rizika: samo odbrana i izbijanje.', c: [0, -.06, .1], w: { def: .55, phy: .3, pac: .15 } }],
    FB: [{ k: 'fb', n: 'Bek', d: 'Uravnotežen: brani i povremeno se priključi.' }, { k: 'wb', n: 'Ofanzivni bek', d: 'Stalno se priključuje napadu po boku. Ostavlja prostor iza sebe.', c: [.15, .08, -.2], w: { pac: .3, pas: .25, def: .2, tec: .15, phy: .1 }, cr: 1.5 }, { k: 'fbd', n: 'Defanzivni bek', d: 'Ne prelazi centar, čuva svoju stranu.', c: [-.1, -.05, .15], w: { def: .5, phy: .2, pac: .2, pas: .1 }, cr: .5 }, { k: 'ifb', n: 'Uvučeni bek', d: 'U posjedu ulazi u sredinu kao dodatni vezni.', c: [-.05, .2, -.1], w: { pas: .35, def: .3, tec: .2, phy: .15 }, cr: .5 }],
    DM: [{ k: 'dm', n: 'Zadnji vezni', d: 'Štiti odbranu i jednostavno dodaje.' }, { k: 'bwm', n: 'Razbijač', d: 'Agresivno oduzima lopte. Više prekršaja.', c: [-.03, -.1, .15], w: { def: .5, phy: .3, pas: .1, pac: .1 }, fo: 1.4 }, { k: 'dlp', n: 'Organizator iz dubine', d: 'Diktira igru iz pozadine dugim i kratkim dodavanjima.', c: [.03, .15, -.1], w: { pas: .5, tec: .25, def: .15, phy: .1 }, as: 1.4 }],
    CM: [{ k: 'cm', n: 'Centralni vezni', d: 'Uravnotežen vezni igrač.' }, { k: 'b2b', n: 'Od šesnaesterca do šesnaesterca', d: 'Trči cijeli teren, pomaže i napadu i odbrani.', c: [.08, -.06, .08], w: { phy: .3, pas: .25, def: .2, pac: .15, sho: .1 } }, { k: 'pm', n: 'Plejmejker', d: 'Sve lopte idu preko njega.', c: [.05, .12, -.08], w: { pas: .45, tec: .35, sho: .1, phy: .1 }, as: 1.5 }, { k: 'bwm', n: 'Razbijač', d: 'Agresivno oduzima lopte. Više prekršaja.', c: [-.05, -.1, .16], w: { def: .5, phy: .3, pas: .1, pac: .1 }, fo: 1.4 }],
    AM: [{ k: 'am', n: 'Ofanzivni vezni', d: 'Povezuje sredinu i napad.' }, { k: 'ten', n: 'Desetka', d: 'Organizator iza napadača, traži zadnji pas.', c: [-.08, .15, 0], w: { pas: .45, tec: .4, sho: .15 }, as: 1.5, sh: .8 }, { k: 'ss', n: 'Skriveni napadač', d: 'Utrčava u šesnaesterac iz drugog plana.', c: [.2, -.15, 0], w: { sho: .4, pac: .25, tec: .2, pas: .15 }, sh: 1.4 }],
    WG: [{ k: 'w', n: 'Krilo', d: 'Drži širinu, ide do kraja i centrira.', cr: 1.4 }, { k: 'if', n: 'Krilo koje ulazi u sredinu', d: 'Ulazi prema golu i šutira.', c: [.12, -.08, 0], w: { sho: .3, tec: .3, pac: .3, pas: .1 }, sh: 1.35, cr: .6 }, { k: 'wm', n: 'Bočni vezni', d: 'Radi u oba smjera, pomaže beku.', c: [-.2, .12, .15], w: { pas: .3, pac: .25, def: .2, tec: .15, phy: .1 }, sh: .8 }],
    ST: [{ k: 'st', n: 'Napadač', d: 'Kompletan napadač.' }, { k: 'poa', n: 'Golgeter', d: 'Čeka na liniji ofsajda i završava akcije.', c: [.1, -.08, 0], w: { sho: .6, pac: .25, tec: .15 }, sh: 1.4, as: .6 }, { k: 'tm', n: 'Target', d: 'Prima duge lopte i spušta ih saigračima.', c: [-.05, .1, 0], w: { phy: .45, sho: .3, tec: .15, pas: .1 }, as: 1.2 }, { k: 'f9', n: 'Lažna devetka', d: 'Spušta se u sredinu i otvara prostor krilima.', c: [-.25, .3, 0], w: { tec: .35, pas: .35, sho: .2, pac: .1 }, sh: .75, as: 1.5 }, { k: 'pf', n: 'Presing napadač', d: 'Prvi čovjek presinga, ne da štoperima da grade.', c: [-.08, .06, .1], w: { pac: .3, phy: .3, sho: .3, tec: .1 } }]
  };
  const VGRP = { GK: 'GK', CB: 'CB', LB: 'FB', RB: 'FB', DM: 'DM', CM: 'CM', AM: 'AM', LW: 'WG', RW: 'WG', ST: 'ST' };
  const DUTY = ['Odbrana', 'Podrška', 'Napad'];
  // pojedinacne upute igracu na poziciji
  const PINS = [
    { k: 'run', n: 'Kretanje', o: ['Ostani nazad', 'Po situaciji', 'Ulazi u napad'] },
    { k: 'wide', n: 'Širina', o: ['Drži se linije', 'Po situaciji', 'Ulazi u sredinu'] },
    { k: 'pass', n: 'Dodavanje', o: ['Kraće', 'Po situaciji', 'Direktnije'] },
    { k: 'shot', n: 'Šut', o: ['Rjeđe', 'Po situaciji', 'Češće'] },
    { k: 'drib', n: 'Dribling', o: ['Manje', 'Po situaciji', 'Više'] },
    { k: 'mark', n: 'Čuvanje', o: ['Zona', 'Čvrsto uz igrača'], def: 0 }
  ];
  // pozicija po mjestu na terenu: x je sirina (0 lijevo, 100 desno), d dubina (0 nas gol, 100 protivnicki)
  function zoneRole(x, d) { const L = x < 27, Rr = x > 73; if (d < 29) return L ? 'LB' : Rr ? 'RB' : 'CB'; if (d < 43) return x < 21 ? 'LB' : x > 79 ? 'RB' : 'DM'; if (d < 58) return x < 24 ? 'LW' : x > 76 ? 'RW' : 'CM'; if (d < 71) return L ? 'LW' : Rr ? 'RW' : 'AM'; return x < 29 ? 'LW' : x > 71 ? 'RW' : 'ST'; }
  // raspored s rucno pomjerenim igracima; bez pomjeranja vraca cistu formaciju
  function slotsOf(t) { const base = FORM[t.form] || FORM['4-4-2'], ps = t.pos; if (!ps) return base; let any = false; for (const k in ps) { any = true; break; } if (!any) return base; return base.map((s, i) => { const q = ps[i]; return i && q ? [zoneRole(q[0], q[1]), q[0], q[1]] : s; }); }
  const piOf = (t, i) => (t.pi && t.pi[i]) || null;
  function varOf(t, i, role) { const x = piOf(t, i), l = VAR[VGRP[role]]; return (x && x.v && l.find(v => v.k === x.v)) || l[0]; }
  const pv = (x, k) => x && x[k] != null ? x[k] : (k === 'mark' ? 0 : 1);
  // doprinos pozicije napadu, sredini i odbrani nakon uloge, zadatka i uputa
  function slotC(t, i, role) { const C0 = ROLES[role].c, x = piOf(t, i); if (!x || role === 'GK') return C0; const v = varOf(t, i, role), C = [C0[0], C0[1], C0[2]]; if (v.c) { C[0] += v.c[0]; C[1] += v.c[1]; C[2] += v.c[2]; } const sh = (pv(x, 'd') - 1) * .12 + (pv(x, 'run') - 1) * .06; C[0] += sh; C[2] -= sh; if (pv(x, 'mark')) C[2] += .04; const ps = pv(x, 'pass'); if (ps === 0) C[1] += .03; if (ps === 2) { C[0] += .03; C[1] -= .02; } return [Math.max(0, C[0]), Math.max(.02, C[1]), Math.max(0, C[2])]; }
  // koliko cesto igrac na poziciji sutira, asistira, centrira, dribla ili pravi prekrsaj
  function piMul(t, i, role, tag) { let k = 1; const wide = role === 'LW' || role === 'RW' || role === 'LB' || role === 'RB', left = role === 'LW' || role === 'LB', fc = tv(t, 'focus');
    if ((tag === 'cross' || tag === 'drib') && wide && fc !== 1) k *= (fc === 0) === left ? 1.8 : .6;
    const x = piOf(t, i); if (!x) return k; const v = varOf(t, i, role);
    if (tag === 'shot') k *= (v.sh || 1) * [.6, 1, 1.5][pv(x, 'shot')] * [.7, 1, 1.25][pv(x, 'run')] * [.8, 1, 1.2][pv(x, 'd')] * (wide ? [.85, 1, 1.3][pv(x, 'wide')] : 1);
    else if (tag === 'assist') k *= (v.as || 1) * [1.1, 1, 1.15][pv(x, 'pass')];
    else if (tag === 'cross') k *= (v.cr || 1) * [1.6, 1, .55][pv(x, 'wide')];
    else if (tag === 'drib') k *= [.5, 1, 1.6][pv(x, 'drib')] * (v.k === 'if' ? 1.3 : 1);
    else if (tag === 'foul') k *= (v.fo || 1) * (pv(x, 'mark') ? 1.35 : 1);
    return k; }
  // uputa igracu: postavlja ulogu, zadatak ili pojedinacnu uputu; zadana vrijednost se brise da se ne cuva visak
  function setPi(c, i, k, val) { const t = c.tactics; if (!t.pi) t.pi = {}; const x = t.pi[i] || (t.pi[i] = {}); x[k] = val; const dflt = k === 'v' ? VAR[VGRP[slotsOf(t)[i][0]]][0].k : k === 'mark' ? 0 : 1; if (val === dflt) delete x[k]; if (!Object.keys(x).length) delete t.pi[i]; }
  function setPos(c, i, x, d) { const t = c.tactics; if (!i) return; if (!t.pos) t.pos = {}; const was = slotsOf(t)[i][0]; t.pos[i] = [clamp(Math.round(x), 4, 96), clamp(Math.round(d), 10, 92)]; if (slotsOf(t)[i][0] !== was && t.pi && t.pi[i]) delete t.pi[i].v; }
  function resetPos(c, i) { const t = c.tactics; if (!t.pos) return; if (i == null) t.pos = {}; else delete t.pos[i]; if (t.pi) for (const k in t.pi) { const r = slotsOf(t)[k]; if (r && t.pi[k].v && !VAR[VGRP[r[0]]].some(v => v.k === t.pi[k].v)) delete t.pi[k].v; } }
  function setForm(c, f) { const t = c.tactics, old = slotsOf(t).map(s => s[0]); t.form = f; t.pos = {}; const nw = FORM[f]; if (t.pi) for (const k in t.pi) if (!nw[k] || nw[k][0] !== old[k]) delete t.pi[k]; }
  const FAC = [
    { k: 'trava', n: 'Trava', cost: [120e3, 250e3, 450e3], d: 'Manje povreda i bolja igra dodavanjem.' },
    { k: 'grijanje', n: 'Grijanje terena', cost: [400e3], d: 'Zimske utakmice bez pada posjete.' },
    { k: 'reflektori', n: 'Reflektori', cost: [200e3, 450e3, 700e3], d: 'Večernji termini: +5% posjete i +3% sponzora po nivou. Treći nivo su LED reflektori.' },
    { k: 'show', n: 'Svjetlosni show', cost: [130e3], d: 'Rasvjeta u klupskim bojama u noćnom prikazu: +2% posjete. Traži reflektore.' },
    { k: 'mreze', n: 'Novi golovi i mreže', cost: [15e3], d: '+1% posjete.' },
    { k: 'svlacionice', n: 'Svlačionice', cost: [90e3, 220e3], d: 'Brži oporavak kondicije između utakmica.' },
    { k: 'press', n: 'Press centar', cost: [80e3, 200e3], d: '+6% sponzorskog i TV prihoda po nivou.' },
    { k: 'parking', n: 'Parking', cost: [100e3, 240e3], d: '+4% posjete i 0,5 KM po gledaocu po nivou.' },
    { k: 'hrana', n: 'Hrana i piće', cost: [40e3, 110e3, 260e3], d: '+1,6 KM po gledaocu po nivou.' },
    { k: 'shop', n: 'Fan shop', cost: [60e3, 180e3], d: '+0,8 KM po gledaocu po nivou.' },
    { k: 'semafor', n: 'Semafor', cost: [120e3], d: '+3% sponzorskog prihoda.' },
    { k: 'videozid', n: 'Video zid', cost: [220e3], d: 'Drugi veliki ekran na suprotnoj strani: +3% sponzorskog prihoda.' },
    { k: 'kapije', n: 'Ulazne kapije i blagajne', cost: [60e3, 140e3], d: 'Brži ulazak na stadion: +2% posjete po nivou.' },
    { k: 'fanzona', n: 'Fan zona', cost: [90e3], d: 'Šator, bina i štandovi pred stadionom: +0,5 KM po gledaocu.' },
    { k: 'statua', n: 'Spomenik legendi kluba', cost: [40e3], d: 'Mjesto okupljanja navijača: +1% posjete.' },
    { k: 'solar', n: 'Solarni paneli', cost: [180e3], d: 'Paneli na krovovima tribina: održavanje stadiona jeftinije za 25%.' },
    { k: 'navodnjavanje', n: 'Navodnjavanje terena', cost: [70e3], d: 'Prskalice oko terena: manje povreda.' },
    { k: 'bus', n: 'Klupski autobus', cost: [110e3], d: 'Brži oporavak kondicije.' },
    { k: 'ozvucenje', n: 'Ozvučenje', cost: [50e3], d: 'Bolja atmosfera: +1% posjete.' },
    { k: 'muzej', n: 'Klupski muzej', cost: [150e3, 300e3], d: '+1.500 KM sedmično po nivou.' },
    { k: 'teretana', n: 'Teretana', cost: [120e3, 260e3], d: 'Zgrada teretane u trening centru: brži napredak fizike i manje povreda na treningu.' },
    { k: 'hotel', n: 'Hotel za igrače', cost: [400e3], d: 'Hotel u sklopu trening centra: bolji moral i oporavak. Traži trening centar.' },
    { k: 'trening', n: 'Trening centar', cost: [150e3, 300e3, 600e3, 1.2e6], d: 'Brži napredak igrača na treningu.' },
    { k: 'skola', n: 'Omladinska škola', cost: [120e3, 250e3, 500e3, 1e6], d: 'Bolji i brojniji omladinci.' }
  ];
  const STANDS = { W: 'Zapad', E: 'Istok', N: 'Sjever', S: 'Jug' };
  const TRAIN = [
    { n: 'Uravnoteženo', a: ['pac', 'sho', 'pas', 'def', 'phy', 'tec'] },
    { n: 'Kondicija', a: ['phy', 'pac'] }, { n: 'Napad', a: ['sho', 'tec'] },
    { n: 'Odbrana', a: ['def', 'phy'] }, { n: 'Posjed', a: ['pas', 'tec'] }
  ];
  const INTENS = ['Lagano', 'Normalno', 'Jako'];

  const rate = (p, role) => { const w = ROLES[role].w; let s = 0; for (const k in w) s += w[k] * p.a[k]; return s; };
  const ovr = p => Math.round(rate(p, p.role));
  const fitOf = (pr, sr) => pr === sr ? 1 : (pr === 'GK' || sr === 'GK') ? .35 : NEAR[pr].includes(sr) ? .92 : ROLES[pr].pos === ROLES[sr].pos ? .84 : .72;
  const eff = (p, sr, w) => { let r = rate(p, sr); if (w) { r = 0; for (const k in w) r += w[k] * p.a[k]; } return (.5 * r + .5 * rate(p, p.role)) * fitOf(p.role, sr) * (.65 + .35 * p.fit / 100) * (.96 + .08 * p.mor / 100); };
  function value(p) {
    const o = ovr(p); const af = p.age <= 21 ? 1.4 : p.age <= 25 ? 1.2 : p.age <= 29 ? 1 : p.age <= 32 ? .6 : .3;
    const pf = 1 + Math.max(0, p.pot - o) * (p.age <= 23 ? .05 : .01);
    return Math.round(4000 * Math.pow(1.2, o - 50) * af * pf / 1000) * 1000 || 1000;
  }
  const wageDemand = p => Math.round((150 + value(p) / 600) / 10) * 10;
  const avail = p => !p.inj && !p.susp && !p.youth;

  function genAttrs(rng, role, target) {
    const w = ROLES[role].w, a = {};
    for (const k of ATTRS) {
      const wk = w[k] || 0;
      let v = target + (wk >= .3 ? 5 : wk >= .15 ? 1 : wk > 0 ? -3 : -16) + (rng() - .5) * 12;
      if (k === 'gk') v = role === 'GK' ? target + 3 + (rng() - .5) * 8 : 8 + rng() * 8;
      if (role === 'GK' && k !== 'gk' && !wk) v = 25 + rng() * 20;
      a[k] = Math.round(clamp(v, 5, 95));
    }
    return a;
  }
  const SUB = { DF: ['CB', 'CB', 'CB', 'LB', 'RB', 'CB', 'LB', 'RB'], MF: ['CM', 'DM', 'AM', 'CM', 'DM', 'CM', 'AM'], FW: ['ST', 'LW', 'RW', 'ST', 'LW', 'RW', 'ST'], GK: ['GK'] };
  function mkPlayer(S, o, rng) {
    const id = 'p' + (S.nextId++);
    const role = o.role, tgt = o.tgt;
    const age = o.age || (17 + Math.floor(rng() * rng() * 10 + rng() * 10));
    const a = genAttrs(rng, role, tgt);
    const p = { id, name: o.name, num: o.num || 0, nat: o.nat || 'BIH', role, age, a, pot: 0, club: o.club || null, wage: 0, contract: o.contract || (1 + Math.floor(rng() * 3)), fit: 100, mor: 65, inj: 0, susp: 0, yel: 0, g: 0, as: 0, apps: 0, rs: 0, youth: !!o.youth, listed: false };
    const ov = ovr(p);
    p.pot = clamp(Math.round(ov + (age <= 20 ? 6 + rng() * 16 : age <= 24 ? 3 + rng() * 9 : age <= 27 ? rng() * 4 : 0)), ov, 92);
    if (o.pot) p.pot = Math.max(ov, o.pot);
    p.wage = wageDemand(p);
    S.players[id] = p;
    return p;
  }
  const genName = rng => D.FIRST[Math.floor(rng() * D.FIRST.length)] + ' ' + D.LAST[Math.floor(rng() * D.LAST.length)];
  function mkClub(base, tier) {
    const r = base.rep;
    const small = base.cap < 4000;
    const stands = small ? { W: Math.round(base.cap * .6), E: Math.round(base.cap * .4), N: 0, S: 0 } : { W: Math.round(base.cap * .32), E: Math.round(base.cap * .28), N: Math.round(base.cap * .2), S: 0 };
    stands.S = base.cap - stands.W - stands.E - stands.N;
    const st = base.st || { roof: r >= 62 ? 'W' : '' };
    if (base.st) ['W', 'E', 'N', 'S'].forEach(k => stands[k] = st[k]);
    return Object.assign({}, base, {
      tier, money: Math.round(((r - 55) * (r - 55) * 2500 + 150000) / 1000) * 1000, stands, st: undefined, cap: stands.W + stands.E + stands.N + stands.S, roof: { W: (st.roof || '').includes('W'), E: (st.roof || '').includes('E'), N: (st.roof || '').includes('N'), S: (st.roof || '').includes('S') }, track: !!st.track, bowl: !!st.bowl, scen: { blocks: st.blocks || '', river: st.river || '', hill: st.hill || '' }, seat: [base.c1 === '#ffffff' ? base.c2 : base.c1, base.c1 === '#ffffff' ? base.c1 : base.c2], nick: base.nick || '', founded: base.founded || 0, a1: base.a1 || '#ffffff', a2: base.a2 || base.c1, ticket: 8,
      fac: { trava: r >= 73 ? 2 : 1, grijanje: 0, reflektori: r >= 66 ? 1 : 0, mreze: 0, ozvucenje: r >= 68 ? 1 : 0, muzej: 0, svlacionice: r >= 70 ? 1 : 0, press: r >= 73 ? 1 : 0, parking: 0, hrana: 1, shop: r >= 73 ? 1 : 0, semafor: r >= 68 ? 1 : 0, trening: clamp(Math.round((r - 58) / 5), 0, 3), skola: clamp(Math.round((r - 60) / 5), 0, 3) },
      sx: Object.assign(defSx(), TIFO[base.id] ? { [TIFO[base.id]]: { tifo: true, _tifo: true } } : {}), corners: {}, tactics: Object.assign({}, DEF_T), lineup: [], bench: [], capt: null, pen: null, tbudget: 0, wbudget: 0, trainFocus: 0, trainInt: 1
    });
  }
  const squad = (S, cid, youth) => Object.values(S.players).filter(p => p.club === cid && !!p.youth === !!youth);

  function newGame(userClub, mgrName) {
    const S = { v: 5, mgr: { name: (mgrName || 'Menadžer').slice(0, 40), hist: [] }, board: { conf: 60, tgt: 8, txt: '' }, short: [], tlog: [], troph: [], spOffers: [], intro: true, summary: null, off: 0, season: 2026, week: 0, user: userClub, clubs: {}, players: {}, nextId: 1, news: [], offers: [], free: [], fin: {}, hist: [], sacked: false };
    D.CLUBS.forEach(b => S.clubs[b.id] = ensureSx(mkClub(b, 1)));
    D.POOL.forEach(b => S.clubs[b.id] = ensureSx(mkClub(b, 2)));
    for (const c of Object.values(S.clubs)) {
      const rows = D.ROSTERS[c.id];
      if (rows) {
        const cnt = { DF: 0, MF: 0, FW: 0, GK: 0 };
        rows.split('\n').forEach(line => {
          const [num, pos, nat, name] = line.split(',');
          const rng = mulberry(hash(name + c.id));
          const role = SUB[pos][cnt[pos]++ % SUB[pos].length];
          const g = (rng() + rng() + rng() - 1.5) * 7;
          mkPlayer(S, { name, num: +num, nat, role, tgt: c.rep - 3 + g, club: c.id }, rng);
        });
      } else {
        const rng = mulberry(hash(c.id));
        ['GK', 'GK', 'CB', 'CB', 'CB', 'CB', 'LB', 'RB', 'LB', 'RB', 'DM', 'DM', 'CM', 'CM', 'CM', 'AM', 'AM', 'LW', 'RW', 'LW', 'ST', 'ST', 'ST'].forEach((role, i) => {
          mkPlayer(S, { name: genName(rng), num: i + 1, role, tgt: c.rep - 3 + (rng() - .5) * 9, club: c.id }, rng);
        });
      }
      if (c.id !== userClub) { c.tactics.form = pick(Object.keys(FORM)); c.tactics.ment = clamp(Math.round((c.rep - 66) / 4) + 2, 1, 3); c.tactics.press = ri(0, 2); c.tactics.trans = c.rep < 66 ? 1 : 0; }
      autoLineup(S, c);
    }
    const frng = mulberry(777);
    for (let i = 0; i < 36; i++) S.free.push(mkPlayer(S, { name: genName(frng), role: pick2(frng), tgt: 54 + frng() * 16 }, frng).id);
    youthIntake(S, S.clubs[userClub], 4);
    startSeason(S);
    news(S, 'Dobro došli u ' + S.clubs[userClub].name + '. Uprava očekuje: ' + S.board.txt + '.');
    return S;
  }
  const ALLR = ['GK', 'CB', 'CB', 'LB', 'RB', 'DM', 'CM', 'CM', 'AM', 'LW', 'RW', 'ST', 'ST'];
  const pick2 = rng => ALLR[Math.floor(rng() * ALLR.length)];
  function news(S, t, kind) { S.news.unshift({ w: S.week, s: S.season, t, k: kind || '' }); if (S.news.length > 60) S.news.length = 60; }
  const league = S => Object.values(S.clubs).filter(c => c.tier === 1);

  function startSeason(S) {
    S.week = 0; S.table = {}; S.fin = { tickets: 0, extra: 0, sponsor: 0, wages: 0, upkeep: 0, tin: 0, tout: 0, prize: 0, fac: 0 };
    const ids = league(S).map(c => c.id);
    ids.forEach(id => S.table[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 });
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[ids[i], ids[j]] = [ids[j], ids[i]]; }
    const n = ids.length, rounds = [];
    const arr = ids.slice();
    for (let r = 0; r < n - 1; r++) {
      const ms = [];
      for (let i = 0; i < n / 2; i++) { const a = arr[i], b = arr[n - 1 - i]; ms.push((r + i) % 2 ? [a, b] : [b, a]); }
      rounds.push(ms); arr.splice(1, 0, arr.pop());
    }
    const cal = [];
    for (let k = 0; k < 4; k++) rounds.forEach(ms => cal.push({ type: 'L', matches: ms.map(m => ({ h: k % 2 ? m[1] : m[0], a: k % 2 ? m[0] : m[1], res: null })) }));
    cal.forEach((c, i) => c.rd = i + 1);
    const cups = [[7, 'Kup BiH: osmina finala'], [15, 'Kup BiH: četvrtfinale'], [24, 'Kup BiH: polufinale'], [33, 'Kup BiH: finale']];
    cups.reverse().forEach(([after, name]) => cal.splice(after, 0, { type: 'C', name, matches: [] }));
    const opp = Object.values(S.clubs).filter(c => c.id !== S.user).sort(() => R() - .5).slice(0, 3);
    const pre = opp.map((o, i) => ({ type: 'F', name: 'Pripremna utakmica', matches: [i % 2 ? { h: o.id, a: S.user, res: null } : { h: S.user, a: o.id, res: null }] }));
    S.cal = pre.concat(cal); S.off = 3;
    S.cup = { alive: Object.keys(S.clubs), winner: null };
    setupUser(S); genSponsors(S);
  }
  const lw = S => S.week - (S.off || 0);
  const isWindow = S => lw(S) <= 5 || (lw(S) >= 18 && lw(S) <= 22);
  const isWinter = S => lw(S) >= 17 && lw(S) <= 22;
  const wagesOf = (S, c) => squad(S, c.id).reduce((a, p) => a + p.wage, 0);
  const EXP = [[1, 'osvajanje titule', 2.05], [4, 'plasman među prva četiri', 1.6], [7, 'sredina tabele', 1.2], [8, 'opstanak u ligi', .95]];
  function setupUser(S) {
    const u = S.clubs[S.user]; if (!u) return;
    u.tbudget = Math.max(0, Math.round(u.money * .6 / 1000) * 1000); u.wbudget = Math.round(wagesOf(S, u) * 1.12 / 100) * 100 + 500;
    const rk = league(S).sort((a, b) => b.rep - a.rep).findIndex(c => c.id === u.id);
    const e = u.tier !== 1 ? EXP[3] : rk <= 1 ? EXP[0] : rk <= 3 ? EXP[1] : rk <= 6 ? EXP[2] : EXP[3];
    S.board = { conf: S.board && S.board.keep ? S.board.conf : 60, tgt: e[0], txt: e[1], ppg: e[2] };
    ensureSx(u); if (!u.spon) { const b = sponBase(u); u.spon = { shirt: { name: SPON[hash(u.id) % SPON.length], wk: Math.round(b * .3 / 10) * 10, years: 1, bonus: 0 }, boards: { name: SPON[(hash(u.id) + 5) % SPON.length], wk: Math.round(b * .14 / 10) * 10, years: 1, bonus: 0 } }; }
    if (u.reftip == null) u.reftip = 0;
  }
  function shiftBudget(S, dir) {
    const u = S.clubs[S.user];
    if (dir > 0) { if (u.tbudget < 10000) return { ok: false, msg: 'Nema više transfer budžeta za prebacivanje.' }; u.tbudget -= 10000; u.wbudget += 250; }
    else { if (u.wbudget - 250 < wagesOf(S, u)) return { ok: false, msg: 'Budžet za plate ne može ispod trenutnih plata.' }; if (u.tbudget + 10000 > u.money) return { ok: false, msg: 'Transfer budžet ne može biti veći od stanja računa.' }; u.wbudget -= 250; u.tbudget += 10000; }
    return { ok: true };
  }
  function inject(S, amt) { const u = S.clubs[S.user]; u.money += amt; u.tbudget += Math.round(amt * .6); u.wbudget += Math.round(amt / 400); news(S, 'Finansijska injekcija: ' + fmt(amt) + ' na računu kluba.', 'good'); return { ok: true, msg: 'Dodano ' + fmt(amt) + '.' }; }
  const DAYS = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'];
  function dateOf(S, week) { const w = week == null ? S.week : week, l = w - (S.off || 0); const d = new Date(S.season, 6, 11 + (3 - (S.off || 0)) * 7 + w * 7 + (l >= 20 ? 42 : 0)); return DAYS[d.getDay()] + ', ' + d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear() + '.'; }
  function tlog(S, p, from, to, fee) { S.tlog.unshift({ s: S.season, w: S.week, n: p.name, from: from ? from.name : 'slobodan', to: to.name, fee }); if (S.tlog.length > 50) S.tlog.length = 50; }

  function autoLineup(S, c, keep) {
    const slots = slotsOf(c.tactics);
    const pool = squad(S, c.id).filter(avail);
    const used = new Set(), lu = new Array(11).fill(null);
    if (keep) c.lineup.forEach((pid, i) => { const p = S.players[pid]; if (i < 11 && p && p.club === c.id && avail(p) && !used.has(pid)) { lu[i] = pid; used.add(pid); } });
    const order = slots.map((s, i) => i).sort((a, b) => (slots[a][0] === 'GK' ? -1 : 0) - (slots[b][0] === 'GK' ? -1 : 0));
    for (const i of order) {
      if (lu[i]) continue;
      let best = null, bv = -1;
      for (const p of pool) { if (used.has(p.id)) continue; const v = eff(p, slots[i][0]); if (v > bv) { bv = v; best = p; } }
      if (best) { lu[i] = best.id; used.add(best.id); }
    }
    const rest = pool.filter(p => !used.has(p.id)).sort((a, b) => ovr(b) * (b.fit / 100) - ovr(a) * (a.fit / 100));
    const bench = []; const gk = rest.find(p => p.role === 'GK'); if (gk) bench.push(gk.id);
    for (const p of rest) { if (bench.length >= 7) break; if (!bench.includes(p.id)) bench.push(p.id); }
    c.lineup = lu; c.bench = bench;
  }
  function lineupOk(S, c) { return c.lineup.length === 11 && c.lineup.every(pid => { const p = S.players[pid]; return p && p.club === c.id && avail(p); }) && new Set(c.lineup).size === 11; }

  function strength(S, t, lineup, home) {
    const slots = slotsOf(t); let att = 0, mid = 0, def = 0, wa = 0, wm = 0, wd = 0, gk = 30, wing = [], cen = [], pas = [], stPhy = [], pac = [], back = [];
    slots.forEach((s, i) => {
      const C = slotC(t, i, s[0]); wa += C[0]; wm += C[1]; wd += C[2];
      const p = S.players[lineup[i]]; if (!p) return;
      const e = eff(p, s[0], t.pi && t.pi[i] ? varOf(t, i, s[0]).w : null);
      if (ROLES[s[0]].pos === 'DF' || s[0] === 'GK') back.push(p.a.pas);
      if (s[0] === 'GK') { gk = e; return; }
      att += e * C[0]; mid += e * C[1]; def += e * C[2];
      (['LW', 'RW', 'LB', 'RB'].includes(s[0]) ? wing : cen).push(e); pas.push(p.a.pas * .5 + p.a.tec * .5);
      if (s[0] === 'ST') stPhy.push(p.a.phy); if (C[0] >= .5) pac.push(p.a.pac);
    });
    const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 60;
    att = att / wa * Math.pow(wa / 3.0, .35); mid = mid / wm * Math.pow(wm / 3.6, .35); def = def / wd * Math.pow(wd / 4.4, .35);
    att *= 1 + .035 * (t.ment - 2); def *= 1 - .03 * (t.ment - 2);
    mid *= 1 + .03 * (t.press - 1);
    if (t.line === 0) { def *= 1.03; mid *= .97; } if (t.line === 2) mid *= 1.03;
    if (t.lost === 1) mid *= 1.02; else def *= 1.02;
    if (t.tackle === 1) def *= 1.02;
    if (t.pass === 0) mid *= 1 + (avg(pas) - 65) * .003; if (t.pass === 2) { att *= 1 + (avg(stPhy) - 65) * .003; mid *= .98; }
    const bd = tv(t, 'build'), fr2 = tv(t, 'free'); if (bd === 0) mid *= 1 + (avg(back) - 62) * .0025; if (bd === 2) { mid *= .985; att *= 1 + (avg(stPhy) - 65) * .002; }
    if (fr2 === 0) { def *= 1.015; att *= .99; } if (fr2 === 2) { att *= 1.015; def *= .985; }
    const wd2 = (avg(wing) - avg(cen)) * .003; if (t.width === 2) att *= 1 + wd2; if (t.width === 0) att *= 1 - wd2;
    const h = (home ? 1.04 + (t._atm || 0) * .004 : 1) * (t._capt && lineup.includes(t._capt) ? 1.012 : 1);
    return { att: Math.max(20, att * h), mid: Math.max(20, mid * h), def: Math.max(20, def * h), gk: gk, pac: avg(pac), phy: avg(stPhy), sw: !!(t.pi && t.pi[0] && t.pi[0].v === 'gks') };
  }

  function newMatch(S, h, a, o) {
    o = o || {};
    const m = { h, a, cup: !!o.cup, fr: !!o.fr, neutral: !!o.neutral, min: 0, sc: [0, 0], ev: [], frame: null, done: false, half: false, et: false, pens: null, subs: [0, 0], sent: [], rat: {}, played: {}, user: o.user == null ? -1 : o.user,
      add2: ri(2, 6), setp: null, st: [0, 1].map(() => ({ sh: 0, on: 0, pos: 0, fo: 0, yc: 0, rc: 0, co: 0, off: 0, dr: 0, tk: 0 })), lu: [S.clubs[h].lineup.slice(), S.clubs[a].lineup.slice()], bench: [S.clubs[h].bench.slice(), S.clubs[a].bench.slice()], my: {}, att: 0 };
    m.lu.forEach(l => l.forEach(pid => { if (pid) { m.rat[pid] = 6.2 + R() * .5; m.played[pid] = 1; } }));
    return m;
  }
  const cl = (S, m, s) => S.clubs[s ? m.a : m.h];
  function E(m, side, type, text, x) { m.ev.push(Object.assign({ min: m.min, side, type, text }, x || {})); }
  function wpick(S, m, s, fn, tag) {
    const tt = cl(S, m, s).tactics, slots = slotsOf(tt); let tot = 0; const arr = [];
    m.lu[s].forEach((pid, i) => { const p = S.players[pid]; if (!p) return; const w = fn(p, slots[i][0], i) * (tag ? piMul(tt, i, slots[i][0], tag) : 1); if (w > 0) { arr.push([i, w]); tot += w; } });
    let r = R() * tot; for (const [i, w] of arr) { r -= w; if (r <= 0) return i; } return arr.length ? arr[0][0] : -1;
  }
  function doSub(S, m, s, idx, inPid, auto) {
    const outP = S.players[m.lu[s][idx]], inP = S.players[inPid]; if (!inP || m.subs[s] >= 5) return false;
    const bi = m.bench[s].indexOf(inPid); if (bi < 0) return false;
    m.bench[s].splice(bi, 1); m.lu[s][idx] = inPid; m.subs[s]++; m.rat[inPid] = 6.2 + R() * .4; m.played[inPid] = 1;
    E(m, s, 'sub', 'Izmjena (' + cl(S, m, s).name + '): ulazi ' + inP.name + (outP ? ', izlazi ' + outP.name : '') + '.');
    return true;
  }
  function bestBench(S, m, s, role) { let b = null, bv = -1; for (const pid of m.bench[s]) { const p = S.players[pid]; const v = eff(p, role); if (v > bv) { bv = v; b = pid; } } return b; }
  function aiSubs(S, m, s) {
    if (![58, 66, 74, 80].includes(m.min) && !(m.et && [100, 108].includes(m.min))) return;
    if (m.subs[s] >= 5) return;
    const slots = slotsOf(cl(S, m, s).tactics); let wi = -1, wf = 74;
    m.lu[s].forEach((pid, i) => { const p = S.players[pid]; if (p && slots[i][0] !== 'GK' && p.fit < wf) { wf = p.fit; wi = i; } });
    if (wi < 0) return;
    const role = slots[wi][0]; let b = null, bv = eff(S.players[m.lu[s][wi]], role);
    for (const pid of m.bench[s]) { const p = S.players[pid]; if (p.role === 'GK') continue; const v = eff(p, role); if (v > bv) { bv = v; b = pid; } }
    if (b) doSub(S, m, s, wi, b);
  }
  function step(S, m) {
    if (m.done) return;
    m.min++;
    const T = [cl(S, m, 0).tactics, cl(S, m, 1).tactics];
    const st = [strength(S, T[0], m.lu[0], !m.neutral), strength(S, T[1], m.lu[1], false)];
    let pp = Math.pow(st[0].mid, 2.2) / (Math.pow(st[0].mid, 2.2) + Math.pow(st[1].mid, 2.2)) + (T[1].trans - T[0].trans) * .04;
    pp = clamp(pp, .25, .75);
    const setp = m.setp; m.setp = null;
    const s = setp ? setp.side : (R() < pp ? 0 : 1), o = 1 - s; m.st[s].pos++;
    const fr = { side: s, type: 'play', kind: 'play', idx: wpick(S, m, s, (p, r) => r === 'GK' ? .15 : 1), idx2: -1, def: -1 };
    let fouled = false;
    for (let k = 0; k < 2; k++) { const t = T[k]; const dr = .15 + .05 * t.press + .04 * t.tempo + (t.lost ? .03 : 0); m.lu[k].forEach((pid, i) => { const p = S.players[pid]; if (p) p.fit = Math.max(30, p.fit - dr * (i === 0 ? .3 : 1) * (1.25 - p.a.phy / 200)); }); }
    // prekrsaji i kartoni
    if (R() < .27 * (1 + .25 * T[o].tackle + .1 * (T[o].press - 1))) {
      m.st[o].fo++; fouled = true;
      const fi = wpick(S, m, o, (p, r) => r === 'GK' ? .05 : 1 + ROLES[r].c[2], 'foul'); fr.def = fi;
      const fp = S.players[m.lu[o][fi]];
      if (fp) {
        const x = R();
        if (x < .002 * (1 + .5 * T[o].tackle)) { fr.card = { s: o, pid: fp.id, c: 'r' }; sendOff(S, m, o, fi, true); }
        else if (x < .125 * (1 + .4 * T[o].tackle)) {
          m.st[o].yc++; m.rat[fp.id] -= .2; m.my[fp.id] = (m.my[fp.id] || 0) + 1;
          fr.card = { s: o, i: fi, pid: fp.id, c: 'y' };
          if (m.my[fp.id] >= 2) { fr.card.c = 'r'; sendOff(S, m, o, fi, false); }
          else { E(m, o, 'yc', 'Žuti karton: ' + fp.name + ' (' + cl(S, m, o).name + ').'); if (!m.cup && !m.fr) { fp.yel++; if (fp.yel % 4 === 0) fp.susp = Math.max(fp.susp, 1) + 0, fp._ns = 1; } fr.type = 'foul'; }
        }
      }
    }
    // napad: razlicite vrste akcija i prekida
    const C = n => cl(S, m, n).name, P = (n, i) => S.players[m.lu[n][i]];
    let pShot = .23 * Math.pow(st[s].att / st[o].def, 1.5) * [.88, 1, 1.12][T[s].tempo] * [.9, 1, 1.12][tv(T[s], 'final')], q = [1.1, 1, .9][tv(T[s], 'final')];
    if (T[o].line === 2) q *= 1 + clamp((st[s].pac - 70) * .006, -.06, .12) * (st[o].sw ? .5 : 1);
    if (T[o].line === 0) { q *= .92; pShot *= 1.06; }
    const gkp = P(o, 0);
    // zavrsnica: sut igraca si uz kvalitet sanse qq; vraca ishod
    function shoot(si, ai, qq, kind, how, head) {
      const sp = P(s, si); if (!sp) return;
      m.st[s].sh++; fr.idx = si; fr.idx2 = ai; fr.kind = kind;
      const skill = (head ? sp.a.phy * .6 + sp.a.sho * .4 : sp.a.sho) * (.7 + .3 * sp.fit / 100);
      if (R() < clamp(.34 + (skill - 65) * .004, .2, .5)) {
        m.st[s].on++;
        if (R() < clamp(.29 * qq * Math.pow(skill / Math.max(25, st[o].gk), 1.2), .05, .62)) return goal(S, m, s, si, ai >= 0 && R() < .8 ? ai : -1, fr, how);
        fr.type = 'save'; if (gkp) m.rat[gkp.id] += .25;
        E(m, s, 'save', pick([sp.name + (head ? ' glavom, ' : ' šutira, ') + (gkp ? gkp.name + ' brani.' : 'lopta ide pored.'), 'Dobra prilika za ' + C(s) + ': ' + sp.name + (head ? ' glavom' : '') + ', ali ' + (gkp ? gkp.name : 'golman') + ' je na mjestu.', (gkp ? gkp.name : 'Golman') + ' zaustavlja udarac ' + sp.name + (how ? ' ' + how : '') + '.']));
        if (R() < .38) { m.st[s].co++; m.setp = { side: s, kind: 'corner' }; }
      } else {
        const x = R();
        if (x < .09) { fr.type = 'post'; m.rat[sp.id] += .1; E(m, s, 'miss', pick(['Stativa! ', 'Prečka! ']) + sp.name + ' je bio blizu gola za ' + C(s) + '.'); }
        else if (x < .32) { fr.type = 'block'; if (R() < .5) E(m, s, 'miss', 'Šut ' + sp.name + ' blokiran.'); if (R() < .45) { m.st[s].co++; m.setp = { side: s, kind: 'corner' }; } }
        else { fr.type = 'miss'; if (R() < .5) E(m, s, 'miss', pick([sp.name + (head ? ' glavom pored gola.' : ' šutira pored gola.'), sp.name + ' preko prečke' + (kind === 'long' ? ' s dvadesetak metara.' : '.'), 'Neprecizan udarac ' + sp.name + '.'])); }
      }
    }
    const attW = (p, r) => r === 'GK' ? 0 : (ROLES[r].c[0] + .06);
    if (setp && setp.kind === 'pen') {
      const pk = m.lu[s].indexOf(cl(S, m, s).pen), si = pk >= 0 ? pk : wpick(S, m, s, (p, r) => r === 'GK' ? 0 : p.a.sho * p.a.sho), sp = P(s, si);
      if (sp) { m.st[s].sh++; fr.idx = si; fr.kind = 'pen'; if (R() < clamp(.77 + (sp.a.sho - 70) * .004, .6, .9)) { m.st[s].on++; goal(S, m, s, si, -1, fr, 'iz penala'); } else if (R() < .7) { m.st[s].on++; fr.type = 'save'; if (gkp) m.rat[gkp.id] += .8; E(m, s, 'save', (gkp ? gkp.name : 'Golman') + ' brani penal! ' + sp.name + ' nije uspio.'); } else { fr.type = 'miss'; E(m, s, 'miss', sp.name + ' šalje penal pored gola.'); } }
    } else if (setp && setp.kind === 'corner') {
      const hi = wpick(S, m, s, (p, r) => r === 'GK' ? 0 : p.a.phy * (r === 'CB' || r === 'ST' ? 1.7 : 1)), ci = wpick(S, m, s, (p, r, i) => r === 'GK' || i === hi ? 0 : p.a.pas * p.a.pas);
      fr.kind = 'corner'; fr.idx = hi; fr.idx2 = ci; fr.type = 'clear'; fr.def = wpick(S, m, o, (p, r) => r === 'GK' ? .6 : ROLES[r].c[2] + .1);
      if (R() < .3 * Math.pow(st[s].att / st[o].def, .8)) shoot(hi, ci, .85, 'corner', 'nakon kornera', true);
      else if (R() < .3) E(m, s, 'info', 'Korner za ' + C(s) + ', odbrana izbija.');
    } else if (setp && setp.kind === 'fk') {
      const ti = wpick(S, m, s, (p, r) => r === 'GK' ? 0 : Math.pow(p.a.sho + p.a.tec, 3));
      fr.kind = 'fk'; fr.idx = ti; fr.type = 'clear'; fr.def = wpick(S, m, o, (p, r) => r === 'GK' ? .6 : ROLES[r].c[2] + .1);
      if (R() < .55) shoot(ti, -1, .5, 'fk', 'iz slobodnog udarca');
      else { const hi = wpick(S, m, s, (p, r, i) => r === 'GK' || i === ti ? 0 : p.a.phy * (r === 'CB' || r === 'ST' ? 1.7 : 1)); fr.kind = 'fkc'; fr.idx = hi; fr.idx2 = ti; if (R() < .28) shoot(hi, ti, .8, 'fkc', 'nakon slobodnog udarca', true); }
    } else if (R() < .0033) {
      const fi = wpick(S, m, o, (p, r) => r === 'GK' ? .1 : ROLES[r].c[2] + .1), fp = P(o, fi), vi = wpick(S, m, s, attW);
      m.setp = { side: s, kind: 'pen' }; fr.kind = 'dribble'; fr.type = 'foul'; fr.idx = vi; fr.def = fi; fr.box = true;
      E(m, s, 'pen', 'Penal za ' + C(s) + '!' + (fp ? ' Prekršaj je napravio ' + fp.name + '.' : ''));
    } else if (R() < pShot * 1.22) {
      if (R() < [.09, .14, .22][T[o].line]) {
        const ri2 = wpick(S, m, s, (p, r) => r === 'GK' ? 0 : ROLES[r].c[0] * p.a.pac), ai = wpick(S, m, s, (p, r, i) => r === 'GK' || i === ri2 ? 0 : ROLES[r].c[1] * p.a.pas), rp = P(s, ri2);
        m.st[s].off++; fr.kind = 'through'; fr.type = 'offside'; fr.idx = ri2; fr.idx2 = ai;
        if (rp && R() < .6) E(m, s, 'info', pick(['Ofsajd: ' + rp.name + ' (' + C(s) + ') je krenuo prerano.', 'Zastavica je gore, ' + rp.name + ' u ofsajdu.']));
      } else {
        const fre = tv(T[s], 'free'), w = { through: 3 * [.9, 1, 1.12][fre], cross: 1.4 + (T[s].width === 2 ? 1.6 : T[s].width === 0 ? -.8 : 0), dribble: 1.5 * [.6, 1, 1.5][tv(T[s], 'drib')] * [.8, 1, 1.2][fre], long: 1 + (T[o].line === 0 ? 1 : 0) + (T[s].pass === 2 ? .3 : 0) + (tv(T[s], 'final') === 2 ? .5 : tv(T[s], 'final') === 0 ? -.4 : 0), counter: T[s].trans === 1 ? 3 : .3 };
        let tot = 0; for (const k in w) tot += w[k]; let x = R() * tot, kind = 'through'; for (const k in w) { x -= w[k]; if (x <= 0) { kind = k; break; } }
        const ai = (si, fn, tag) => wpick(S, m, s, (p, r, i) => r === 'GK' || i === si ? 0 : (fn ? fn(p, r) : (ROLES[r].c[0] + ROLES[r].c[1]) * p.a.pas), tag || 'assist');
        if (kind === 'through') { const si = wpick(S, m, s, (p, r) => attW(p, r) * p.a.sho, 'shot'); shoot(si, ai(si), q * 1.05, kind, ''); }
        else if (kind === 'cross') { const cr = tv(T[s], 'cross'), cf = cr === 2 ? 1 + clamp((st[s].phy - 68) * .006, -.1, .12) : cr === 0 ? 1 + clamp((st[s].pac - 68) * .005, -.08, .1) : 1, si = wpick(S, m, s, (p, r) => attW(p, r) * (cr === 0 ? p.a.pac : p.a.phy) * (r === 'ST' ? 1.6 : 1), 'shot'), ci = ai(si, (p, r) => (['LW', 'RW', 'LB', 'RB'].includes(r) ? 4 : .4) * p.a.pas, 'cross'); shoot(si, ci, q * .9 * cf, kind, 'nakon centaršuta', R() < [.3, .7, .92][cr]); }
        else if (kind === 'long') { const si = wpick(S, m, s, (p, r) => r === 'GK' ? 0 : (ROLES[r].c[1] + .2) * p.a.sho * p.a.sho, 'shot'); shoot(si, ai(si), q * (st[o].sw ? .6 : .5), kind, 'udarcem s distance'); }
        else if (kind === 'counter') { const si = wpick(S, m, s, (p, r) => attW(p, r) * p.a.pac * p.a.sho, 'shot'); shoot(si, ai(si, (p, r) => (ROLES[r].c[2] + ROLES[r].c[1]) * p.a.pas), q * [.95, 1.1, st[o].sw ? 1.2 : 1.32][T[o].line] * 1.08, kind, 'nakon brze kontre'); }
        else {
          const si = wpick(S, m, s, (p, r) => attW(p, r) * p.a.tec * p.a.pac, 'drib'), di = wpick(S, m, o, (p, r) => r === 'GK' ? 0 : ROLES[r].c[2] * p.a.def), sp = P(s, si), dp = P(o, di);
          fr.kind = 'dribble'; fr.idx = si; fr.def = di; fr.idx2 = ai(si);
          if (sp && dp && R() < clamp(.52 + ((sp.a.tec + sp.a.pac) / 2 - dp.a.def) / 70, .25, .8)) { m.rat[sp.id] += .15; m.st[s].dr++; shoot(si, fr.idx2, q * 1.15, 'dribble', 'nakon solo prodora'); if (fr.type !== 'goal' && R() < .35) E(m, s, 'info', sp.name + ' driblingom prolazi ' + dp.name + '.'); }
          else if (sp && dp) { fr.type = 'lost'; m.rat[dp.id] += .15; m.st[o].tk++; if (R() < .45) E(m, o, 'info', pick([dp.name + ' čistim startom oduzima loptu ' + sp.name + '.', sp.name + ' pokušava dribling, ' + dp.name + ' ga zaustavlja.'])); }
        }
      }
    } else if (R() < (tv(T[s], 'build') === 0 && T[o].press === 2 ? .15 : .1)) {
      const di = wpick(S, m, o, (p, r) => r === 'GK' ? 0 : ROLES[r].c[2] + ROLES[r].c[1] * .5), dp = P(o, di);
      if (dp) { fr.type = 'lost'; fr.def = di; m.st[o].tk++; m.rat[dp.id] += .05; }
    }
    if (fouled && fr.type === 'play') { fr.type = 'foul'; if (!m.setp && R() < .13) { m.setp = { side: s, kind: 'fk' }; E(m, s, 'info', 'Slobodan udarac za ' + C(s) + ' u blizini šesnaesterca.'); } }
    // povrede
    const pitch = Math.min(cl(S, m, 0).fac.trava, 3);
    if (R() < .0042 * (1 - .15 * pitch - .08 * (cl(S, m, 0).fac.navodnjavanje || 0))) {
      const k = R() < .5 ? 0 : 1, ii = wpick(S, m, k, () => 1), ip = S.players[m.lu[k][ii]];
      if (ip) {
        ip.inj = ri(1, 6); E(m, k, 'inj', ip.name + ' se povrijedio i ne može nastaviti (' + ip.inj + ' sedm.).');
        const b = bestBench(S, m, k, slotsOf(cl(S, m, k).tactics)[ii][0]);
        if (!(b && doSub(S, m, k, ii, b))) m.lu[k][ii] = null;
      }
    }
    for (let k = 0; k < 2; k++) if (k !== m.user || m.auto) aiSubs(S, m, k);
    m.frame = fr;
    const end = 90 + m.add2 + (m.et ? 30 : 0);
    if (m.min === 90 && !m.et) E(m, -1, 'info', 'Sudijska nadoknada: ' + m.add2 + ' min.');
    if (m.min === 45 || (m.et && m.min === 105 + m.add2)) { m.half = true; E(m, -1, 'info', m.min === 45 ? 'Poluvrijeme.' : 'Kraj prvog produžetka.'); }
    if (m.min >= end) {
      if (m.cup && m.sc[0] === m.sc[1]) {
        if (!m.et) { m.et = true; m.half = true; E(m, -1, 'info', 'Neriješeno nakon 90 minuta. Igraju se produžeci.'); return; }
        let a = 0, b = 0; for (let i = 0; i < 5; i++) { if (R() < .76) a++; if (R() < .76) b++; } while (a === b) { if (R() < .76) a++; if (R() < .76) b++; }
        m.pens = [a, b]; E(m, -1, 'info', 'Penali: ' + a + ':' + b + '.');
      }
      m.done = true; E(m, -1, 'info', 'Kraj utakmice.');
    }
  }
  function sendOff(S, m, s, idx, straight) {
    const p = S.players[m.lu[s][idx]]; if (!p) return;
    m.st[s].rc++; m.rat[p.id] -= 1.2; if (!m.fr) p.susp = straight ? 2 : 1; m.lu[s][idx] = null; m.sent.push(p.id);
    E(m, s, 'rc', 'Crveni karton! ' + p.name + ' (' + cl(S, m, s).name + ') napušta teren' + (straight ? '.' : ' nakon drugog žutog.'));
  }
  function goal(S, m, s, si, ai, fr, extra) {
    const o = 1 - s, sp = S.players[m.lu[s][si]], ap = ai >= 0 ? S.players[m.lu[s][ai]] : null, gk = S.players[m.lu[o][0]];
    m.sc[s]++; fr.type = 'goal'; fr.idx = si; fr.idx2 = ai;
    m.rat[sp.id] += 1.1; if (ap) m.rat[ap.id] += .6; if (gk) m.rat[gk.id] -= .25;
    const slots = slotsOf(cl(S, m, o).tactics); m.lu[o].forEach((pid, i) => { if (pid && ROLES[slots[i][0]].pos === 'DF') m.rat[pid] -= .12; });
    E(m, s, 'goal', pick(['GOL! ', 'GOOOL! ', 'Mreža se trese! ']) + sp.name + ' pogađa za ' + cl(S, m, s).name + (extra ? ' ' + extra : '') + '.' + (ap ? ' Asistencija: ' + ap.name + '.' : ''), { pid: sp.id, aid: ap ? ap.id : null });
  }
  const winner = m => m.sc[0] > m.sc[1] ? 0 : m.sc[1] > m.sc[0] ? 1 : m.pens ? (m.pens[0] > m.pens[1] ? 0 : 1) : -1;

  function demand(S, c) {
    const f = c.fac; const pos = S.table[c.id] ? tableSorted(S).findIndex(r => r.id === c.id) : 9;
    let d = c.fans * (1.25 - pos * .05) * (1 + .05 * f.reflektori + .04 * f.parking + .025 * roofs(c) + .01 * f.mreze + .03 * cnt(c, 'tifo') + .01 * cnt(c, 'mosaic') + .01 * (f.ozvucenje || 0) + .02 * (f.kapije || 0) + .01 * (f.statua || 0) + .02 * (f.show || 0) + .02 * cnt(c, 'rooflights')) * clamp(1.4 - c.ticket / 20, .3, 1.4);
    if (isWinter(S) && !f.grijanje) d *= .78;
    return Math.round(d);
  }
  const roofs = c => ['W', 'E', 'N', 'S'].filter(k => c.roof && c.roof[k] && c.stands[k] > 0).length;
  const roofCost = (c, k) => 250000 + c.stands[k] * 45;
  function roofStand(S, k) { const u = ensureSx(S.clubs[S.user]); if (u.roof[k]) { u.roof[k] = false; u.sx[k].glass = false; u.sx[k]._roof = true; return { ok: true, msg: 'Krov je skinut s tribine ' + STANDS[k] + '. Ponovno postavljanje je besplatno.' }; } if (u.sx[k]._roof) { u.roof[k] = true; return { ok: true, msg: 'Krov je vraćen.' }; } if (!u.stands[k]) return { ok: false, msg: 'Na toj strani nema tribine.' }; const cost = roofCost(u, k); if (cost > u.money - u.tbudget) return { ok: false, msg: 'Nedostaje ' + fmt(cost - (u.money - u.tbudget)) + ' slobodnih sredstava.' }; u.money -= cost; u.roof[k] = true; S.fin.fac += cost; return { ok: true, msg: 'Tribina ' + STANDS[k] + ' je natkrivena.' }; }
  const TIFO = { cel: 'S', sar: 'N', zel: 'S', bor: 'E', zri: 'E', vel: 'E', sir: 'E' };
  const WORKS = [
    { k: 'tier2', n: 'Drugi sprat', cost: 600e3, d: 'Gornji sprat tribine: +2.000 mjesta.' },
    { k: 'vip', n: 'VIP lože', cost: 250e3, d: '+0,6 KM po gledaocu na svakoj utakmici.' },
    { k: 'tifo', n: 'Navijačka tribina', cost: 30e3, d: 'Zastave, transparenti i koreografija: +3% posjete i jača podrška kod kuće.', toggle: true },
    { k: 'mosaic', n: 'Mozaik od sjedala', cost: 20e3, d: 'Skraćenica kluba ispisana sjedalima: +1% posjete.' },
    { k: 'led', n: 'LED traka na ogradi', cost: 90e3, d: '+1,5% sponzorskog prihoda.' },
    { k: 'glass', n: 'Stakleni krov', cost: 150e3, d: 'Prozirni krov umjesto limenog. Traži natkrivenu tribinu.', toggle: true, roof: true },
    { k: 'arch', n: 'Lučni krov', cost: 120e3, d: 'Zaobljen krov na lučnim nosačima. Traži natkrivenu tribinu.', toggle: true, roof: true },
    { k: 'rooflights', n: 'Krovni reflektori', cost: 160e3, d: 'Red reflektora pod ivicom krova: +2% posjete. Traži natkrivenu tribinu.', roof: true },
    { k: 'seats2', n: 'Udobnija sjedala', cost: 140e3, d: 'Sjedala s višim naslonom: +0,4 KM po gledaocu.' },
    { k: 'facade', n: 'Staklena fasada', cost: 110e3, d: 'Moderna vanjska strana tribine: +1% sponzorskog prihoda.' },
    { k: 'sign', n: 'Natpis kluba', cost: 25e3, d: 'Veliki natpis s imenom kluba na vanjskoj strani tribine.', toggle: true }
  ];
  const CORNERS = { NW: 'Sjever-zapad', NE: 'Sjever-istok', SW: 'Jug-zapad', SE: 'Jug-istok' };
  const defSx = () => ({ W: {}, E: {}, N: {}, S: {} });
  function ensureSx(c) { if (!c.sx) c.sx = defSx(); ['W', 'E', 'N', 'S'].forEach(k => { if (!c.sx[k]) c.sx[k] = {}; }); if (!c.corners) c.corners = {}; for (const f of FAC) if (c.fac[f.k] == null) c.fac[f.k] = 0; return c; }
  const cnt = (c, key) => c.sx ? ['W', 'E', 'N', 'S'].filter(k => c.sx[k] && c.sx[k][key] && c.stands[k] > 0).length : 0;
  const freeCash = c => c.money - c.tbudget;
  function standWork(S, side, key) {
    const u = ensureSx(S.clubs[S.user]), w = WORKS.find(x => x.k === key), sx = u.sx[side];
    if (!u.stands[side]) return { ok: false, msg: 'Na toj strani nema tribine.' };
    if (sx[key] && !w.toggle) return { ok: false, msg: 'Već je urađeno.' };
    if (sx[key] && w.toggle) { sx[key] = false; return { ok: true, msg: w.n + ': uklonjeno.' }; }
    if (w.roof && !u.roof[side]) return { ok: false, msg: 'Prvo natkrij tribinu.' };
    const cost = sx['_' + key] ? 0 : w.cost; if (cost > freeCash(u)) return { ok: false, msg: 'Nedostaje ' + fmt(cost - freeCash(u)) + ' slobodnih sredstava.' };
    u.money -= cost; S.fin.fac += cost; sx[key] = true; sx['_' + key] = true; if (key === 'tier2') { u.stands[side] += 2000; u.cap = capOf(u); }
    return { ok: true, msg: w.n + ' (' + STANDS[side] + '): završeno.' };
  }
  function buildCorner(S, key) {
    const u = ensureSx(S.clubs[S.user]); if (u.bowl) return { ok: false, msg: 'Ovalni stadion nema posebne uglove.' }; if (u.corners[key]) return { ok: false, msg: 'Ugao je već izgrađen.' };
    if (!u.stands[key[0]] || !u.stands[key[1]]) return { ok: false, msg: 'Ugao spaja dvije tribine: obje moraju postojati.' };
    const cost = 300000; if (cost > freeCash(u)) return { ok: false, msg: 'Nedostaje ' + fmt(cost - freeCash(u)) + ' slobodnih sredstava.' };
    u.money -= cost; S.fin.fac += cost; u.corners[key] = true; u.cap = capOf(u); return { ok: true, msg: 'Ugao ' + CORNERS[key] + ': +800 mjesta.' };
  }
  const perFan = c => c.fac.hrana * 1.6 + c.fac.shop * .8 + c.fac.parking * .5 + cnt(c, 'vip') * .6 + (c.fac.fanzona || 0) * .5 + cnt(c, 'seats2') * .4;
  const SPON = ['Vrelo', 'Zmaj Auto', 'Bistrik Kafa', 'Ozren Oprema', 'Kozara Transport', 'Sedra Pekare', 'Una Net', 'Plava Voda', 'Majevica Gradnja', 'Lukavica Energija', 'Trebević Osiguranje', 'Vlašić Mljekara', 'Neretva Turist', 'Drina Elektro', 'Romanija Drvo', 'Bjelašnica Sport'];
  const SLOTS = [{ k: 'shirt', n: 'Glavni sponzor na dresu', w: .34 }, { k: 'sleeve', n: 'Rukav dresa', w: .1 }, { k: 'boards', n: 'Reklame uz teren', w: .16 }, { k: 'stadium', n: 'Sponzor tribine', w: .1 }, { k: 'training', n: 'Trening centar', w: .08, need: 'trening' }, { k: 'bus', n: 'Timski autobus', w: .08, need: 'bus' }];
  const sponBase = c => Math.round((c.rep - 50) * (c.rep - 50) * 30 * (1 + .06 * c.fac.press + .03 * c.fac.semafor + .03 * c.fac.reflektori + .015 * cnt(c, 'led') + .03 * (c.fac.videozid || 0) + .01 * cnt(c, 'facade')) * (c.tier === 1 ? 1 : .4));
  function sponPerf(S) { const u = S.clubs[S.user], tb = tableSorted(S), played = S.table[u.id] ? S.table[u.id].p : 0; const pos = played >= 4 ? tb.findIndex(r => r.id === u.id) + 1 : league(S).sort((a, b) => b.rep - a.rep).findIndex(c => c.id === u.id) + 1; return clamp(1 + (S.board.tgt - pos) * .045 + (S.board.conf - 60) / 220, .75, 1.55); }
  function genSponsors(S, why) {
    const u = S.clubs[S.user]; if (!u.spon) u.spon = {}; const perf = sponPerf(S), base = sponBase(u); S.spOffers = (S.spOffers || []).filter(o => S.week - o.w < 10 && S.season === o.s);
    let n = 0; const used = new Set(Object.values(u.spon).map(x => x.name).concat(S.spOffers.map(o => o.name)));
    for (const sl of SLOTS) { if (u.spon[sl.k] && u.spon[sl.k].years > 1) continue; if (sl.need && !u.fac[sl.need]) continue; if (S.spOffers.filter(o => o.slot === sl.k).length >= 3) continue;
      for (let i = 0; i < 2 + (perf > 1.15 ? 1 : 0); i++) { const names = SPON.filter(x => !used.has(x)); if (!names.length) break; const name = pick(names); used.add(name); const years = ri(1, 3), wk = Math.round(base * sl.w * (.78 + R() * .5) * perf * (years === 3 ? .92 : years === 1 ? 1.06 : 1) / 10) * 10; S.spOffers.push({ id: 'o' + (S.nextId++), slot: sl.k, name, wk, years, bonus: Math.round(wk * (6 + R() * 10) / 1000) * 1000, w: S.week, s: S.season }); n++; } }
    if (n && why) news(S, why + ' Novih ponuda sponzora: ' + n + '.', 'good'); return n;
  }
  function signSponsor(S, id) { const u = S.clubs[S.user], o = (S.spOffers || []).find(x => x.id === id); if (!o) return { ok: false, msg: 'Ponuda više ne važi.' }; u.spon[o.slot] = { name: o.name, wk: o.wk, years: o.years, bonus: o.bonus }; S.spOffers = S.spOffers.filter(x => x.slot !== o.slot && x.name !== o.name); news(S, 'Potpisan sponzorski ugovor: ' + o.name + ' (' + SLOTS.find(x => x.k === o.slot).n.toLowerCase() + '), ' + fmt(o.wk) + ' sedmično, ' + o.years + ' sez.', 'good'); return { ok: true, msg: o.name + ' je novi sponzor.' }; }
  function dropSponsor(S, slot) { const u = S.clubs[S.user], x = u.spon[slot]; if (!x) return { ok: false }; const fee = x.wk * 6; if (fee > freeCash(u)) return { ok: false, msg: 'Raskid košta ' + fmt(fee) + ', a nemaš toliko slobodnih sredstava.' }; u.money -= fee; delete u.spon[slot]; genSponsors(S); return { ok: true, msg: 'Ugovor raskinut uz penale ' + fmt(fee) + '.' }; }
  function renameSponsor(S, slot, name) { const u = S.clubs[S.user]; if (u.spon[slot] && name.trim()) u.spon[slot].name = name.trim().slice(0, 28); return { ok: true }; }
  function setRef(S, t) { const u = S.clubs[S.user]; if (!u.fac.reflektori) return { ok: false, msg: 'Prvo kupi reflektore.' }; if (t === 2 && roofs(u) < 2) return { ok: false, msg: 'Krovni reflektori traže bar dvije natkrivene tribine.' }; u.reftip = t; return { ok: true }; }
  const sponsorWeek0 = c => Math.round((c.rep - 50) * (c.rep - 50) * 30 * (1 + .06 * c.fac.press + .03 * c.fac.semafor + .03 * c.fac.reflektori + .015 * cnt(c, 'led') + .03 * (c.fac.videozid || 0) + .01 * cnt(c, 'facade')) * (c.tier === 1 ? 1 : .4)) + (c.fac.muzej || 0) * 1500;
  const upkeep = c => Math.round((capOf(c) * .35 + Object.values(c.fac).reduce((a, b) => a + b, 0) * 600) * (c.fac.solar ? .75 : 1));
  const sponsorWeek = c => c.spon ? Math.round(sponBase(c) * .35) + Object.values(c.spon).reduce((a, x) => a + x.wk, 0) + (c.fac.muzej || 0) * 1500 : sponsorWeek0(c);
  function capOf(c) { return c.stands.W + c.stands.E + c.stands.N + c.stands.S + (c.corners ? Object.values(c.corners).filter(Boolean).length * 800 : 0); }

  function finishMatch(S, m, fx) {
    const w = winner(m);
    [0, 1].forEach(s => {
      const c = cl(S, m, s);
      for (const pid in m.played) { const p = S.players[pid]; if (!p || p.club !== c.id) continue; p.apps++; p.rs += clamp(m.rat[pid] + (w === s ? .3 : w === 1 - s ? -.2 : 0), 3, 10); }
      squad(S, c.id).forEach(p => p.mor = clamp(p.mor + (w === s ? 5 : w === -1 ? 0 : -5) * (m.fr ? .3 : 1), 10, 100));
    });
    m.ev.forEach(e => { if (e.type === 'goal') { S.players[e.pid].g++; if (e.aid) S.players[e.aid].as++; } });
    if (!m.cup && !m.fr) {
      const a = S.table[m.h], b = S.table[m.a]; a.p++; b.p++; a.gf += m.sc[0]; a.ga += m.sc[1]; b.gf += m.sc[1]; b.ga += m.sc[0];
      if (w === 0) { a.w++; b.l++; a.pts += 3; } else if (w === 1) { b.w++; a.l++; b.pts += 3; } else { a.d++; b.d++; a.pts++; b.pts++; }
    }
    const hc = S.clubs[m.h]; hc.cap = capOf(hc);
    const att = Math.min(hc.cap, Math.round(demand(S, hc) * (m.fr ? .35 : m.cup ? .8 : 1) * (.85 + R() * .3) * (1 + (S.clubs[m.a].fans / 20000))));
    m.att = att; const tk = att * hc.ticket, ex = Math.round(att * perFan(hc));
    hc.money += tk + ex; if (hc.id === S.user) { S.fin.tickets += tk; S.fin.extra += ex; }
    if (fx) fx.res = { sc: m.sc.slice(), pens: m.pens, att };
  }
  function simFull(S, m) { while (!m.done) step(S, m); }
  function tableSorted(S) { return Object.keys(S.table).map(id => Object.assign({ id }, S.table[id])).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || (a.id < b.id ? -1 : 1)); }

  function drawCup(S) {
    const wk = S.cal[S.week]; if (wk.type !== 'C' || wk.matches.length) return;
    const ids = S.cup.alive.slice(); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[ids[i], ids[j]] = [ids[j], ids[i]]; }
    for (let i = 0; i + 1 < ids.length; i += 2) {
      let h = ids[i], a = ids[i + 1]; if (S.clubs[h].tier < S.clubs[a].tier) [h, a] = [a, h];
      wk.matches.push({ h, a, res: null, neutral: ids.length === 2 });
    }
  }
  function userFixture(S) { if (S.week >= S.cal.length) return null; drawCup(S); return S.cal[S.week].matches.find(f => !f.res && (f.h === S.user || f.a === S.user)) || null; }
  function prepClubs(S) { for (const c of Object.values(S.clubs)) { c.tactics._capt = c.capt; c.tactics._atm = cnt(c, 'tifo'); if (c.id !== S.user) autoLineup(S, c); else if (!lineupOk(S, c)) { autoLineup(S, c, true); } } }
  function startUserMatch(S) {
    const f = userFixture(S); if (!f) return null;
    prepClubs(S);
    const wk = S.cal[S.week];
    S._susp = Object.values(S.players).filter(p => p.susp > 0).map(p => p.id);
    const m = newMatch(S, f.h, f.a, { cup: wk.type === 'C', fr: wk.type === 'F', neutral: f.neutral, user: f.h === S.user ? 0 : 1 });
    m.fx = f; return m;
  }
  // Odigraj ostatak sedmice. um = zavrsena korisnikova utakmica ili null.
  function playWeek(S, um) {
    drawCup(S);
    const wk = S.cal[S.week];
    if (!um) { prepClubs(S); S._susp = Object.values(S.players).filter(p => p.susp > 0).map(p => p.id); }
    if (um) { const fx = wk.matches.find(f => f.h === um.h && f.a === um.a); finishMatch(S, um, fx); }
    for (const f of wk.matches) { if (f.res) continue; const m = newMatch(S, f.h, f.a, { cup: wk.type === 'C', fr: wk.type === 'F', neutral: f.neutral }); simFull(S, m); finishMatch(S, m, f); f.w = winner(m); }
    if (um) wk.matches.find(f => f.h === um.h && f.a === um.a).w = winner(um);
    if (um && wk.type === 'L') { const us = um.h === S.user ? 0 : 1, w = winner(um), pts = w === us ? 3 : w === -1 ? 1 : 0; S.board.conf = clamp(S.board.conf + (pts - (S.board.ppg || 1.2)) * 4, 0, 100); }
    if (wk.type === 'C') {
      S.cup.alive = wk.matches.map(f => f.w === 0 ? f.h : f.a);
      const uf = wk.matches.find(f => f.h === S.user || f.a === S.user);
      if (uf) { const thru = S.cup.alive.includes(S.user); news(S, wk.name + ': ' + (thru ? 'prošli ste dalje.' : 'ispali ste iz Kupa.')); S.board.conf = clamp(S.board.conf + (thru ? 4 : -4), 0, 100); }
      if (S.cup.alive.length === 1) { S.cup.winner = S.cup.alive[0]; const c = S.clubs[S.cup.winner]; c.money += 200000; if (c.id === S.user) S.fin.prize += 200000; news(S, c.name + ' je osvajač Kupa BiH.', 'good'); }
    }
    (S._susp || []).forEach(pid => { const p = S.players[pid]; if (p && p.susp > 0) p.susp--; }); S._susp = null;
    weekly(S);
    if (S.board.conf <= 8 && lw(S) >= 10 && !S.sacked) { S.sacked = true; S.sackMsg = 'Uprava je izgubila povjerenje nakon loših rezultata.'; news(S, S.sackMsg, 'bad'); }
    S.week++;
    if (S.week >= S.cal.length) endSeason(S);
  }
  function weekly(S) {
    const win = isWindow(S);
    for (const c of Object.values(S.clubs)) {
      const sq = squad(S, c.id); const wages = sq.reduce((a, p) => a + p.wage, 0) + squad(S, c.id, true).length * 40, sp = sponsorWeek(c);
      const up = upkeep(c); c.money += sp - wages - up; if (c.id === S.user) { S.fin.sponsor += sp; S.fin.wages += wages; S.fin.upkeep += up; }
      if (c.id !== S.user && c.money < 0) c.money = 0;
      const inten = c.id === S.user ? c.trainInt : 1, foc = TRAIN[c.id === S.user ? c.trainFocus : 0].a;
      for (const p of sq.concat(squad(S, c.id, true))) {
        if (p.inj > 0) { p.inj--; p.fit = Math.min(p.fit, 80); if (!p.inj && c.id === S.user) news(S, p.name + ' se oporavio od povrede.'); }
        p.fit = clamp(p.fit + [30, 24, 16][inten] + 4 * c.fac.svlacionice + 2 * (c.fac.bus || 0) + 3 * (c.fac.hotel || 0), 30, 100);
        p.mor += ((c.fac.hotel ? 67 : 60) - p.mor) * .05;
        if (!p.inj && R() < [.003, .007, .016][inten] * (1 - .15 * (c.fac.teretana || 0))) { p.inj = ri(1, 4); if (c.id === S.user) news(S, p.name + ' se povrijedio na treningu (' + p.inj + ' sedm.).', 'bad'); }
        const o = ovr(p), base = p.age <= 21 ? .22 : p.age <= 24 ? .14 : p.age <= 28 ? .06 : .02;
        if (R() < base * clamp((p.pot - o) / 8, 0, 1) * [.7, 1, 1.3][inten] * (1 + .15 * c.fac.trening + .06 * (c.fac.teretana || 0)) * (p.youth ? .8 + .12 * c.fac.skola : 1)) {
          const pool = p.role === 'GK' ? ['gk', 'gk', 'phy', 'pas'] : foc.concat(Object.keys(ROLES[p.role].w)); const k = pick(pool); if (k !== 'gk' || p.role === 'GK') p.a[k] = Math.min(95, p.a[k] + 1);
        }
        if (p.age >= 31 && R() < .04) { const k = pick(['pac', 'phy']); p.a[k] = Math.max(20, p.a[k] - 1); }
      }
    }
    const u = S.clubs[S.user];
    S.offers = S.offers.filter(o => S.week - o.w < 2 && S.players[o.pid] && S.players[o.pid].club === S.user);
    if (win) {
      for (const p of squad(S, S.user)) {
        if (S.offers.some(o => o.pid === p.id)) continue;
        if (R() < (p.listed ? .4 : ovr(p) >= u.rep ? .03 : 0)) {
          const cs = Object.values(S.clubs).filter(c => c.id !== S.user && c.money > value(p) * .5); if (!cs.length) continue;
          const c = pick(cs), fee = Math.min(c.money, Math.round(value(p) * (p.listed ? .75 + R() * .4 : 1.1 + R() * .5) / 1000) * 1000);
          S.offers.push({ pid: p.id, from: c.id, fee, w: S.week }); news(S, c.name + ' nudi ' + fmt(fee) + ' za igrača ' + p.name + '.', 'offer');
        }
      }
      if (R() < .3) {
        const cs = Object.values(S.clubs).filter(c => c.id !== S.user), b = pick(cs), sel = pick(cs.filter(c => c !== b && squad(S, c.id).length > 21));
        if (sel) { const cand = squad(S, sel.id).filter(p => !sel.lineup.includes(p.id) && ovr(p) >= b.rep - 5 && value(p) * 1.1 <= b.money * .6); if (cand.length) { const p = pick(cand), fee = Math.round(value(p) * 1.1 / 1000) * 1000; b.money -= fee; sel.money += fee; sign(S, p, b, 3); tlog(S, p, sel, b, fee); } }
      }
      if (R() < .25 && S.free.length) { const c = pick(Object.values(S.clubs).filter(c => c.id !== S.user)); const pid = pick(S.free); sign(S, S.players[pid], c, 2); }
    }
    if ((lw(S) === 12 || lw(S) === 24) && sponPerf(S) > 1.02) genSponsors(S, 'Dobri rezultati privlače sponzore.');
    if (lw(S) === 19) { youthIntake(S, u, 2 + Math.floor(u.fac.skola / 2)); news(S, 'Stigla je nova generacija iz omladinske škole.', 'good'); }
    if (lw(S) === 30) { const ex = squad(S, S.user).filter(p => p.contract <= 1); if (ex.length) news(S, 'Ugovori ističu na kraju sezone: ' + ex.map(p => p.name).join(', ') + '.', 'bad'); }
    u.tbudget = Math.max(0, Math.min(u.tbudget, u.money));
    if (u.money < 0) news(S, 'Klub je u minusu (' + fmt(u.money) + '). Prodaj igrača ili smanji troškove.', 'bad');
  }
  function youthIntake(S, c, n) {
    for (let i = 0; i < n; i++) {
      const rng = mulberry(hash(c.id + S.season + ':' + S.nextId));
      const lvl = c.fac.skola;
      mkPlayer(S, { name: genName(rng), role: pick2(rng), tgt: 40 + lvl * 2.5 + rng() * 12, age: 15 + Math.floor(rng() * 4), club: c.id, youth: true, pot: Math.round(58 + lvl * 3 + rng() * 22), contract: 3 }, rng).wage = 40;
    }
  }
  function sign(S, p, c, years) {
    const old = S.clubs[p.club];
    const fi = S.free.indexOf(p.id); if (fi >= 0) S.free.splice(fi, 1);
    p.club = c.id; p.contract = years; p.listed = false; p.youth = false; p.wage = Math.max(p.wage, wageDemand(p));
    const nums = new Set(squad(S, c.id).filter(x => x !== p).map(x => x.num)); if (!p.num || nums.has(p.num)) { let n = 2; while (nums.has(n)) n++; p.num = n; }
    if (old && old.id !== S.user) autoLineup(S, old); if (old && old.id === S.user) { old.lineup = old.lineup.map(x => x === p.id ? null : x); old.bench = old.bench.filter(x => x !== p.id); }
  }
  const fmt = n => (n < 0 ? '-' : '') + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' KM';

  function askFee(S, p) { const c = S.clubs[p.club]; if (!c) return 0; const core = c.lineup.includes(p.id); return Math.round(value(p) * (core ? 1.6 : 1.1) * (squad(S, c.id).length <= 18 ? 2 : 1) / 1000) * 1000; }
  function askWage(S, p) { const u = S.clubs[S.user]; return Math.round(wageDemand(p) * (1 + Math.max(0, ovr(p) - u.rep) * .03) / 10) * 10; }
  function bid(S, pid, fee, wage) {
    const p = S.players[pid], u = S.clubs[S.user], free = !p.club;
    if (!free && !isWindow(S)) return { ok: false, msg: 'Prelazni rok je zatvoren. Slobodne igrače možeš dovesti bilo kada.' };
    if (squad(S, S.user).length >= 36) return { ok: false, msg: 'Roster je pun (36 igrača).' };
    if (free) fee = 0;
    if (fee > u.tbudget) return { ok: false, msg: 'Odšteta je veća od transfer budžeta (' + fmt(u.tbudget) + ').' };
    if (!free && fee < askFee(S, p)) { const ask = askFee(S, p); return fee >= ask * .7 ? { ok: false, counter: ask, msg: S.clubs[p.club].name + ' traži ' + fmt(ask) + '. Iznos je upisan u ponudu.' } : { ok: false, msg: S.clubs[p.club].name + ' odbija ponudu kao preniskom.' }; }
    if (wagesOf(S, u) + wage > u.wbudget) return { ok: false, msg: 'Plata ne staje u budžet za plate. Slobodno: ' + fmt(Math.max(0, u.wbudget - wagesOf(S, u))) + ' sedmično.' };
    if (ovr(p) - u.rep > 14) return { ok: false, msg: p.name + ' ne želi preći u klub ovog ranga.' };
    if (wage < askWage(S, p)) return { ok: false, msg: p.name + ' traži veću platu (oko ' + fmt(askWage(S, p)) + ' sedmično).' };
    const sc = S.clubs[p.club]; if (!free) { sc.money += fee; u.money -= fee; u.tbudget -= fee; S.fin.tout += fee; }
    sign(S, p, u, 3); p.wage = wage; tlog(S, p, sc, u, fee); S.short = S.short.filter(x => x !== p.id);
    news(S, 'Potpisan ' + p.name + (free ? ' kao slobodan igrač.' : ' za ' + fmt(fee) + '.'), 'good');
    return { ok: true, msg: p.name + ' je novi igrač kluba.' };
  }
  function acceptOffer(S, i) {
    const o = S.offers[i]; if (!o) return; const p = S.players[o.pid], c = S.clubs[o.from], u = S.clubs[S.user];
    if (squad(S, S.user).length <= 16) return { ok: false, msg: 'Ne možeš ispod 16 igrača u rosteru.' };
    u.money += o.fee; u.tbudget += Math.round(o.fee * .6); c.money = Math.max(0, c.money - o.fee); S.fin.tin += o.fee; sign(S, p, c, 3); tlog(S, p, u, c, o.fee); S.offers.splice(i, 1);
    news(S, p.name + ' prodan u ' + c.name + ' za ' + fmt(o.fee) + '.'); return { ok: true };
  }
  function release(S, pid) {
    const p = S.players[pid], u = S.clubs[S.user], cost = p.youth ? 0 : p.wage * 8;
    if (!p.youth && squad(S, S.user).length <= 16) return { ok: false, msg: 'Ne možeš ispod 16 igrača u rosteru.' };
    u.money -= cost; u.lineup = u.lineup.map(x => x === pid ? null : x); u.bench = u.bench.filter(x => x !== pid);
    if (p.youth) delete S.players[pid]; else { p.club = null; p.listed = false; S.free.push(pid); }
    return { ok: true, msg: p.name + ' je otpušten' + (cost ? ' (otpremnina ' + fmt(cost) + ').' : '.') };
  }
  function renew(S, pid, years) {
    const p = S.players[pid]; if (p.mor < 35) return { ok: false, msg: p.name + ' je nezadovoljan i ne želi produžiti.' };
    const w = Math.round(Math.max(p.wage, wageDemand(p) * 1.1) / 10) * 10; if (wagesOf(S, S.clubs[S.user]) - p.wage + w > S.clubs[S.user].wbudget) return { ok: false, msg: 'Nova plata ne staje u budžet za plate.' }; p.wage = w; p.contract = years;
    return { ok: true, msg: 'Ugovor produžen na ' + years + ' god., plata ' + fmt(w) + ' sedmično.' };
  }
  function promote(S, pid) { const p = S.players[pid]; p.youth = false; p.contract = 3; p.wage = wageDemand(p); const nums = new Set(squad(S, p.club).map(x => x.num)); let n = 30; while (nums.has(n)) n++; p.num = n; return { ok: true, msg: p.name + ' je prebačen u prvi tim.' }; }
  function upgrade(S, k) {
    const u = S.clubs[S.user], f = FAC.find(x => x.k === k), lvl = u.fac[k]; if (lvl >= f.cost.length) return { ok: false, msg: 'Već je na najvišem nivou.' };
    if (k === 'hotel' && !u.fac.trening) return { ok: false, msg: 'Hotel se gradi u sklopu trening centra. Prvo izgradi trening centar.' };
    const cost = f.cost[lvl]; if (cost > u.money - u.tbudget) return { ok: false, msg: 'Nedostaje ' + fmt(cost - (u.money - u.tbudget)) + ' slobodnih sredstava (izvan transfer budžeta).' };
    u.money -= cost; u.fac[k]++; S.fin.fac += cost; return { ok: true, msg: f.n + ': nivo ' + u.fac[k] + '.' };
  }
  const standCost = c => 380 * 1000 + Math.round(capOf(c) / 1000) * 12000;
  function expand(S, side) {
    const u = S.clubs[S.user], cost = standCost(u); if (cost > u.money - u.tbudget) return { ok: false, msg: 'Nedostaje ' + fmt(cost - (u.money - u.tbudget)) + ' slobodnih sredstava (izvan transfer budžeta).' };
    if (u.stands[side] >= 14000) return { ok: false, msg: 'Ova tribina je na maksimumu.' };
    u.money -= cost; u.stands[side] += 1000; u.cap = capOf(u); S.fin.fac += cost; return { ok: true, msg: 'Tribina ' + STANDS[side] + ': +1.000 mjesta.' };
  }

  function endSeason(S) {
    const tb = tableSorted(S), u = S.clubs[S.user];
    const champ = S.clubs[tb[0].id]; const upos = tb.findIndex(r => r.id === S.user) + 1;
    tb.forEach((r, i) => { const c = S.clubs[r.id], pr = (tb.length - i) * 40000; c.money += pr; if (c.id === S.user) S.fin.prize += pr; c.fans = Math.round(c.fans * (1.06 - i * .012)); c.rep = clamp(c.rep + (i < 2 ? 1 : i >= tb.length - 2 ? -1 : 0), 55, 85); });
    const top = Object.values(S.players).filter(p => p.club && S.clubs[p.club].tier === 1).sort((a, b) => b.g - a.g)[0];
    S.hist.unshift({ season: S.season, champ: champ.name, cup: S.cup.winner ? S.clubs[S.cup.winner].name : '-', pos: upos, top: top ? top.name + ' (' + top.g + ')' : '-' });
    const ok = upos <= S.board.tgt, best = squad(S, S.user).filter(p => p.apps >= 8).sort((a, b) => b.rs / b.apps - a.rs / a.apps)[0];
    S.board.conf = clamp(S.board.conf + (ok ? 20 : -6 * (upos - S.board.tgt)), 0, 100); S.board.keep = true;
    S.summary = { season: S.season, champ: champ.name, cup: S.cup.winner ? S.clubs[S.cup.winner].name : '-', pos: upos, tgt: S.board.tgt, txt: S.board.txt, ok, prize: S.fin.prize, top: top ? top.name + ' (' + top.g + ' gol.)' : '-', best: best ? best.name + ' (' + (best.rs / best.apps).toFixed(2) + ')' : '-', table: tb.map(r => [S.clubs[r.id].name, r.pts, r.id === S.user]), down: tb.slice(-2).map(r => S.clubs[r.id].name), club: u.name };
    S.mgr.hist.unshift({ season: S.season, club: u.name, pos: upos, champ: tb[0].id === S.user, cup: S.cup.winner === S.user });
    if (!S.troph) S.troph = []; S.troph.unshift({ season: S.season, club: tb[0].id, name: champ.name, t: 'liga' }); if (S.cup.winner) S.troph.unshift({ season: S.season, club: S.cup.winner, name: S.clubs[S.cup.winner].name, t: 'kup' });
    if (u.spon) for (const k of Object.keys(u.spon)) { const x = u.spon[k]; if (tb[0].id === S.user && x.bonus) { u.money += x.bonus; S.fin.prize += x.bonus; } x.years--; if (x.years <= 0) { news(S, 'Istekao je sponzorski ugovor: ' + x.name + '.'); delete u.spon[k]; } }
    const down = tb.slice(-2).map(r => r.id);
    const ups = Object.values(S.clubs).filter(c => c.tier === 2).sort((a, b) => (b.rep + R() * 6) - (a.rep + R() * 6)).slice(0, 2);
    down.forEach(id => S.clubs[id].tier = 2); ups.forEach(c => { c.tier = 1; c.rep = Math.max(c.rep, 62); });
    if (down.includes(S.user)) { S.sacked = true; S.sackMsg = 'Klub je ispao iz lige.'; } else if (S.board.conf <= 12) { S.sacked = true; S.sackMsg = 'Uprava nije zadovoljna sezonom i raskida ugovor.'; }
    S.summary.sacked = S.sacked; S.summary.ups = ups.map(c => c.name);
    S.season++;
    for (const p of Object.values(S.players)) {
      p.age++; p.g = p.as = p.apps = p.rs = 0; p.yel = 0; p.susp = 0; p.inj = 0; p.fit = 100;
      if (!p.club) { if (p.age > 34) { S.free.splice(S.free.indexOf(p.id), 1); delete S.players[p.id]; } continue; }
      if (p.youth) { if (p.age >= 20) { if (p.club === S.user) news(S, p.name + ' je prerastao omladinski pogon i napustio klub.'); delete S.players[p.id]; } continue; }
      p.contract--;
      if (p.age >= 36 && R() < .6) { if (p.club === S.user) news(S, p.name + ' je završio karijeru.'); delete S.players[p.id]; continue; }
      if (p.contract <= 0) {
        if (p.club === S.user || R() < .15) { if (p.club === S.user) news(S, p.name + ' je otišao po isteku ugovora.', 'bad'); p.club = null; p.listed = false; S.free.push(p.id); }
        else p.contract = ri(1, 3);
      }
    }
    for (const c of Object.values(S.clubs)) {
      c.lineup = c.lineup.map(pid => S.players[pid] && S.players[pid].club === c.id ? pid : null); c.bench = c.bench.filter(pid => S.players[pid] && S.players[pid].club === c.id);
      if (c.id === S.user) continue;
      c.money = Math.min(c.money, (c.rep - 50) * (c.rep - 50) * 4000);
      let sq = squad(S, c.id); const rng = mulberry(hash(c.id + S.season));
      const need = r => sq.filter(p => p.role === r).length;
      while (sq.length < 22 || need('GK') < 2) { const role = need('GK') < 2 ? 'GK' : pick2(rng); mkPlayer(S, { name: genName(rng), role, tgt: c.rep - 6 + rng() * 8, age: 18 + Math.floor(rng() * 6), club: c.id, num: 40 + sq.length }, rng); sq = squad(S, c.id); }
    }
    const frng = mulberry(hash('free' + S.season)); while (S.free.length < 30) S.free.push(mkPlayer(S, { name: genName(frng), role: pick2(frng), tgt: 54 + frng() * 16 }, frng).id);
    youthIntake(S, u, 3 + Math.floor(u.fac.skola / 2));
    S.offers = [];
    startSeason(S);
    for (const c of Object.values(S.clubs)) if (c.id !== S.user) autoLineup(S, c);
    news(S, 'Sezona ' + (S.season - 1) + '/' + (S.season % 100) + ' je završena. Prvak: ' + champ.name + '. Vaš plasman: ' + upos + '. mjesto.', 'good');
    if (S.sacked) news(S, S.sackMsg + ' Uprava vas je smijenila.', 'bad');
  }
  function takeClub(S, cid) { S.user = cid; S.sacked = false; S.offers = []; S.short = []; S.board.keep = false; S.spOffers = []; setupUser(S); genSponsors(S); S.fin = { tickets: 0, extra: 0, sponsor: 0, wages: 0, upkeep: 0, tin: 0, tout: 0, prize: 0, fac: 0 }; youthIntake(S, S.clubs[cid], 4); autoLineup(S, S.clubs[cid]); news(S, 'Preuzeli ste ' + S.clubs[cid].name + '.'); }
  function importRoster(S, cid, text, replace) {
    const rows = text.split('\n').map(l => l.trim()).filter(Boolean); let n = 0;
    if (replace) for (const p of squad(S, cid)) delete S.players[p.id];
    const c = S.clubs[cid], cnt = { DF: 0, MF: 0, FW: 0, GK: 0 };
    for (const l of rows) {
      const a = l.split(/[,;\t]/).map(x => x.trim()); if (a.length < 2) continue;
      let num = 0, pos = 'MF', nat = 'BIH', name = '';
      for (const x of a) { if (/^\d{1,2}$/.test(x)) num = +x; else if (/^(GK|DF|MF|FW)$/i.test(x)) pos = x.toUpperCase(); else if (ROLES[x.toUpperCase()]) pos = x.toUpperCase(); else if (/^[A-Z]{3}$/.test(x)) nat = x; else if (x.length > 2) name = x; }
      if (!name) continue;
      const role = ROLES[pos] ? pos : SUB[pos][cnt[pos]++ % SUB[pos].length], rng = mulberry(hash(name + cid));
      mkPlayer(S, { name: name.slice(0, 40), num, nat, role, tgt: c.rep - 3 + (rng() + rng() + rng() - 1.5) * 7, club: cid }, rng); n++;
    }
    autoLineup(S, c); return n;
  }
  function addPlayer(S, cid, name, role) { const c = S.clubs[cid], rng = mulberry(hash(name + cid + S.nextId)); return mkPlayer(S, { name, role, tgt: c.rep - 3, club: cid, num: 50 + ri(0, 40) }, rng); }

  function migrate(S) {
    if (S.v >= 5) { for (const c of Object.values(S.clubs)) ensureSx(c); if (!S.troph) S.troph = []; const u = S.clubs[S.user]; if (u && !u.spon) { { const b = sponBase(u); u.spon = { shirt: { name: SPON[hash(u.id) % SPON.length], wk: Math.round(b * .3 / 10) * 10, years: 1, bonus: 0 }, boards: { name: SPON[(hash(u.id) + 5) % SPON.length], wk: Math.round(b * .14 / 10) * 10, years: 1, bonus: 0 } }; } u.reftip = u.reftip || 0; genSponsors(S); } return S; }
    if (S.v === 4) return mig5(S);
    if (S.v === 3) return mig5(mig4(S));
    if (S.v === 2) return mig5(mig4(mig3(S)));
    S.v = 2; S.mgr = { name: 'Menadžer', hist: [] }; S.short = []; S.tlog = []; S.intro = false; S.summary = null; S.off = 0; S.board = { conf: 60 };
    for (const c of Object.values(S.clubs)) { c.capt = null; c.pen = null; c.tbudget = 0; c.wbudget = 0; }
    if (S.fin.upkeep == null) S.fin.upkeep = 0;
    setupUser(S); return mig5(mig4(mig3(S)));
  }
  function mig5(S) { S.v = 5; for (const c of Object.values(S.clubs)) { const had = !!c.sx; ensureSx(c); if (!had && TIFO[c.id]) c.sx[TIFO[c.id]] = { tifo: true, _tifo: true }; } return S; }
  function mig4(S) {
    S.v = 4; const all = D.CLUBS.concat(D.POOL);
    for (const c of Object.values(S.clubs)) { const b = all.find(x => x.id === c.id), st = b && b.st; if (!c.roof) c.roof = {}; const r = st ? (st.roof || '') : (c.rep >= 62 ? 'W' : ''); ['W', 'E', 'N', 'S'].forEach(k => { c.roof[k] = !!c.roof[k] || r.includes(k); if (st && c.id !== S.user) c.stands[k] = st[k]; }); c.cap = capOf(c); }
    return S;
  }
  function mig3(S) {
    S.v = 3; const all = D.CLUBS.concat(D.POOL);
    for (const p of Object.values(S.players)) if (!p.youth) p.wage = Math.min(p.wage, wageDemand(p));
    { const u = S.clubs[S.user]; if (u) u.wbudget = Math.max(Math.round(wagesOf(S, u) * 1.12 / 100) * 100 + 500, Math.min(u.wbudget, wagesOf(S, u) * 3)); }
    for (const c of Object.values(S.clubs)) {
      const b = all.find(x => x.id === c.id) || {}, k = c.fac.krov || 0;
      c.roof = { W: k >= 1, E: k >= 2, N: k >= 2, S: k >= 2 }; delete c.fac.krov;
      const st = b.st || {}; c.track = !!st.track; c.bowl = !!st.bowl; c.scen = { blocks: st.blocks || '', river: st.river || '', hill: st.hill || '' };
      c.seat = [c.c1 === '#ffffff' ? c.c2 : c.c1, c.c1 === '#ffffff' ? c.c1 : c.c2]; c.nick = b.nick || ''; c.founded = b.founded || 0; c.a1 = b.a1 || '#ffffff'; c.a2 = b.a2 || c.c1;
    }
    return S;
  }
  const fmtMin = (m, min) => min <= 90 ? min + "'" : min <= 90 + m.add2 ? '90+' + (min - 90) + "'" : (min - m.add2) + "'";
  root.G = { VAR, VGRP, DUTY, PINS, zoneRole, slots: slotsOf, varOf, slotC, piOf, setPi, setPos, resetPos, setForm, SPON, SLOTS, sponBase, sponPerf, genSponsors, signSponsor, dropSponsor, renameSponsor, setRef, fmtMin, WORKS, CORNERS, standWork, buildCorner, ensureSx, roofs, roofCost, roofStand, migrate, setupUser, shiftBudget, inject, dateOf, wagesOf, lw, fitOf, rate, ATTRS, ATTR_NAME, ROLES, FORM, TACT, FAC, STANDS, TRAIN, INTENS, ovr, eff, value, wageDemand, avail, squad, newGame, autoLineup, lineupOk, newMatch, step, doSub, simFull, winner, tableSorted, userFixture, startUserMatch, playWeek, isWindow, isWinter, demand, perFan, sponsorWeek, capOf, upkeep, bid, askFee, askWage, acceptOffer, release, renew, promote, upgrade, expand, standCost, takeClub, importRoster, addPlayer, fmt, league, strength };
})(typeof window !== 'undefined' ? window : globalThis);
