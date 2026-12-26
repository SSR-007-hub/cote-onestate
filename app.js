{
/* ---------- données et règles de prix ---------- */
const R = {singuliere:'Singulière', rare:'Rare', epique:'Épique', legendaire:'Légendaire', secrete:'Secrète'};
// valeur ajoutée par pièce : éco, premium, moto, puis le nom de couleur utilisé dans le chat
const P = {
  secrete:['Secrète',2917774,5452095,7208838,'rouge'], legendaire:['Légendaire',972565,1817365,2402946,'or'],
  epique:['Épique',324162,605788,800982,'violet'], rare:['Rare',54040,201955,266994,'bleu'],
  singuliere:['Singulière',10815,67318,88998,'vert'], ordinaire:['Ordinaire',3815,22465,29666,'gris']};
const T = {1:'Éco', 2:'Premium', 3:'Moto'};
const STATS = {vit:'Vitesse max', pui:'Puissance', acc:'Accélération', man:'Maniabilité', fre:'Freinage'};
const BASE = {c:'Conseillé', x2:'Au x2', min:'Minimum', max:'Maximum'};
const SLOTS = {auto:['Moteur','Freins','Turbo','Turbo','Suspension','Suspension','Boîte','Roues'],
  moto:['Moteur','Transmission','Freins','Turbo','Suspension','Suspension','Boîte','Roues']};
const WAIT = {singuliere:1, rare:2, epique:3, legendaire:5, secrete:7}; // jours avant de pouvoir revendre, après l'achat
const BONUS = 1.2, BONUSP = 1.0103628; // au x2 (événement Liquidation) : véhicule à 120 % du minimum, pièces à 101,04 % de leur valeur ; déduit de deux captures du 24 décembre 2026

const MULT = {singuliere:4, rare:8, epique:10, legendaire:14, secrete:20}; // maximum habituel, en multiple du minimum
const SORTS = {...STATS, note:'Note générale'};
const brand = n => n.startsWith('Astley') ? 'Astley Marcus' : n.split(' ')[0];
const ORIG = VEHICULES.map(([nom,cl,r,rep,niv,c,min,max,vit,pui,acc,man,fre,x={}]) => ({nom,cl,r,rep,niv,c,min,max,vit,pui,acc,man,fre,...x,
  id: nom.toLowerCase().replace(/ /g,'-'), br: brand(nom), t: x.moto ? 3 : cl === 'Eco' ? 1 : 2}));
const ORIGID = Object.fromEntries(ORIG.map(v => [v.id, v]));
const cars = [], byId = {}, bySlug = {}, slug = v => v.id.replace(/\./g,'-');

/* ---------- petits outils ---------- */
const $ = i => document.getElementById(i), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const f = n => Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g,'\u00a0').replace('-','−'), num = s => +String(s ?? '').replace(/\D/g,'') || 0, val = s => num(s) ? f(num(s)) : '';
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const col = k => `--c:var(--${k});--on:${/secrete|epique|rare/.test(k) ? '#fff' : '#000'}`;
const pl = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`;
const short = n => n >= 1e6 ? `${(n/1e6).toLocaleString('fr-FR',{maximumFractionDigits: n >= 1e8 ? 0 : n >= 1e7 ? 1 : 2})}M` : n >= 1e3 ? `${Math.round(n/1e3)}k` : String(n);
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  star: svg('<path d="m12 3.8 2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.7l-5.1 2.8L8 13.8l-4.3-4 5.8-.7z"/>'), clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.4 2"/>'), cmp: svg('<path d="M5 20V9M12 20V4M19 20v-7"/>'), prev: svg('<path d="m15 5-7 7 7 7"/>'), next: svg('<path d="m9 5 7 7-7 7"/>'), x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  Moteur: svg('<path d="M4 5h6v5H4zM14 5h6v5h-6zM7 10v5M17 10v5"/><circle cx="7" cy="17.5" r="2.5"/><circle cx="17" cy="17.5" r="2.5"/>'),
  Freins: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M12 5.8v.1M17.4 9v.1M17.4 15v.1M12 18.2v.1M6.6 15v.1M6.6 9v.1"/>'),
  Turbo: svg('<path d="M20 5h-8.5a7 7 0 1 0 7 7V9H20z"/><circle cx="11.5" cy="12" r="2.4"/>'),
  Suspension: svg('<path d="M12 3v3M8 7h8M8 7l8 3-8 3 8 3-8 2M8 18h8M12 18v3"/>'),
  Boîte: svg('<path d="M6 6v12M12 6v12M18 6v6H6"/><circle cx="6" cy="4.5" r="1.5"/><circle cx="12" cy="4.5" r="1.5"/><circle cx="18" cy="4.5" r="1.5"/><circle cx="6" cy="19.5" r="1.5"/><circle cx="12" cy="19.5" r="1.5"/>'),
  Roues: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M12 10V3.5M13.9 11.4l6.2-2M13.2 13.6l3.8 5.3M10.8 13.6 7 18.9M10.1 11.4l-6.2-2"/>'),
  Transmission: svg('<circle cx="7.5" cy="12" r="4.5"/><circle cx="18" cy="12" r="2.5"/><path d="M7.5 7.5 18 9.5M7.5 16.5 18 14.5"/>')};
const PIX = {}, META = {}; let pix = () => {}; // photos des véhicules ajoutés, et ce qu'on y a rangé : vrai nom, mots de recherche
const stage = (v, lazy = 1) => v.neuf && PIX[v.ph] && !META[v.ph]?.vide ? `<div class="stage" data-r="${v.r}" style="${col(v.r)}"><img src="${PIX[v.ph]}" width="872" height="404" alt=""></div>` : v.neuf ? `<div class="stage nophoto" data-r="${v.r}" style="${col(v.r)}"><span>${v.br}</span></div>` : `<div class="stage" data-r="${v.r}" style="${col(v.r)}"><img src="img/${v.id}.webp" width="872" height="404" alt="" ${lazy ? 'loading="lazy"' : ''}></div>`;

/* ---------- état gardé sur l'appareil ---------- */
const KEY = 'cote-onestate', GKEY = 'cote-onestate-garage';
const D0 = {q:'', rs:[], ts:[], br:'', pmin:'', pmax:'', vit:0, base:'c', sort:'cd', view:'g', pc:'secrete', calc:{}, cmp:null, of:{id:'rucati-chateu', sl:Array(8).fill(''), p:'', t:'10'}, bu:{b:'', k:'3', o:'j', m:'x2', n:true}, bi:'0', fav:false, cp:''};
const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {} } catch { return {} } };
let S = {...D0, ...load(KEY)};
if (S.budget) { S.pmax = S.budget } if (S.r) { S.rs = [S.r] } // réglages de l'ancienne version
delete S.budget; delete S.r; delete S.open;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch {} };
// liste gardée sur l'appareil et, si possible, dans le compte : un document par élément
const mirror = (key, changed) => {
  const M = {items:{}, gone:[], ...load(key)}, q = new Set(), wait = {}; let col = null, seen = false, busy = false, tell = () => {}, write = true;
  const local = () => { try { localStorage.setItem(key, JSON.stringify({items:M.items, gone:M.gone})) } catch {} };
  const flush = async () => {
    if (!col || !seen || busy || !write) return; busy = true;
    while (q.size) { const k = [...q][0]; q.delete(k); const it = M.items[k];
      try { if (it) { const u = it.u, {ok, ...d} = it; await col.doc(k).set(d); if (M.items[k]?.u === u) M.items[k].ok = 1 } else { await col.doc(k).delete(); M.gone = M.gone.filter(x => x !== k) } local() }
      catch { tell(-1); break } }
    busy = false;
  };
  const push = k => { clearTimeout(wait[k]); wait[k] = setTimeout(() => { q.add(k); flush() }, 500) };
  M.touch = k => { M.items[k].u = Date.now(); M.items[k].ok = 0; M.gone = M.gone.filter(x => x !== k); local(); push(k) };
  M.set = (k, d) => { M.items[k] = d; M.touch(k) };
  M.drop = k => { delete M.items[k]; if (!M.gone.includes(k)) M.gone.push(k); local(); push(k) };
  M.attach = (c, w, t = () => {}) => { col = c; write = w; tell = t;
    col.onSnapshot(s => {
      if (s.metadata.fromCache || s.metadata.hasPendingWrites) return;
      const there = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); seen = true;
      if (!write) { M.items = structuredClone(there); M.gone = [] }
      else {
        for (const [k, d] of Object.entries(there)) { const mine = M.items[k]; if (M.gone.includes(k) || (mine && (mine.u || 0) > (d.u || 0))) q.add(k); else M.items[k] = {...structuredClone(d), ok:1} }
        for (const [k, it] of Object.entries(M.items)) if (!there[k]) { if (it.ok) delete M.items[k]; else q.add(k) }
        M.gone = M.gone.filter(k => there[k]);
      }
      local(); tell(1); changed(); flush();
    }, () => tell(0)) };
  return M;
};
const G = mirror(GKEY, () => { badges(); if (!$('gar').contains(document.activeElement) && !cur?.g) garage() });
const H = mirror('cote-onestate-favoris', () => { filters(); list() });
const TEAM = window.EQUIPE, L0 = mirror('cote-onestate-fiches', () => TEAM || refresh()); // corrections faites sur cet appareil
const E = TEAM ? {items:{}, all:{}, ...load('cote-onestate-commun')} : L0; // corrections communes, si le site a une base

let share, join, panel; // partie commune, définie plus bas

/* ---------- véhicules : relevés du site, corrigés ou complétés à la main ---------- */
// vrai modèle, tel qu'on l'affiche
const VRAIE = {'aston martin':1, 'rolls royce':1}, SEULE = /^(alfa|abarth|jaguar|peugeot|renault|citroen|jeep|hummer|bentley|morgan|tvr|lotus|suzuki|harley|triumph|yamaha|kawasaki|honda|lancia|amc|saturn|zenos|6x6)\b/;
const reel = v => { const m = META[v.ph]; if (m?.n) return clean(m.n).slice(0, 40); let t = MODELES[v.id]; if (!t) return ''; t = t.replace(/^moto /, '').replace(/ culinan$/, ''); const b = MARQUES[v.br] || '', q = SEULE.test(t) ? '' : VRAIE[b] ? b : b.split(' ')[0];
  return `${q} ${t}`.trim().split(' ').map(w => /\d/.test(w) || /^(bmw|tvr|amg|gt|sls|gle|cts|tt|gto|trx|db9|ccx|vw|ux|rc|ix|qv|wrx|xf|noel|ss|ssr|amc|drz)$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)).join(' ').replace('NOEL', 'Noël').replace('Mclaren', 'McLaren').replace('6X6 Blinde', 'Blindé 6x6').replace(/ Mazda\d$/i, '').replace('Rolls Royce', 'Rolls-Royce') };
const clean = s => String(s ?? '').replace(/[^\p{L}\p{N} .\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
const compose = () => {
  cars.length = 0; for (const o of [byId, bySlug]) for (const k in o) delete o[k];
  const stats = (e, o) => Object.fromEntries(Object.keys(STATS).map(k => [k, num(e[k]) || o[k] || 0]));
  for (const o of ORIG) { const e = E.items[o.id], c = num(e?.c) || o.c, min = c === o.c ? o.min : Math.round(c / 3); cars.push(e ? {...o, ...stats(e, o), c, min, max:num(e.mx) || Math.round(min * o.max / o.min), vieux:0, maj:e.u, par:clean(e.par)} : o) }
  for (const [id, e] of Object.entries(E.items)) { const nom = clean(e.nom), min = Math.round(num(e.c) / 3); if (ORIGID[id] || !e.neuf || !nom || !min || !R[e.r]) continue;
    const t = [1,2,3].includes(+e.t) ? +e.t : 2; cars.push({id, nom, r:e.r, t, cl:t === 1 ? 'Eco' : 'Top', rep:0, niv:0, c:num(e.c), min, max:num(e.mx) || min * MULT[e.r], ...stats(e, {}), br:brand(nom), neuf:1, maj:e.u, par:clean(e.par), ph:/^[\w-]{1,30}$/.test(e.ph) ? e.ph : ''}) }
  const top = Object.fromEntries(Object.keys(STATS).map(k => [k, Math.max(...cars.map(v => v[k]))]));
  for (const v of cars) { byId[v.id] = v; bySlug[slug(v)] = v; v.note = Math.round(Object.keys(STATS).reduce((t, k) => t + v[k] / top[k], 0) / 5 * 100);
    v.w = plain(v.nom).split(' '); v.al = plain(`${MARQUES[v.br] || ''} ${MODELES[v.id] || ''} ${clean(META[v.ph]?.n)} ${(META[v.ph]?.w || '').slice(0, 300)}`).split(' ').filter(w => w && w !== '-'); v.vrai = reel(v) }
};
compose();

/* ---------- calculs ---------- */
// remet une configuration au format courant (l'ancienne version comptait les pièces par couleur)
const norm = c => {
  if (!Array.isArray(c.sl) || c.sl.length !== 8) {
    c.sl = Array(8).fill('');
    const all = Object.keys(P).flatMap(k => Array(Math.min(8, c.pc?.[k] || 0)).fill(k));
    [0,1,2,3,6,7,4,5].forEach((s, i) => { c.sl[s] = all[i] || '' });
  }
  c.sl = c.sl.map(k => P[k] ? k : '');
  c.mode ??= num(c.s) ? 'moi' : c.x2 ? 'x2' : 'c';
  delete c.pc; delete c.ns; delete c.x2; return c;
};
const add = (v, c) => c.sl.reduce((a, k) => a + (k ? P[k][v.t] : 0), 0);
const x2 = (v, a = 0) => Math.round(v.min * BONUS + a * BONUSP);
const state = (v, a = 0) => Math.round(v.min * .5 + a * .3238342); // prix de l'État, déduit des mêmes captures que le x2
const price = (v, k, a = 0) => k === 'x2' ? x2(v, a) : k === 'etat' ? state(v, a) : v[k] + a;
const FRAIS = .05; // frais de vente du marché automobile, sur le prix affiché ; rien n'est affiché pour la vente au x2
const direct = m => m === 'x2' || m === 'etat'; // vendu au jeu : aucun frais affiché
const fee = (s, m) => direct(m) ? 0 : Math.round(s * FRAIS);
const sale = (v, c) => c.mode === 'moi' ? num(c.s) : price(v, c.mode, add(v, c));
const count = c => c.sl.reduce((o, k) => (k && (o[k] = (o[k] || 0) + 1), o), {});
const partsTxt = c => {
  const o = count(c), e = Object.entries(o).sort((a, b) => Object.keys(P).indexOf(a[0]) - Object.keys(P).indexOf(b[0])), ss = !c.sl[4] && !c.sl[5], n = e.reduce((a, [, x]) => a + x, 0);
  if (!n) return 'stock';
  return (e.length === 1 && (n === 8 || (n === 6 && ss)) ? `full ${P[e[0][0]][4]}` : e.map(([k, x]) => `${x} ${P[k][4]}`).join(', ')) + (ss ? ' sans susp' : '');
};
// délai de revente : date de fin et temps restant d'un véhicule du garage
const freeAt = g => (g.b || g.t) + WAIT[byId[g.id].r] * 864e5;
const left = ms => { const m = Math.ceil(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d} j${h ? ` ${h} h` : ''}` : h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min` };
const when = t => new Date(t).toLocaleString('fr-FR', {weekday:'long', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'}).replace(/,? (\d\d:\d\d)$/, ' à $1').replace(' à à ', ' à ');
const waitTxt = g => { const r = freeAt(g) - Date.now(); return r > 0 ? `Revendable dans <b>${left(r)}</b><br>${when(freeAt(g))}` : '<b class="good">Revendable maintenant</b>' };
const rank = (v, k) => { const n = 1 + cars.filter(x => x[k] > v[k]).length; return `${n}${n === 1 ? 'er' : 'e'} sur ${cars.length}` };

/* ---------- message bref ---------- */
const TO = $('toast'); let tt; const toast = (msg, act, fn) => {
  const t = TO; t.innerHTML = `<span></span>${act ? '<button></button>' : ''}`; t.firstChild.textContent = msg;
  if (act) { t.lastChild.textContent = act; t.lastChild.onclick = () => { t.className = ''; fn() } }
  (F.open ? F : document.body).append(t); t.className = 'on'; clearTimeout(tt); tt = setTimeout(() => t.className = '', act ? 7000 : 3000);
};

/* ---------- catalogue ---------- */
let shown = [];
const cmpBtn = v => `<button class="cb" data-cmp="${v.id}" aria-pressed="${S.cmp.includes(v.id)}" aria-label="Comparer ${v.nom}">${I.cmp}</button>`;
const isFav = v => !!H.items[v.id];
const nFilt = () => !!S.fav + S.rs.length + S.ts.length + !!S.br + !!(num(S.pmin) || num(S.pmax)) + !!S.vit;
// force d'un mot face aux mots d'un véhicule : exact, début, morceau, puis faute de frappe
const lev = (a, b) => { let p = Array.from({length:b.length + 1}, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j-1] + 1, p[j-1] + (a[i-1] !== b[j-1])); p = q } return p[b.length] };
const near = (w, T) => { const n = w.length; return T.includes(w) ? 4 + n : n > 1 && T.some(x => x.startsWith(w)) ? n : n > 2 && T.some(x => x.includes(w)) ? n / 2 : n > 3 && T.some(x => x.length > 3 && lev(w, x) <= (n > 6 ? 2 : 1)) ? n * .4 : 0 };
let ask = {words:[], sl:null, p:0}; // ce que la recherche a compris : nom, pièces, prix
const plus = v => ask.sl ? add(v, ask) : 0;
const parse = () => { if (!S.q.trim()) { ask = {words:[], sl:null, p:0}; return } const r = read(S.q), w = [...r.words]; if (w.length > 1 && [...Object.keys(COLOR), 'full', 'sans', 'stock', 'suspension'].some(x => x.startsWith(w.at(-1)))) w.pop(); ask = {words:w, sl:r.sl, p:r.p} };
const filtered = () => {
  parse(); const lo = num(S.pmin), hi = num(S.pmax) || Infinity, words = ask.words, k = S.sort;
  const ok = h => cars.filter(v => { const p = price(v, S.base, plus(v));
    return (!S.fav || isFav(v)) && (!S.rs.length || S.rs.includes(v.r)) && (!S.ts.length || S.ts.includes(v.t)) && (!S.br || v.br === S.br) && p >= lo && p <= hi && v.vit >= S.vit && words.every(w => h(v, w)) });
  let L = ok((v, w) => v.w.some(x => x.includes(w)) || v.al.some(x => x.startsWith(w))); if (!L.length && words.length) L = ok((v, w) => near(w, [...v.w, ...v.al]) > 0); // sinon, on accepte une faute de frappe
  return L.sort((a, b) => k === 'nom' ? a.nom.localeCompare(b.nom) : k === 'ca' ? price(a, S.base, plus(a)) - price(b, S.base, plus(b)) : k === 'cd' ? price(b, S.base, plus(b)) - price(a, S.base, plus(a)) : b[k] - a[k] || b.c - a.c);
};
const more1 = '<div class="miss ed"><p>Il manque un véhicule du jeu ?</p><button class="ghost" data-new>Ajouter un véhicule</button></div>';
const list = () => {
  shown = filtered(); const n = nFilt(), b = S.base, o = b === 'c' ? 'x2' : 'c', st = SORTS[S.sort];
  $('count').textContent = shown.length === cars.length ? `${cars.length} véhicules` : `${shown.length} sur ${cars.length}`;
  $('f-n').textContent = n || ''; $('f-ok').textContent = shown.length ? `Voir ${pl(shown.length, 'véhicule')}` : 'Aucun résultat'; $('f-reset').disabled = !n && !S.q;
  const n1 = ask.sl?.some(Boolean), one = shown.length === 1 || (shown.length && ask.words.length) ? shown[0] : null;
  $('hint').hidden = !(n1 || ask.p); $('hint').innerHTML = `${n1 ? `<span>Prix avec <b>${partsTxt(ask)}</b></span>` : ''}${ask.p && one ? `<button class="ghost" data-off="${one.id}">Vérifier ${one.nom} à ${short(ask.p)}</button>` : ''}`;
  const g = $('grid'); g.className = shown.length ? S.view : '';
  g.innerHTML = !shown.length ? `<div class="empty"><h2>Aucun véhicule ne correspond</h2><p>${S.fav && !Object.keys(H.items).length ? 'Tu n’as pas encore de favori. Touche l’étoile dans une fiche pour en ajouter un.' : 'Élargis la fourchette de prix ou retire un filtre.'}</p><div class="acts"><button class="pri" data-reset>Tout effacer</button><button class="ghost ed" data-new>Ajouter un véhicule absent</button></div></div>`
  : S.view === 'g' ? shown.map((v, i) => `<article class="car">${stage(v, i > 7)}<h3><a href="#${slug(v)}">${v.nom}</a>${isFav(v) ? `<span class="fv" title="Favori">${I.star}</span>` : ''}</h3><b class="p">${f(price(v, b, plus(v)))}</b><small>${BASE[o]} : ${f(price(v, o, plus(v)))}</small><small>${R[v.r]}, ${T[v.t].toLowerCase()}${st ? `, <b>${st.toLowerCase()} ${v[S.sort]}</b>` : ''}</small>${cmpBtn(v)}</article>`).join('') + more1
  : `<div class="row hd"><span></span><button data-h="nom" class="${S.sort === 'nom' ? 'up' : ''}">Véhicule</button>${Object.entries(BASE).map(([k, t]) => `<button data-h="${k}" class="${k === b || k === o ? '' : 'o'} ${k === b && S.sort === 'cd' ? 'dn' : k === b && S.sort === 'ca' ? 'up' : ''}">${t}</button>`).join('')}<button data-h="${st ? S.sort : 'vit'}" class="o ${st ? 'dn' : ''}">${{vit:'Vitesse', pui:'Puiss.', acc:'Accél.', man:'Maniab.', fre:'Frein.', note:'Note'}[st ? S.sort : 'vit']}</button><span></span></div>` +
    shown.map((v, i) => `<article class="row">${stage(v, i > 9)}<div><h3><a href="#${slug(v)}">${v.nom}</a>${isFav(v) ? `<span class="fv" title="Favori">${I.star}</span>` : ''}</h3><small>${st ? `${st} : <b>${v[S.sort]}</b>` : `${R[v.r]}, ${T[v.t].toLowerCase()}`}</small></div>${Object.keys(BASE).map(k => `<b class="${k === b ? 'on' : k === o ? '' : 'o'}">${f(price(v, k, plus(v)))}${k === b ? `<small>${BASE[o]} : ${f(price(v, o, plus(v)))}</small>` : ''}</b>`).join('')}<b class="o">${v[st ? S.sort : 'vit']}</b>${cmpBtn(v)}</article>`).join('') + more1;
};
const opt = (k, t, n, on, c) => `<button type="button" data-k="${k}" aria-pressed="${on}" ${c ? `style="${col(c)}"` : ''}>${t}<span>${n}</span></button>`;
const filters = () => {
  $('f-r').className = 'opts col';
  $('f-r').innerHTML = Object.keys(R).reverse().map(k => opt(k, R[k], cars.filter(v => v.r === k).length, S.rs.includes(k), k)).join('');
  $('f-f').innerHTML = opt('fav', 'Mes favoris', Object.keys(H.items).filter(k => byId[k]).length, S.fav);
  $('qr').innerHTML = `<button data-k="fav" aria-pressed="${!!S.fav}">${I.star}Favoris</button>` + Object.keys(R).reverse().map(k => `<button data-k="${k}" aria-pressed="${S.rs.includes(k)}" style="${col(k)}">${R[k]}</button>`).join('');
  $('f-t').innerHTML = [1,2,3].map(k => opt(k, T[k], cars.filter(v => v.t === k).length, S.ts.includes(k))).join('');
  $('f-br').value = S.br; $('f-min').value = S.pmin; $('f-max').value = S.pmax; $('f-vit').value = S.vit; $('f-vo').textContent = S.vit || ''; $('q').value = S.q;
  $('f-pl').textContent = `Prix ${{c:'conseillé', x2:'au x2', min:'minimum', max:'maximum'}[S.base]}`;
  $('base').value = S.base; $('sort').value = S.sort; $$('#view button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.view));
};
const reset = () => { Object.assign(S, {q:'', fav:false, rs:[], ts:[], br:'', pmin:'', pmax:'', vit:0}); save(); filters(); list() };
const brands = () => $('f-br').innerHTML = '<option value="">Toutes les marques</option>' + [...new Set(cars.map(v => v.br))].sort((a, b) => a.localeCompare(b)).map(b => `<option value="${b}">${b} (${cars.filter(v => v.br === b).length})</option>`).join('');
const flip = (a, x) => a.includes(x) ? a.filter(y => y !== x) : [...a, x];
$('f-r').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.rs = flip(S.rs, b.dataset.k); save(); filters(); list(); $$(`#f-r [data-k="${b.dataset.k}"]`)[0].focus() } });
const quick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k; if (k === 'fav') S.fav = !S.fav; else S.rs = flip(S.rs, k); save(); const x = $('qr').scrollLeft; filters(); $('qr').scrollLeft = x; list() };
$('qr').addEventListener('click', quick); $('f-f').addEventListener('click', quick);
$('f-t').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.ts = flip(S.ts, +b.dataset.k); b.setAttribute('aria-pressed', S.ts.includes(+b.dataset.k)); save(); list() } });
for (const [i, k] of [['q','q'], ['f-br','br'], ['f-min','pmin'], ['f-max','pmax'], ['f-vit','vit'], ['base','base'], ['sort','sort']])
  $(i).addEventListener('input', e => { S[k] = k === 'vit' ? +e.target.value : e.target.value; if (k === 'vit') $('f-vo').textContent = S.vit || ''; if (k === 'base') filters(); save(); list() });
for (const i of ['f-min','f-max']) $(i).addEventListener('blur', e => { e.target.value = S[i === 'f-min' ? 'pmin' : 'pmax'] = val(e.target.value); save() });
$('view').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.view = b.dataset.v; save(); filters(); list() } });
$('f-reset').addEventListener('click', reset);
const sheet = on => { $('filt').classList.toggle('on', on); document.body.style.overflow = on ? 'hidden' : ''; $(on ? 'f-close' : 'f-open').focus() };
$('f-open').addEventListener('click', () => sheet(true)); for (const i of ['f-close','f-ok']) $(i).addEventListener('click', () => sheet(false));
$('hint').addEventListener('click', e => { const b = e.target.closest('[data-off]'); if (!b) return; Object.assign(S.of, {id:b.dataset.off, sl:ask.sl ? [...ask.sl] : Array(8).fill(''), p:String(ask.p)}); save(); $('of-q').value = ''; go('offre') });
$('grid').addEventListener('click', e => { if (e.target.closest('[data-reset]')) return reset();
  const link = e.target.closest('a[href]'); if (link && ask.sl) { const v = bySlug[link.hash.slice(1)]; if (v) { norm(S.calc[v.id] ??= {}).sl = [...ask.sl]; save() } } const h = e.target.closest('[data-h]')?.dataset.h; if (!h) return;
  if (BASE[h]) { S.sort = S.base === h && S.sort === 'cd' ? 'ca' : 'cd'; S.base = h } else S.sort = S.sort === h ? 'cd' : h; save(); filters(); list(); $$(`#grid [data-h="${h}"]`)[0]?.focus() });

/* ---------- records, en tête du catalogue ---------- */
let recs = {}; const records = () => { recs = Object.entries({c:'la plus chère', vit:'la plus rapide', pui:'la plus puissante', acc:'la meilleure accélération', man:'la plus maniable'}).reduce((o, [k, t]) => {
  const m = Math.max(...cars.map(v => v[k])), w = cars.filter(v => v[k] === m); if (w.length === 1) (o[w[0].id] ??= []).push(t); return o }, {});
  if (!Array.isArray(S.cmp)) S.cmp = []; S.cmp = S.cmp.filter(i => byId[i]);
};
/* ---------- comparateur ---------- */
const badges = () => { $('n-cmp').textContent = S.cmp.length || ''; $('n-gar').textContent = Object.values(G.items).filter(g => g.st !== 'vendu' && byId[g.id]).length || ''; strip() };
const toggleCmp = id => {
  if (!S.cmp.includes(id) && S.cmp.length > 3) return toast('Quatre véhicules au maximum.', 'Vider', () => { S.cmp = [id]; doneCmp() });
  S.cmp = flip(S.cmp, id); doneCmp(); if (S.cmp.includes(id)) toast(`${byId[id].nom} ajouté au comparateur`, 'Comparer', () => go('comparer'));
};
const doneCmp = () => { save(); badges(); $$('[data-cmp]').forEach(b => b.setAttribute('aria-pressed', S.cmp.includes(b.dataset.cmp))); cmp() };
const cmp = () => {
  const L = S.cmp.map(i => byId[i]); $('c-clear').hidden = !L.length;
  if (!L.length) { $('cmp').innerHTML = '<div class="empty"><h2>Rien à comparer pour l’instant</h2><p>Cherche un véhicule ci-dessus, ou ouvre une fiche et touche l’icône à barres en bas.</p><button class="pri" data-go="catalogue">Ouvrir le catalogue</button></div>'; return }
  const kp = S.cp.split(':'), aa = v => S.cp ? P[kp[0]][v.t] * kp[1] : 0; $('c-p').value = S.cp;
  const line = (t, g, best, bar) => { const x = L.map(g), m = best > 0 ? Math.max(...x) : Math.min(...x), top = bar ? Math.max(...cars.map(g)) : 0;
    return `<tr><th scope="row">${t}</th>${L.map((v, i) => `<td class="${best && L.length > 1 && x[i] === m ? 'best' : ''}" style="${col(v.r)}">${typeof x[i] === 'number' ? f(x[i]) : x[i]}${bar ? `<i style="--w:${x[i] / top * 100}%"></i>` : ''}</td>`).join('')}</tr>` };
  $('cmp').innerHTML = `<table class="ct" style="--n:${L.length}"><thead><tr><th><span class="vh">Critère</span></th>${L.map(v => `<th scope="col">${stage(v, 0)}<h3><button data-open="${v.id}">${v.nom}</button></h3><button class="rm" data-cmp="${v.id}" aria-label="Retirer ${v.nom}">Retirer</button></th>`).join('')}</tr></thead><tbody>
${line('Rareté', v => R[v.r], 0)}${line('Catégorie', v => T[v.t], 0)}${line('Délai de revente', v => pl(WAIT[v.r], 'jour'), 0)}${line('Conseillé', v => v.c + aa(v), -1)}${line('Au x2', v => x2(v, aa(v)), -1)}${line('Minimum', v => v.min + aa(v), -1)}${line('Maximum', v => v.max + aa(v), 0)}${line('Note générale', v => v.note, 1, 1)}${Object.entries(STATS).map(([k, t]) => line(t, v => v[k], 1, 1)).join('')}</tbody></table>`;
};
$('c-p').innerHTML = '<option value="">Sans pièces</option>' + ['secrete','legendaire','epique'].flatMap(k => [8, 6].map(n => `<option value="${k}:${n}">Full ${P[k][4]}${n === 6 ? ' sans susp' : ''}</option>`)).join('');
$('c-p').addEventListener('input', e => { S.cp = e.target.value; save(); cmp() });
const names = () => $('noms').innerHTML = cars.map(v => v.nom).sort().map(n => `<option value="${n}">`).join('');
$('c-add').addEventListener('input', e => { const v = cars.find(v => plain(v.nom) === plain(e.target.value.trim())); if (v) { e.target.value = ''; if (!S.cmp.includes(v.id)) toggleCmp(v.id) } });
$('c-add').addEventListener('keydown', e => { if (e.key !== 'Enter') return; const w = plain(e.target.value.trim()), v = w && cars.find(v => plain(v.nom).includes(w) && !S.cmp.includes(v.id)); if (v) { e.target.value = ''; toggleCmp(v.id) } });
$('c-clear').addEventListener('click', () => { const old = S.cmp; S.cmp = []; doneCmp(); toast('Comparateur vidé', 'Annuler', () => { S.cmp = old; doneCmp() }) });

/* ---------- choix des pièces (fiche et offre) ---------- */
const picker = v => `<div class="pal" role="radiogroup" aria-label="Couleur de pièce">${Object.entries(P).map(([k, a]) => `<button role="radio" data-p="${k}" style="${col(k)}" aria-label="${a[0]}, plus ${f(a[v.t])}">${a[4][0].toUpperCase() + a[4].slice(1)}<small>+${short(a[v.t])}</small></button>`).join('')}</div>
<div class="sls">${SLOTS[v.t === 3 ? 'moto' : 'auto'].map((n, i) => `<button data-s="${i}">${I[n]}<span>${n}</span></button>`).join('')}</div>
<div class="acts"><button class="ghost" data-fill="8"></button><button class="ghost" data-fill="6"></button><button class="ghost" data-fill="0">Vider</button></div><p class="sum"></p>`;
const paint = (root, v, c) => {
  const n = c.sl.filter(Boolean).length;
  $$('.pal button', root).forEach(b => b.setAttribute('aria-checked', b.dataset.p === S.pc));
  $$('.sls button', root).forEach((b, i) => { const k = c.sl[i]; b.style = k ? col(k) : ''; b.setAttribute('aria-pressed', !!k); b.setAttribute('aria-label', `${$$('span', b)[0].textContent}${[3,5].includes(i) ? ' 2' : ''} : ${k ? P[k][0] : 'vide'}`) });
  $$('[data-fill]', root).forEach(b => { if (b.dataset.fill !== '0') b.textContent = b.dataset.fill === '8' ? `Full ${P[S.pc][4]}` : `Full ${P[S.pc][4]} sans susp` });
  $$('.sum', root)[0].innerHTML = n ? `${pl(n, 'pièce')} sur 8 : <b>+${f(add(v, c))}</b> sur chaque prix.` : 'Aucune pièce : prix du véhicule seul.';
};
const pick = (d, c) => {
  if (d.p) S.pc = d.p;
  else if (d.s) c.sl[d.s] = c.sl[d.s] === S.pc ? '' : S.pc;
  else if (d.fill) c.sl = c.sl.map((_, i) => d.fill === '0' || (d.fill === '6' && (i === 4 || i === 5)) ? '' : S.pc);
  else return false;
  return true;
};

/* ---------- fiche ---------- */
const F = $('fiche'); let cur = null;
const local = t => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const C = () => cur.g ? G.items[cur.g] : (S.calc[cur.v.id] ??= {});
const keep = () => { if (cur.g) touch(cur.g); else save() };
const TABS = ['Pièces','Vendre','Annonce','Infos'];
const tab = i => { cur.tab = +i; $$('.jump button', F).forEach((b, j) => b.setAttribute('aria-selected', j === cur.tab)); $$('[data-tab]', F).forEach(x => { x.hidden = +x.dataset.tab !== cur.tab }) };
const open = (v, g, t) => {
  cur = {v, g, tab:t ?? (cur && !cur.g === !g ? cur.tab : g ? 1 : 0)}; const c = norm(C()), i = shown.indexOf(v), nav = !g && i >= 0 && shown.length > 1, empty = !v.vit && !v.pui;
  const near = cars.filter(x => x !== v).sort((a, b) => Math.abs(Math.log(a.c / v.c)) - Math.abs(Math.log(b.c / v.c))).slice(0, 4);
  F.style = col(v.r);
  F.innerHTML = `<div class="dh"><h2 id="fn" tabindex="-1">${v.nom}</h2><button class="ib st0" id="d-fav" aria-pressed="${isFav(v)}" aria-label="Favori">${I.star}</button>${nav ? `<button class="ib" id="d-prev" aria-label="Véhicule précédent">${I.prev}</button><button class="ib" id="d-next" aria-label="Véhicule suivant">${I.next}</button>` : ''}<button class="ib" id="d-x" aria-label="Fermer la fiche">${I.x}</button></div>
<div class="db"><div class="dl">${stage(v, 0)}
<div class="id"><b class="chip">${R[v.r]}${v.nom === 'Mathilde SR600' ? ' / Mystère' : ''}</b><span>${T[v.t]}</span><span class="wait" id="d-wait"></span></div>
<div class="pp" id="d-pp" aria-live="polite"></div></div>
<div class="dr">
<div class="jump" role="tablist">${TABS.map((t, i) => `<button role="tab" data-j="${i}">${t}</button>`).join('')}</div>
<section data-tab="0"><p>Choisis une couleur, puis touche les emplacements.</p>
<div id="d-parts">${picker(v)}</div></section>
<section data-tab="1"><div class="f3"><label for="d-a">Prix d’achat<input id="d-a" inputmode="numeric" autocomplete="off" value="${val(c.a)}" placeholder="0"></label><label for="d-p">Coût des pièces<input id="d-p" inputmode="numeric" autocomplete="off" value="${val(c.p)}" placeholder="0"></label>${g ? `<label for="d-b">Acheté le<input id="d-b" type="datetime-local" value="${local(c.b || c.t)}"></label>` : ''}</div>
<div class="ways" id="d-mode" role="radiogroup" aria-label="Où vendre">${[['c','Marché, prix conseillé','Il faut trouver l’acheteur'],['x2','Au x2','Pendant la Liquidation'],['etat','À l’État','Tout de suite, sans acheteur'],['moi','Marché, à mon prix','']].map(([m, t, n]) => `<button role="radio" data-m="${m}"><span><b>${t}</b><small>${n}</small></span><span class="bg"></span></button>`).join('')}</div>
<label for="d-s" id="d-sw">Mon prix de vente<input id="d-s" inputmode="numeric" autocomplete="off" value="${val(c.s)}" placeholder="0"></label>
<div class="gain" id="d-gain" aria-live="polite"></div>${g ? '' : '<button class="ghost" id="d-of" style="margin-top:14px">Vérifier une offre reçue</button>'}</section>
<section data-tab="2"><div class="ann"><label for="d-km">Kilométrage<input id="d-km" inputmode="numeric" autocomplete="off" value="${val(c.km)}" placeholder="0"></label><label for="d-ad">Texte<textarea id="d-ad" readonly></textarea></label></div><button class="pri" id="d-copy">Copier l’annonce</button></section>
<section data-tab="3">${empty ? '<p>Pas encore relevées.</p>' : `<div class="ng"><b>${v.note}</b><span>Note générale sur 100, ${rank(v, 'note')}<small>Moyenne des cinq statistiques, comparées au meilleur véhicule.</small></span></div>`}${empty ? '' : Object.entries(STATS).map(([k, t]) => `<div class="st"><span>${t}</span><i style="--w:${v[k] / Math.max(...cars.map(x => x[k])) * 100}%"></i><b>${v[k]}</b><small>${rank(v, k)}</small></div>`).join('')}
<dl style="margin-top:14px">${[...(v.moto ? [['Suspension avant', v.moto[0]], ['Suspension arrière', v.moto[1]]] : []), ...(v.vrai ? [['Vrai modèle', v.vrai]] : []), ...(v.niv ? [['Notoriété pour l’acheter', v.niv], ['Réputation', f(v.rep)]] : []), ['Consommation', 10]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
${g ? '' : `<section data-tab="3"><h3>Au même niveau de prix</h3><div class="near">${near.map(x => `<button data-near="${x.id}">${stage(x)}${x.nom}<small>${f(x.c)}</small></button>`).join('')}</div></section>`}
<section data-tab="3" class="src">${v.vieux ? '<p class="note">Relevé entre décembre 2025 et février 2026 : prix et statistiques à revérifier en jeu.</p>' : v.maj ? `<p class="note">${v.neuf ? 'Ajouté' : 'Corrigé'} le ${new Date(v.maj).toLocaleDateString('fr-FR', {day:'numeric', month:'long', year:'numeric'})}${v.par ? ` par ${v.par}` : ''}.</p>` : ''}${g ? '' : `<div class="ed acts"><button class="ghost" id="d-ed">Corriger cette fiche</button>${TEAM && E.all[v.id] ? `<button class="ghost" data-hist="${v.id}">Historique</button>` : ''}</div>`}</section>
</div></div>
<div class="df"><p id="d-foot"></p>${g ? '<button class="ghost" id="d-del">Supprimer</button><button class="pri" id="d-done">Terminé</button>' : `<button class="ib" data-cmp="${v.id}" aria-pressed="${S.cmp.includes(v.id)}" aria-label="Comparer ${v.nom}">${I.cmp}</button><button class="pri" id="d-add">Ajouter au garage</button>`}</div>`;
  const db = $$('.db', F)[0]; db.onscroll = () => F.classList.toggle('sc', db.scrollTop > 60); F.classList.remove('sc');
  tab(cur.tab); upd(); if (!F.open) F.showModal(); $('fn').focus({preventScroll:true}); $$('.db', F)[0].scrollTop = 0;
};
let lastP = null; // le prix défile de l'ancienne à la nouvelle valeur quand on change les pièces
const roll = (id, to) => { const el = $$('.k b', $('d-pp'))[0], from = lastP?.id === id ? lastP.n : to; lastP = {id, n:to}; if (from === to || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const t0 = performance.now(), go = t => { if (!el.isConnected) return; const k = Math.min(1, (t - t0) / 380), e = 1 - (1 - k) ** 3; el.textContent = f(from + (to - from) * e); if (k < 1) requestAnimationFrame(go) }; el.textContent = f(from); requestAnimationFrame(go) };
const upd = () => {
  const {v} = cur, c = C(), a = add(v, c), n = c.sl.filter(Boolean).length, s = sale(v, c), fr = fee(s, c.mode);
  $('d-pp').innerHTML = `<div class="k">Prix conseillé${n ? ` avec ${pl(n, 'pièce')}` : ''}<b>${f(v.c + a)}</b></div><div>Minimum<b>${f(v.min + a)}</b></div><div>Au x2<b>${f(x2(v, a))}</b></div><div>Maximum<b>${f(v.max + a)}</b></div>`;
  roll(v.id, v.c + a); paint($('d-parts'), v, c);
  const mise = num(c.a) + num(c.p);
  $$('#d-mode button').forEach(b => { const m = b.dataset.m, p = m === 'moi' ? num(c.s) : price(v, m, a), net = p - fee(p, m); b.setAttribute('aria-checked', m === c.mode); if (m === 'moi') $$('small', b)[0].textContent = p ? `Affiché ${f(p)}` : 'Tu choisis le montant';
    b.lastChild.innerHTML = p ? `<b>${f(net)}</b>${num(c.a) ? `<small class="${net < mise ? 'bad' : 'good'}">${net < mise ? '−' : '+'}${f(Math.abs(net - mise))}</small>` : '<small>reçu</small>'}` : '' }); $('d-sw').hidden = c.mode !== 'moi';
  const cost = num(c.a) + num(c.p), m = s - fr - cost, lo = v.min + a, hi = v.max + a;
  $('d-gain').innerHTML = !num(c.a) ? 'Entre ton prix d’achat pour voir ton bénéfice.' : !s ? 'Entre ton prix de vente.' :
    `<b class="${m < 0 ? 'bad' : 'good'}">${m < 0 ? 'Perte' : 'Bénéfice'} : ${f(Math.abs(m))}</b>${f(Math.abs(m) / cost * 100)} % de ta mise de ${f(cost)}, en vendant ${f(s)}${fr ? `, moins ${f(fr)} de frais (5 %)` : ''}.${fr ? ` Au marché, tu ne perds rien à partir de <strong>${f(Math.ceil(cost / (1 - FRAIS)))}</strong>.` : ''}`;
  if (s && !direct(c.mode) && (s < lo || s > hi)) $('d-gain').innerHTML += `<br>Le jeu n’accepte qu’un prix entre ${f(lo)} et ${f(hi)}.`;
  const r = cur.g ? freeAt(c) - Date.now() : 0;
  $('d-wait').innerHTML = I.clock + `<span>${cur.g ? waitTxt(c).replace('<br>', ', ') : `Délai de revente : <b>${pl(WAIT[v.r], 'jour')}</b>`}</span>`;
  $('d-ad').value = `Vends ${v.nom}, ${partsTxt(c)}, ${num(c.km)} km${s ? `, ${short(s)}` : ''}${r > 0 ? `, cooldown ${r > 864e5 ? `${Math.ceil(r / 864e5)}j` : `${Math.ceil(r / 36e5)}h`}` : ''}`;
  $('d-foot').innerHTML = `${n ? `Conseillé, ${partsTxt(c)}` : 'Conseillé, sans pièces'}<b>${f(v.c + a)}</b>`;
};
const step = d => { const i = shown.indexOf(cur.v); if (i >= 0) go(slug(shown[(i + d + shown.length) % shown.length]), true) };
F.addEventListener('click', e => {
  if (e.target === F) return F.close();
  const b = e.target.closest('button'); if (!b) return; const c = C(), d = b.dataset;
  if (b.id === 'd-x' || b.id === 'd-done') return F.close();
  if (b.id === 'd-fav') { const k = cur.v.id; isFav(cur.v) ? H.drop(k) : H.set(k, {t:Date.now()}); b.setAttribute('aria-pressed', isFav(cur.v)); filters(); list(); return toast(isFav(cur.v) ? 'Ajouté à tes favoris' : 'Retiré de tes favoris') }
  if (d.j) { tab(d.j); const j = $$('.jump', F)[0], x = $$('.db', F)[0]; if (j.getBoundingClientRect().top <= x.getBoundingClientRect().top + 1) x.scrollTop = $$('.dr', F)[0].offsetTop - x.offsetTop; return }
  if (b.id === 'd-del') { const k = cur.g; F.close(); return drop(k) }
  if (b.id === 'd-ed') return editor(cur.v);
  if (b.id === 'd-prev') return step(-1); if (b.id === 'd-next') return step(1);
  if (d.near) return go(slug(byId[d.near]), true);
  if (b.id === 'd-copy') return copy($('d-ad'));
  if (b.id === 'd-add') { const v = cur.v, k = addCar(v, c, true); F.addEventListener('close', () => { go('garage'); setTimeout(() => { open(v, k, 1); if (!num(c.a)) $('d-a').focus({preventScroll:true}) }, 30) }, {once:true}); return F.close() }
  if (b.id === 'd-of') { Object.assign(S.of, {id:cur.v.id, sl:[...c.sl], p:''}); $('of-q').value = ''; $('of-sug').innerHTML = ''; save(); offer(); F.close(); return go('offre') }
  if (pick(d, c)) { save(); if (d.p) return upd() }
  else if (d.m) { c.mode = d.m; keep(); upd(); if (d.m === 'moi') $('d-s').focus(); return }
  else return;
  keep(); upd();
});
F.addEventListener('input', e => { if (e.target.id === 'd-b') { const t = Date.parse(e.target.value); if (t) { C().b = t; keep(); upd() } return }
  const k = {'d-a':'a','d-p':'p','d-s':'s','d-km':'km'}[e.target.id]; if (k) { C()[k] = e.target.value; keep(); upd() } });
F.addEventListener('focusout', e => { if (e.target.matches('[inputmode]')) e.target.value = val(e.target.value) });
F.addEventListener('keydown', e => { if (e.target.matches('input,textarea') || cur.g) return; if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1) });
F.addEventListener('close', () => { document.body.append(TO); const g = cur?.g; cur = null; if (g) garage(); else if (bySlug[location.hash.slice(1)]) location.replace('#' + base) });
const copy = async t => {
  try { await navigator.clipboard.writeText(t.value); toast('Annonce copiée') }
  catch { t.focus(); t.select(); let ok = false; try { ok = document.execCommand('copy') } catch {} toast(ok ? 'Annonce copiée' : 'Texte sélectionné : copie-le à la main') }
};

/* ---------- garage ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const touch = k => { G.touch(k); badges() };
const addCar = (v, c, quiet) => {
  const k = uid(); G.items[k] = {id:v.id, sl:[...c.sl], a:c.a || '', p:c.p || '', s:c.s || '', km:c.km || '', mode:c.mode, st:'stock', t:Date.now(), b:Date.now()}; touch(k); garage();
  toast(`Ajouté au garage, revendable dans ${pl(WAIT[v.r], 'jour')}`, ...(quiet ? [] : ['Voir', () => { F.close(); go('garage') }])); return k;
};
const drop = k => { const it = G.items[k]; G.drop(k); garage(); badges();
  toast(`${byId[it.id].nom} supprimé`, 'Annuler', () => { G.set(k, it); badges(); garage() }) };
const pips = c => `<div class="pips" aria-hidden="true">${c.sl.map(k => `<i ${k ? `style="${col(k)}"` : ''}></i>`).join('')}</div>`;
const gain = n => `<b class="${n < 0 ? 'bad' : 'good'}">${n < 0 ? '−' : '+'}${f(Math.abs(n))}</b>`;
const items = () => Object.entries(G.items).filter(([, g]) => byId[g.id]).map(([k, g]) => { norm(g); const v = byId[g.id], cost = num(g.a) + num(g.p), sold = g.st === 'vendu', s = sold ? num(g.sp) : sale(v, g), mk = sold ? g.fr ?? !direct(g.mode) : !direct(g.mode), fr = mk ? fee(s) : 0; return {k, g, v, cost, sold, s, fr, mk, m: num(g.a) ? s - fr - cost : null, val: v.c + add(v, g)} }).sort((a, b) => b.g.t - a.g.t);
const totals = L => { const st = L.filter(x => !x.sold), so = L.filter(x => x.sold), sum = (a, h) => a.reduce((t, x) => t + (h(x) || 0), 0);
  return `<div>Valeur conseillée<b>${f(sum(st, x => x.val))}</b></div><div>Argent investi<b>${f(sum(st, x => x.cost))}</b></div><div>Bénéfice attendu${st.some(x => x.m !== null) ? gain(sum(st, x => x.m)) : '<b>…</b>'}</div><div>Bénéfice déjà réalisé${so.length ? gain(sum(so, x => x.m)) : '<b>0</b>'}</div>` };
// événement d'agenda, avec alerte, au moment où la voiture redevient vendable
const rappel = async (v, g) => { const z = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''), t = freeAt(g), ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cote auto//FR', 'BEGIN:VEVENT', `UID:${v.id}-${t}@cote-auto`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(t)}`, `DTEND:${z(t + 9e5)}`, `SUMMARY:${v.nom} est revendable`, `DESCRIPTION:Mise ${f(num(g.a) + num(g.p))}. ${location.origin + location.pathname}#garage`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${v.nom} est revendable`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const file = new File([ics], `${v.id}.ics`, {type:'text/calendar'}); try { if (navigator.canShare?.({files:[file]})) return await navigator.share({files:[file]}) } catch (e) { if (e.name === 'AbortError') return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); toast('Ouvre le fichier pour l’ajouter à ton agenda') };
const garage = () => {
  bilan(); const L = items(), el = $('gar');
  if (!L.length) { el.innerHTML = '<div class="empty"><h2>Ton garage est vide</h2><p>Ouvre une fiche, monte tes pièces, entre ton prix d’achat, puis touche « Ajouter au garage ».</p><button class="pri" data-find>Chercher ma voiture</button></div>'; return }
  const row = x => `<article class="gi" data-k="${x.k}" style="${col(x.v.r)}">${stage(x.v)}<div class="h"><h3>${x.sold ? x.v.nom : `<button data-a="edit">${x.v.nom}</button>`}</h3>${x.sold ? `<label class="sd" for="sd-${x.k}">Vendu le<input id="sd-${x.k}" data-sd type="date" value="${local(soldAt(x.g)).slice(0, 10)}"></label>` : ''}<small>${partsTxt(x.g)[0].toUpperCase() + partsTxt(x.g).slice(1)}, ${f(num(x.g.km))} km</small>${pips(x.g)}${x.sold ? '' : `<p class="cd">${waitTxt(x.g)}</p><i class="pg" style="--w:${Math.max(3, Math.min(100, 100 - (freeAt(x.g) - Date.now()) / (WAIT[x.v.r] * 864e3)))}%"></i>`}</div>
<div class="v">Mise<b>${x.cost ? f(x.cost) : 'À entrer'}</b></div><div class="v">${x.sold ? `<label for="sp-${x.k}">Vendu à<input id="sp-${x.k}" data-sp inputmode="numeric" autocomplete="off" value="${val(x.g.sp)}"></label><label class="fr"><input type="checkbox" data-fr ${x.mk ? 'checked' : ''}>Frais 5 %</label>` : `${{c:'Au conseillé', x2:'Au x2', etat:'À l’État', moi:'À ton prix'}[x.g.mode]}<b>${x.s ? f(x.s) : 'À entrer'}</b>${x.fr ? `<small>Frais : ${f(x.fr)}</small>` : ''}`}</div><div class="v">Bénéfice<span data-m>${x.m === null ? '<b>…</b>' : gain(x.m)}</span></div>
<div class="acts">${x.sold ? '<button class="ghost" data-a="back">Remettre en stock</button><button class="ghost" data-a="del">Supprimer</button>' : `<button class="${freeAt(x.g) <= Date.now() ? 'pri' : 'ghost'}" data-a="sold">Vendu</button><button class="ghost" data-a="edit">Prix et pièces</button><button class="ghost" data-a="ann">Annonce</button>${freeAt(x.g) > Date.now() ? '<button class="ghost" data-a="rap">Me le rappeler</button>' : ''}`}</div></article>`;
  const st = L.filter(x => !x.sold).sort((a, b) => freeAt(a.g) - freeAt(b.g)), so = L.filter(x => x.sold), n = st.filter(x => freeAt(x.g) <= Date.now()).length;
  el.innerHTML = `<div class="tot" id="g-tot">${totals(L)}</div><button class="ghost gadd" data-find>Ajouter une voiture</button>${st.length ? `<h2 class="gh">En stock</h2><p class="gn">${n === st.length ? 'Tout est revendable maintenant.' : n ? `${n} sur ${st.length} ${n > 1 ? 'sont revendables' : 'est revendable'} maintenant.` : 'Rien n’est encore revendable.'}</p>${st.map(row).join('')}` : ''}${so.length ? `<h2 class="gh">Vendus</h2>${so.map(row).join('')}` : ''}`;
};
$('gar').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const k = b.closest('.gi').dataset.k, g = G.items[k], v = byId[g.id];
  if (b.dataset.a === 'edit') return open(v, k, 1); if (b.dataset.a === 'ann') return open(v, k, 2); if (b.dataset.a === 'del') return drop(k);
  if (b.dataset.a === 'rap') return rappel(v, g);
  if (b.dataset.a === 'sold') { g.st = 'vendu'; g.fr = !direct(g.mode); g.ts = Date.now(); g.sp = String(sale(v, g) || v.c + add(v, g)); toast(`${v.nom} marqué vendu`, 'Annuler', () => { g.st = 'stock'; touch(k); garage() }) } else g.st = 'stock';
  touch(k); garage() });
$('gar').addEventListener('change', e => { if (e.target.matches('[data-fr]')) { const k = e.target.closest('.gi').dataset.k; G.items[k].fr = e.target.checked; touch(k); garage(); return } if (!e.target.matches('[data-sd]')) return; const t = Date.parse(e.target.value + 'T12:00'); if (t) { const k = e.target.closest('.gi').dataset.k; G.items[k].ts = t; touch(k); bilan() } });
$('gar').addEventListener('input', e => { if (!e.target.matches('[data-sp]')) return; const r = e.target.closest('.gi'), k = r.dataset.k; G.items[k].sp = e.target.value; touch(k); const L = items(), x = L.find(x => x.k === k); $$('[data-m]', r)[0].innerHTML = x.m === null ? '<b>…</b>' : gain(x.m); $('g-tot').innerHTML = totals(L); bilan() });
$('gar').addEventListener('focusout', e => { if (e.target.matches('[data-sp]')) e.target.value = val(e.target.value) });

/* ---------- bilan des ventes ---------- */
const soldAt = g => g.ts || g.u || g.t;
const monday = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d };
const sn = n => (n < 0 ? '−' : '+') + short(Math.abs(n));
const bilan = () => {
  const all = items().filter(x => x.sold), el = $('bil'), days = +S.bi;
  $$('#bi-p button').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === S.bi)); $('bi-p').hidden = !all.length;
  if (!all.length) { el.innerHTML = '<div class="empty"><h2>Aucune vente pour l’instant</h2><p>Quand tu revends une voiture, touche « Vendu » dans ton garage et corrige le prix si besoin. Elle arrive ici.</p><button class="pri" data-go="garage">Ouvrir mon garage</button></div>'; return }
  const L = all.filter(x => !days || soldAt(x.g) >= Date.now() - days * 864e5), K = L.filter(x => x.m !== null), miss = L.length - K.length, sum = (a, h) => a.reduce((t, x) => t + h(x), 0);
  const tot = sum(K, x => x.m), cost = sum(K, x => x.cost), hold = K.map(x => (soldAt(x.g) - (x.g.b || x.g.t)) / 864e5).filter(d => d >= 0), best = K.reduce((a, x) => !a || x.m > a.m ? x : a, null);
  const W = Array.from({length:8}, (_, i) => { const d = monday(Date.now()); d.setDate(d.getDate() - 7 * (7 - i)); const e = new Date(d); e.setDate(e.getDate() + 7); const w = all.filter(x => x.m !== null && soldAt(x.g) >= +d && soldAt(x.g) < +e); return {d, n:w.length, m:sum(w, x => x.m)} });
  const up = Math.max(0, ...W.map(w => w.m)), dn = Math.max(0, ...W.map(w => -w.m)), span = up + dn || 1;
  const by = {}; K.forEach(x => { const o = by[x.v.id] ??= {v:x.v, n:0, m:0}; o.n++; o.m += x.m }); const top = Object.values(by).sort((a, b) => b.m - a.m), big = Math.max(1, ...top.map(o => Math.abs(o.m)));
  el.innerHTML = `${K.length ? `<div class="tot"><div>Bénéfice${gain(tot)}</div><div>Ventes<b>${L.length}</b></div><div>Marge moyenne<b>${f(tot / cost * 100)} %</b></div><div>Gardées en moyenne<b>${hold.length ? `${(sum(hold, d => d) / hold.length).toLocaleString('fr-FR', {maximumFractionDigits:1})} j` : '…'}</b></div></div>
<p class="note">Meilleure vente : ${best.v.nom}, ${sn(best.m)}.${miss ? ` ${pl(miss, 'vente')} sans prix d’achat, hors bénéfice.` : ''}</p>` : `<div class="empty"><h2>${L.length ? 'Il manque tes prix d’achat' : 'Aucune vente sur cette période'}</h2><p>${L.length ? 'Remets la voiture en stock, touche « Modifier » et entre son prix d’achat pour voir ton bénéfice.' : 'Choisis une période plus longue.'}</p></div>`}
<section><h2>Bénéfice par semaine</h2><p>Les 8 dernières semaines, du lundi au dimanche.</p><div class="wk" role="img" aria-label="${W.map(w => `semaine du ${w.d.toLocaleDateString('fr-FR', {day:'numeric', month:'long'})} : ${sn(w.m)}`).join(', ')}">${W.map((w, i) => `<div class="wc"><div class="wb"><i class="${w.m < 0 ? 'neg' : ''}" style="top:${(w.m < 0 ? up : up - w.m) / span * 100}%;height:${Math.abs(w.m) / span * 100}%">${w.n ? `<b>${sn(w.m)}</b>` : ''}</i><u style="top:${up / span * 100}%"></u></div><small>${i === 7 ? 'Cette sem.' : w.d.toLocaleDateString('fr-FR', {day:'numeric', month:'short'})}</small></div>`).join('')}</div></section>
${top.length ? `<section><h2>Ce qui te rapporte le plus</h2><div class="tp">${top.slice(0, 8).map(o => `<button data-open="${o.v.id}">${stage(o.v)}<span><b>${o.v.nom}</b><small>${pl(o.n, 'vente')}</small><i class="${o.m < 0 ? 'neg' : ''}" style="width:${Math.abs(o.m) / big * 100}%"></i></span>${gain(o.m)}</button>`).join('')}</div></section>` : ''}`;
};
$('bi-p').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.bi = b.dataset.d; save(); bilan() } });

/* ---------- vérifier une offre ---------- */
// lit une annonce écrite comme dans le chat : « chateu 4 rouge 2 or ss 95m »
const COLOR = {rouge:'secrete', or:'legendaire', violet:'epique', bleu:'rare', vert:'singuliere', gris:'ordinaire'};
const STOP = new Set('vend vends vendre vente a de le la les je j au prix avec piece pieces stock blanc couleur propose achete cherche full et en ou pas sans ss susp suspension suspensions km klm'.split(' '));
const read = txt => {
  let s = ' ' + plain(txt).replace(/,(?!\d)|[|/;:!()\[\]]/g, ' ') + ' ', p = 0, m; const cut = r => { m = s.match(r); if (m) s = s.replace(m[0], ' '); return m };
  cut(/\d+\s*(?:km|klm|kms)\b/);
  if (cut(/\b(\d+)m(\d{1,3})\b/)) p = parseFloat(`${m[1]}.${m[2]}`) * 1e6;
  else if (cut(/\b(\d+(?:[.,]\d+)?)\s*(?:m|millions?)\b/)) p = parseFloat(m[1].replace(',', '.')) * 1e6;
  else if (cut(/\b(\d+(?:[.,]\d+)?)\s*(?:k|mille)\b/)) p = parseFloat(m[1].replace(',', '.')) * 1e3;
  else if (cut(/\b(\d{1,3}(?:[ .]\d{3})+|\d{5,})\b/)) p = num(m[1]);
  const ss = /\b(?:ss|sans)\b/.test(s), C0 = '(rouge|or|violet|bleu|vert|gris)(?:te|e)?s?\\b', all = [];
  if (cut(new RegExp('\\bfull\\s*' + C0))) all.push(...Array(ss ? 6 : 8).fill(COLOR[m[1]]));
  while (cut(new RegExp('\\b(\\d)\\s*' + C0))) all.push(...Array(+m[1]).fill(COLOR[m[2]]));
  const sl = Array(8).fill(''); [0,1,2,3,6,7,4,5].forEach((x, i) => { sl[x] = all[i] || '' });
  const words = s.split(/[^a-z0-9.\-]+/).filter(w => w && !STOP.has(w));
  const score = v => words.reduce((t, w) => t + Math.max(near(w, v.w), near(w, v.al) * .8), 0);
  const L = words.length ? cars.map(v => [v, score(v)]).filter(x => x[1] > 0) : [], top = Math.max(0, ...L.map(x => x[1]));
  return {words, p:Math.round(p), sl:all.length || /\bstock\b/.test(plain(txt)) ? sl : null, L:L.filter(x => x[1] === top).map(x => x[0]), best:L.filter(x => x[1] >= top * .55).sort((a, b) => b[1] - a[1] || b[0].c - a[0].c).slice(0, 6).map(x => x[0])};
};
const offer = () => {
  if (!byId[S.of.id]) S.of.id = 'rucati-chateu'; const v = byId[S.of.id]; norm(S.of);
  $('of-car').innerHTML = `<button class="oc" data-open="${v.id}">${stage(v, 0)}<span><b>${v.nom}</b><small>${R[v.r]}, ${T[v.t].toLowerCase()}, revendable ${pl(WAIT[v.r], 'jour')} après l’achat</small></span></button>`;
  $('of-parts').innerHTML = picker(v); $('of-p').value = val(S.of.p); $('of-t').value = S.of.t; offUpd();
};
const offUpd = () => {
  const o = S.of, v = byId[o.id], a = add(v, o), p = num(o.p), t = num(o.t) / 100, lo = v.min + a, xx = x2(v, a), c = v.c + a, hi = v.max + a, nc = c - fee(c), lim = s => Math.floor(s / (1 + t));
  paint($('of-parts'), v, o);
  const [k, h, txt] = !p ? ['', 'Entre le prix demandé', 'Les limites ci-dessous valent déjà pour ce véhicule et ses pièces.']
    : p < lo ? ['', 'Prix refusé par le jeu', `Le jeu n’accepte pas moins de ${f(lo)} pour ce véhicule avec ces pièces.`]
    : p > hi ? ['bad', 'Prix refusé par le jeu', `Le jeu n’accepte pas plus de ${f(hi)} pour ce véhicule avec ces pièces.`]
    : p <= lim(xx) ? ['good', 'Très bonne offre', 'Tu gardes ta marge même en revendant au x2.']
    : p <= xx ? ['good', 'Bonne offre', 'Tu gagnes même au x2, mais moins que la marge voulue.']
    : p <= lim(nc) ? ['', 'À négocier', `Au x2, tu perds de l’argent. Il faut trouver un joueur qui paie plus de ${f(Math.ceil(p / (1 - FRAIS)))}, frais du marché compris.`]
    : p <= nc ? ['bad', 'Marge trop faible', 'Même au prix conseillé, tu gagnes moins que la marge voulue, une fois les frais payés.']
    : ['bad', 'Trop cher', 'Même revendue au prix conseillé, tu perds de l’argent une fois les frais payés.'];
  const row = (n, s, g = s) => { const m = g - p; return `<tr><th scope="row">${n}<small>${f(s)}${g < s ? `<br>Frais : ${f(s - g)}` : ''}</small></th><td>${p ? `${gain(m)}<small>${m < 0 ? '−' : '+'}${f(Math.abs(m) / p * 100)} %</small>` : '…'}</td><td><b>${f(lim(g))}</b></td></tr>` };
  $('of-res').innerHTML = `<h2 class="${k}">${h}</h2><p>${txt}</p>
<table class="ot"><thead><tr><th scope="col">Si tu revends</th><th scope="col">Tu gagnes</th><th scope="col">Achat max</th></tr></thead><tbody>${row('Au x2', xx)}${row('Au conseillé', c, nc)}</tbody></table>
<p class="note">« Achat max » : ne paie pas plus pour gagner ${num(o.t)} %.</p>
${p >= lo && p <= hi ? `<button class="pri" id="of-add">Je l’achète : ajouter au garage</button>` : ''}`;
};
$('of-q').addEventListener('input', e => {
  const r = read(e.target.value); if (r.p) S.of.p = String(r.p); if (r.sl) S.of.sl = r.sl;
  if (r.L.length === 1 && r.L[0].id !== S.of.id) { S.of.id = r.L[0].id; if (!r.sl) S.of.sl = Array(8).fill('') }
  $('of-sug').innerHTML = r.L.length > 1 ? r.L.slice(0, 8).map(v => `<button class="ghost" data-id="${v.id}">${v.nom}</button>`).join('') : e.target.value.trim().length > 2 && !r.L.length && !r.p && !r.sl ? '<p class="note">Aucun véhicule de ce nom sur le site.</p>' : '';
  save(); offer();
});
$('of-sug').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (S.of.id !== b.dataset.id && !read($('of-q').value).sl) S.of.sl = Array(8).fill(''); S.of.id = b.dataset.id; $('of-sug').innerHTML = ''; save(); offer(); $('of-p').focus() });
for (const [i, k] of [['of-p','p'], ['of-t','t']]) { $(i).addEventListener('input', e => { S.of[k] = e.target.value; save(); offUpd() }); $(i).addEventListener('blur', e => { e.target.value = val(e.target.value) }) }
$('of-parts').addEventListener('click', e => { const b = e.target.closest('button'); if (b && pick(b.dataset, S.of)) { save(); offUpd() } });
$('of-res').addEventListener('click', e => { if (e.target.id === 'of-add') addCar(byId[S.of.id], {sl:S.of.sl, a:S.of.p, mode:'x2'}) });

/* ---------- rappel du garage, en haut du catalogue ---------- */
const strip = () => {
  const L = Object.values(G.items).filter(g => g.st !== 'vendu' && byId[g.id]), now = Date.now(), ok = L.filter(g => freeAt(g) <= now), next = L.filter(g => freeAt(g) > now).sort((a, b) => freeAt(a) - freeAt(b))[0], e = $('strip');
  e.hidden = !L.length; if (!L.length) return;
  e.innerHTML = I.clock + `<span>${ok.length ? `<b>${ok.length === 1 ? `${byId[ok[0].id].nom} est revendable` : `${ok.length} véhicules sont revendables`}.</b> ` : ''}${next ? `${ok.length ? 'Ensuite' : 'Prochain véhicule revendable'} : ${byId[next.id].nom}, dans ${left(freeAt(next) - now)}.` : ''}</span>`;
};

/* ---------- corriger une fiche, ajouter un véhicule ---------- */
const W = $('edit');
const editor = v => {
  if (TEAM && !team.me) return join(() => editor(v));
  const o = v && ORIGID[v.id], fld = (k, t, x) => `<label for="e-${k}">${t}<input id="e-${k}" inputmode="numeric" autocomplete="off" value="${x ? f(x) : ''}" placeholder="0"></label>`;
  W.pic = null; W.noms = null; W.wait = null; W.dataset.id = v?.id || ''; W.style = v ? col(v.r) : '';
  W.innerHTML = `<form method="dialog" class="ef"><h2 id="en">${v ? `Corriger ${v.nom}` : 'Ajouter un véhicule'}</h2><p class="note">Recopie ce qu’affiche l’écran de vente du jeu, sans pièces montées.${TEAM ? ' Tout le monde verra le changement.' : ''}</p>
${window.LIRE ? `<label class="cap" for="e-cap"><b>${v ? 'Remplir avec une capture' : 'Choisir une ou plusieurs captures'}</b><span>L’écran de vente du jeu, en entier, sans pièces montées. Prix, photo et vrai nom se remplissent tout seuls.</span><input id="e-cap" type="file" accept="image/*" ${v ? '' : 'multiple'}></label><div id="e-lu" role="status" hidden></div>` : ''}
${v ? '' : `<label for="e-nom">Nom<input id="e-nom" autocomplete="off" maxlength="40" placeholder="Luxor Hayai"></label><div class="f3"><label for="e-r">Rareté<select id="e-r">${Object.keys(R).reverse().map(k => `<option value="${k}">${R[k]}</option>`).join('')}</select></label><label for="e-t">Catégorie<select id="e-t"><option value="2">Premium</option><option value="1">Éco</option><option value="3">Moto</option></select></label></div>`}
${!v || v.neuf ? `<label for="e-vn">Vrai nom, pour la recherche<input id="e-vn" autocomplete="off" maxlength="40" placeholder="Trouvé tout seul avec la capture" value="${v ? v.vrai : ''}"></label>` : ''}
<div class="f3">${fld('c', 'Prix conseillé', v?.c)}${fld('mx', 'Prix maximum', v && E.items[v.id]?.mx ? v.max : 0)}</div><p class="note" id="e-live"></p>
<fieldset><legend>Statistiques${v ? '' : ', si tu les as'}</legend><div class="f3">${Object.entries(STATS).map(([k, t]) => fld(k, t, v?.[k])).join('')}</div></fieldset>
<p class="err" id="e-err" role="alert"></p>
<div class="acts"><button type="button" class="pri" value="ok" id="e-ok">${v ? 'Enregistrer la correction' : 'Ajouter le véhicule'}</button><button class="ghost" value="no" formnovalidate>Annuler</button>${v && E.items[v.id] ? `<button type="button" class="ghost" value="back" id="e-back">${o ? 'Remettre les valeurs d’origine' : 'Supprimer ce véhicule'}</button>` : ''}</div></form>`;
  live(); W.showModal(); W.scrollTop = 0; if (v) $('e-c').focus(); else $('en').focus?.();
};
const live = () => { if (!$('e-c')) return; const c = num($('e-c').value), v = byId[W.dataset.id], min = Math.round(c / 3), k = v ? v.max / v.min : MULT[$('e-r').value];
  $('e-mx').placeholder = c ? f(min * k) : '0'; $('e-live').textContent = c ? `Minimum ${f(min)}, au x2 ${f(min * BONUS)}. Laisse le maximum vide s’il est de ${f(min * k)}.` : 'Le minimum, le x2 et le maximum habituel se calculent tout seuls.' };
// remplit la fiche à partir d'une capture ; rien n'est enregistré avant validation
const tidy = s => { const known = {}; for (const v of cars) for (const w of v.nom.split(/[ ]/)) known[plain(w)] = w; return s.split(' ').map(w => known[plain(w)] || (w.length < 4 || /\d/.test(w) ? w : w.split('-').map(x => x[0] ? x[0] + x.slice(1).toLowerCase() : x).join('-'))).join(' ') };
// photo, vrai nom et mots de recherche à enregistrer avec un véhicule ajouté
const fiche2 = (v, pic, vn, noms, was) => { vn = clean(vn); const old = META[was?.ph], known = v?.vrai || ''; if (!pic && vn === known) return was?.ph ? {ph:was.ph} : {}; if (!pic && !vn && !was?.ph) return {};
  const w = noms ? noms.slice(0, 3).map(x => `${x.n} ${x.w}`).join(' ') : vn === known ? old?.w || '' : ''; const m = {n:vn, w:[...new Set(plain(w).replace(/[^a-z0-9 ]/g, '').split(' '))].join(' ')}, img = pic || (old?.vide ? '' : PIX[was?.ph]); if (!img) m.vide = 1; return {pic:IA.range(img || IA.VIDE, m)} };
const same = s => plain(s).replace(/[^a-z0-9]/g, '');
W.addEventListener('change', async e => {
  if (e.target.id !== 'e-cap') return; const file = e.target.files[0]; if (!file) return; if (e.target.files.length > 1) return lot([...e.target.files]); window.IA?.prepare(); const say = (t, bad) => { const el = $('e-lu'); if (!el) return; el.hidden = false; el.className = bad ? 'err' : 'note'; el.textContent = t };
  const form = W.firstElementChild, ok = $('e-ok'); ok.disabled = true; say('Lecture de la capture… La première fois, le lecteur se télécharge (environ 5 Mo).'); let o;
  try { o = await LIRE.lire(file) } catch (x) { if (form === W.firstElementChild) { ok.disabled = false; e.target.value = ''; say(x.message === 'ecran' ? 'Je ne reconnais pas l’écran de vente du jeu. Prends la capture en entier, sur la page « Véhicule à vendre ».' : 'La lecture n’a pas marché. Vérifie ta connexion et réessaie, ou remplis la fiche à la main.', true) } return }
  if (form !== W.firstElementChild || !W.open) return;
  const n = {}; for (const x of o.noms) n[x] = (n[x] || 0) + 1; const names = Object.keys(n).sort((a, b) => n[b] - n[a]), hit = names.map(x => cars.find(v => same(v.nom) === same(x))).find(Boolean);
  let v = byId[W.dataset.id]; const other = v && hit && hit !== v; if (!v && hit) { editor(hit); v = hit }
  if (!v) { $('e-nom').value = names[0] ? clean(tidy(names[0])) : ''; if (o.r) $('e-r').value = o.r; $('e-t').value = o.t }
  const old = v?.c; if (o.c) $('e-c').value = f(o.c); const usual = v ? v.max / v.min : MULT[$('e-r').value]; $('e-mx').value = o.mx && o.c && Math.round(o.c / 3 * usual) !== o.mx ? f(o.mx) : ''; for (const k in STATS) if (o[k]) $('e-' + k).value = f(o[k]);
  live(); $('e-ok').disabled = false;
  const miss = [!o.c && 'le prix', !v && !names[0] && 'le nom', !v && !o.r && 'la rareté', ...Object.keys(STATS).filter(k => !o[k]).map(k => STATS[k].toLowerCase())].filter(Boolean);
  say(`${other ? `Attention, la capture montre ${hit.nom}, pas ${v.nom}. ` : ''}${v && !other ? `${v.nom} est déjà sur le site : tu corriges sa fiche${o.c && o.c !== old ? ` (${f(old)} devient ${f(o.c)})` : ', le prix est le même'}. ` : ''}${miss.length ? `Je n’ai pas pu lire : ${miss.join(', ')}. ` : ''}${o.c && !o.sure ? 'Le prix est peut-être faux : vérifie qu’aucune pièce n’est montée. ' : ''}Compare avec ta capture avant d’enregistrer.`, other || miss.length || !o.sure);
  if (o.zone && window.IA && (!v || v.neuf) && !other) { $('e-lu').insertAdjacentHTML('afterend', '<p class="note load" id="e-ia" role="status"></p>'); const tell = t => { const el = $('e-ia'); if (el) { el.textContent = t; el.hidden = !t } };
    if (innerWidth < 900) LIRE.stop(); const vn0 = $('e-vn').value;
    W.wait = IA.voiture(o.zone, v ? v.nom : $('e-nom').value, tell).then(({pic, noms}) => { if (form.isConnected === false || form !== W.firstElementChild) return; W.wait = null; W.noms = noms; if (noms[0] && $('e-vn').value === vn0) $('e-vn').value = noms[0].n;
      if (!pic) { tell(''); $('e-err').textContent = 'La photo n’a pas pu être détourée. Vérifie ta connexion et choisis la capture à nouveau.'; return } W.pic = pic; $('e-ia').insertAdjacentHTML('afterend', `<div class="stage" id="e-pic"><img src="${pic}" width="760" height="352" alt="Photo du véhicule"></div>`); const paint = () => { const k = v ? v.r : $('e-r').value; $('e-pic').style = col(k); $('e-pic').dataset.r = k }; paint(); $('e-r')?.addEventListener('change', paint) }) }
  $('e-lu').scrollIntoView({block:'nearest'});
});
const lot = async files => {
  if (TEAM && !team.me) return join(() => lot(files)); files = files.filter(x => /^image\//.test(x.type)).slice(0, 40); if (!files.length) return; window.IA?.prepare(); W.dataset.id = ''; W.pic = W.wait = null; W.style = '';
  W.innerHTML = `<form method="dialog" class="ef lot"><h2 id="en">${pl(files.length, 'capture')}</h2><p class="note" id="l-st" role="status">Lecture…</p><div id="l-li"></div><p class="err" id="l-err" role="alert"></p><div class="acts"><button type="button" class="pri" id="l-ok" value="lot" disabled>Enregistrer</button><button class="ghost" value="no" formnovalidate>Annuler</button></div></form>`;
  const form = W.firstElementChild, vit = () => form === W.firstElementChild && W.open, st = t => { if (vit()) $('l-st').textContent = t }, L = []; if (!W.open) W.showModal();
  const draw = () => { if (!vit()) return; $('l-li').innerHTML = L.map((x, i) => `<label class="lr" style="${col(x.d?.r || 'rare')}">${x.pic ? `<div class="stage" data-r="${x.d.r}"><img src="${x.pic}" alt=""></div>` : x.v ? stage(x.v) : '<div class="stage nophoto"><span></span></div>'}<span><b>${x.nom || 'Capture illisible'}</b><small>${x.txt}</small></span><input type="checkbox" data-i="${i}" ${x.on ? 'checked' : ''} ${x.ok ? '' : 'disabled'} aria-label="Enregistrer ${x.nom || 'cette capture'}"></label>`).join(''); const n = L.filter(x => x.on).length; $('l-ok').textContent = n ? `Enregistrer ${pl(n, 'véhicule')}` : 'Rien à enregistrer' };
  for (const [i, file] of files.entries()) { st(`Lecture de la capture ${i + 1} sur ${files.length}…`); let o; try { o = await LIRE.lire(file) } catch (e) { L.push({txt:e.message === 'ecran' ? 'Ce n’est pas l’écran de vente en entier.' : 'La lecture n’a pas marché.'}); draw(); continue } if (!vit()) return;
    const n = {}; for (const x of o.noms) n[x] = (n[x] || 0) + 1; const names = Object.keys(n).sort((a, b) => n[b] - n[a]), v = names.map(x => cars.find(v => same(v.nom) === same(x))).find(Boolean), nom = v ? v.nom : names[0] ? clean(tidy(names[0])) : '';
    const r = v ? v.r : o.r, full = nom && o.c && r && o.sure, usual = v ? v.max / v.min : MULT[r], d = {c:String(o.c), r, t:v ? v.t : o.t, nom}; if (o.mx && Math.round(o.c / 3 * usual) !== o.mx) d.mx = String(o.mx); for (const k in STATS) if (o[k] || v?.[k]) d[k] = o[k] || v[k];
    const dup = L.find(x => x.nom === nom && x.ok), idem = v && v.c === o.c && (!v.neuf || (PIX[v.ph] && META[v.ph] && !META[v.ph].auto && !META[v.ph].vide)), txt = !full ? 'Lecture incomplète : ajoute-le seul pour vérifier.' : dup ? 'Déjà dans cette liste.' : idem ? 'Déjà à jour.' : v ? v.c === o.c ? 'La photo sera refaite.' : `${f(v.c)} devient ${f(o.c)}` : `Nouveau, ${f(o.c)}`;
    const ok = !!full && !dup; L.push({nom, v, d, txt, ok, on:ok && !idem, zone:ok && (!v || v.neuf) ? o.zone : null}); draw() }
  if (innerWidth < 900) LIRE.stop(); const Z = L.filter(x => x.zone && x.on); for (const [i, x] of Z.entries()) { const o = await IA.voiture(x.zone, x.nom, t => st(t ? `Photo ${i + 1} sur ${Z.length}. ${t}` : '')); x.zone = null; if (!vit()) return; x.pic = o.pic; x.noms = o.noms; if (o.noms[0]) x.txt += `, ${o.noms[0].n}`; draw() }
  st('Vérifie les prix, puis enregistre.'); $('l-ok').disabled = !L.some(x => x.on); $('l-li').onchange = e => { L[e.target.dataset.i].on = e.target.checked; const n = L.filter(x => x.on).length; $('l-ok').disabled = !n; $('l-ok').textContent = n ? `Enregistrer ${pl(n, 'véhicule')}` : 'Rien à enregistrer' };
  $('l-ok').onclick = async () => { $('l-ok').disabled = true; let n = 0; for (const x of L.filter(x => x.on)) { st(`Enregistrement de ${x.nom}…`); const id = x.v ? x.v.id : plain(x.nom).replace(/ /g, '-').replace(/[^a-z0-9.\-]/g, ''), was = E.items[id], d = {...x.d}; delete d.r; delete d.t; delete d.nom;
      if (!ORIGID[id]) Object.assign(d, {neuf:1, nom:x.nom, r:x.d.r, t:x.d.t}, fiche2(x.v, x.pic, x.noms?.[0]?.n || x.v?.vrai || '', x.noms, was)); const no = TEAM ? await share(id, d) : (E.set(id, d), ''); if (no) { $('l-err').textContent = `${x.nom} : ${no}`; break } x.on = false; x.ok = false; x.txt = 'Enregistré'; n++ } draw(); refresh(); if (L.some(x => x.on)) { st(`${n} enregistrés.`); $('l-ok').disabled = false; return } W.close(); toast(`${pl(n, 'véhicule')} enregistré${n > 1 ? 's' : ''}${TEAM ? ' pour tout le monde' : ''}`) };
};
// captures partagées depuis la galerie, ou collées sur ordinateur
const recu = async files => { if (!files.length) return; if (TEAM && !team.me) return join(() => recu(files)); if (files.length > 1) return lot(files); editor(null); const t = new DataTransfer(); t.items.add(files[0]); $('e-cap').files = t.files; $('e-cap').dispatchEvent(new Event('change', {bubbles:true})) };
document.addEventListener('paste', e => { const L = [...(e.clipboardData?.files || [])].filter(x => /^image\//.test(x.type)); if (L.length && !document.querySelector('dialog[open]:not(#edit)')) recu(L) });
const partage = async () => { try { const c = await caches.open('partage'), K = await c.keys(), L = []; for (const k of K) { const b = await (await c.match(k)).blob(); L.push(new File([b], 'capture', {type:b.type || 'image/png'})); await c.delete(k) } history.replaceState(null, '', location.pathname); recu(L) } catch {} };
W.addEventListener('close', () => { if (innerWidth < 900) { window.LIRE?.stop(); window.IA?.stop() } });
W.addEventListener('input', live); W.addEventListener('focusout', e => { if (e.target.matches('[inputmode]')) e.target.value = val(e.target.value) });
W.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (e.target === W) return W.close(); if (!b || b.value === 'no' || b.value === 'lot') return; e.preventDefault();
  let id = W.dataset.id; const v = byId[id], was = id && E.items[id] ? structuredClone(E.items[id]) : null;
  const after = (msg, back) => { W.close(); refresh(); if (cur) { if (byId[id]) open(byId[id]); else F.close() } toast(msg, 'Annuler', () => { back(); refresh(); if (cur && byId[cur.v.id]) open(byId[cur.v.id]); else if (cur) F.close() }) };
  if (TEAM && ['ok', 'back'].includes(b.value)) {
    const put = async (d, msg) => { b.disabled = true; $('e-err').textContent = ''; const no = await share(id, d); b.disabled = false; if (no) { $('e-err').textContent = no; return false }
      after(msg, async () => { const no = await share(id, was); if (no) toast(no) }); return true };
    if (b.value === 'back') return put(null, ORIGID[id] ? 'Valeurs d’origine remises pour tout le monde' : 'Véhicule supprimé pour tout le monde');
    b.put = put;
  }
  if (b.value === 'ok' && W.wait) { const t = b.textContent; b.disabled = true; b.textContent = 'Photo en cours…'; await W.wait; b.disabled = false; b.textContent = t; if (!W.open) return }
  if (b.value === 'back') { E.drop(id); return after(ORIGID[id] ? 'Valeurs d’origine remises' : 'Véhicule supprimé', () => E.set(id, was)) }
  const c = num($('e-c').value), nom = v ? v.nom : clean($('e-nom').value), bad = m => { $('e-err').textContent = m };
  if (nom.length < 2) return bad('Entre le nom du véhicule.'); if (c < 3) return bad('Entre le prix de vente conseillé.');
  if (!v) { id = plain(nom).replace(/ /g, '-').replace(/[^a-z0-9.\-]/g, ''); if (byId[id]) return bad(`${byId[id].nom} est déjà sur le site.`) }
  const d = {c:String(c)}; if (num($('e-mx').value)) d.mx = String(num($('e-mx').value)); for (const k in STATS) { const x = num($('e-' + k).value); if (x) d[k] = x } if (!ORIGID[id]) Object.assign(d, {neuf:1, nom, r:v ? v.r : $('e-r').value, t:v ? v.t : +$('e-t').value}, fiche2(v, W.pic, $('e-vn').value, W.noms, was));
  if (TEAM) { if (await b.put(d, v ? `${nom} corrigé pour tout le monde` : `${nom} ajouté pour tout le monde`) && !v && byId[id]) go(slug(byId[id])); return }
  E.set(id, d); after(v ? `${nom} corrigé` : `${nom} ajouté`, () => was ? E.set(id, was) : E.drop(id)); if (!v) go(slug(byId[id]));
});
W.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); $('e-ok').click() } });
document.addEventListener('click', e => { if (e.target.closest('[data-new]')) editor(null); if (e.target.closest('[data-find]')) { S.q = ''; filters(); list(); go('catalogue'); setTimeout(() => { scrollTo(0, 0); $('q').focus() }, 60) } });

/* ---------- que faire de mon budget ---------- */
// meilleur panier de véhicules différents : achat au minimum, au plus k voitures, total sous le budget
const basket = (L, B, k, w) => {
  const N = 1200, M = N + 1, dp = new Float64Array((k + 1) * M), took = new Uint8Array(L.length * (k + 1) * M), cost = L.map(v => Math.ceil(v.min / B * N));
  L.forEach((v, i) => { const g = w(v), c = cost[i]; for (let j = k; j; j--) for (let b = N; b >= c; b--) { const t = dp[(j - 1) * M + b - c] + g; if (t > dp[j * M + b] + 1e-6) { dp[j * M + b] = t; took[(i * (k + 1) + j) * M + b] = 1 } } });
  const out = []; for (let i = L.length - 1, j = k, b = N; i >= 0 && j; i--) if (took[(i * (k + 1) + j) * M + b]) { out.push(L[i]); b -= cost[i]; j-- }
  return out.sort((a, b) => b.min - a.min);
};
let more = 10;
const budget = () => {
  const o = S.bu, B = num(o.b), k = +o.k, el = $('bu-res'), g = v => price(v, o.m) - fee(price(v, o.m), o.m) - v.min, day = v => g(v) / WAIT[v.r], w = o.o === 'j' ? day : g;
  $$('#bu-o button').forEach(b => b.setAttribute('aria-pressed', b.dataset.o === o.o)); $$('#bu-m button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === o.m));
  if (!B) { el.innerHTML = `<div class="empty"><h2>Combien as-tu à dépenser ?</h2><p>Entre ton budget, ou pars d’un montant.</p><div class="acts">${[1e6, 1e7, 5e7, 1e8, 5e8].map(n => `<button class="ghost" data-b="${n}">${short(n)}</button>`).join('')}</div></div>`; return }
  const L = cars.filter(v => v.min <= B && (o.n || v.niv < 10)), few = cars.reduce((a, v) => v.min < a.min ? v : a);
  if (!L.length) { el.innerHTML = `<div class="empty"><h2>Budget trop petit</h2><p>La voiture la moins chère est la ${few.nom}, à partir de ${f(few.min)}.</p></div>`; return }
  const best = basket(L, B, k, w), sum = h => best.reduce((t, v) => t + h(v), 0), spent = sum(v => v.min), row = v => `<button class="br" data-open="${v.id}">${stage(v)}<span><b>${v.nom}</b><small>Achat ${f(v.min)}</small><small>Délai ${pl(WAIT[v.r], 'jour')}${v.niv > 7 ? `, notoriété ${v.niv}` : ''}</small></span><span class="bg">${gain(g(v))}<small>${f(day(v))} par jour</small></span></button>`;
  const rank = L.sort((a, b) => w(b) - w(a) || a.min - b.min);
  el.innerHTML = `<section><h2>${best.length > 1 ? `Les ${best.length} véhicules à acheter` : 'Le véhicule à acheter'}</h2><p>${o.m === 'x2' ? 'Achat au minimum, revente au x2, sans pièces.' : 'Achat au minimum, revente au conseillé, sans pièces, frais de 5 % déduits. Ce prix n’est pas garanti : il faut trouver l’acheteur.'}</p>
<div class="bl">${best.map(row).join('')}</div>
<div class="tot"><div>Tu dépenses<b>${f(spent)}</b></div><div>Il te reste<b>${f(B - spent)}</b></div><div>Tu gagnes${gain(sum(g))}</div><div>Par jour d’attente${gain(sum(day))}</div></div></section>
<section><h2>Tout ce qui est à ta portée</h2><p>${pl(rank.length, 'véhicule')}, du plus gros gain ${o.o === 'j' ? 'par jour' : 'total'} au plus petit.</p><div class="bl">${rank.slice(0, more).map(row).join('')}</div>${rank.length > more ? `<button class="ghost" data-more style="margin-top:16px">Afficher plus de véhicules</button>` : ''}</section>`;
};
$('bu-b').addEventListener('input', e => { S.bu.b = e.target.value; more = 10; save(); budget() }); $('bu-b').addEventListener('blur', e => { e.target.value = val(e.target.value) });
$('bu-k').addEventListener('input', e => { S.bu.k = e.target.value; save(); budget() }); $('bu-n').addEventListener('input', e => { S.bu.n = e.target.checked; save(); budget() });
$('s-budget').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.o) S.bu.o = d.o; else if (d.m) S.bu.m = d.m; else if (d.b) { S.bu.b = f(+d.b); $('bu-b').value = S.bu.b } else if ('more' in d) more += 20; else return; save(); budget() });

/* ---------- sauvegarde : pour passer son garage d'un appareil ou d'un site à l'autre ---------- */
const ALL = {garage:G, favoris:H, fiches:L0};
$('b-out').addEventListener('click', async () => {
  const t = JSON.stringify({cote:1, ...Object.fromEntries(Object.entries(ALL).map(([n, M]) => [n, M.items]))});
  try { await navigator.clipboard.writeText(t); toast('Sauvegarde copiée. Colle-la dans une note ou sur l’autre site.') }
  catch { $('b-t').value = t; $('bn').textContent = 'Copie ce texte'; $('bak').showModal(); $('b-t').select() }
});
$('b-in').addEventListener('click', () => { $('bn').textContent = 'Restaurer une sauvegarde'; $('b-t').value = ''; $('b-err').textContent = ''; $('bak').showModal(); $('b-t').focus() });
$('b-ok').addEventListener('click', () => {
  let d; try { d = JSON.parse($('b-t').value.trim()) } catch {} if (!d?.cote) { $('b-err').textContent = 'Ce texte n’est pas une sauvegarde complète. Copie-la de nouveau en entier.'; return }
  let n = 0; for (const [name, M] of Object.entries(ALL)) for (const [k, it] of Object.entries(d[name] || {})) { if (!/^[\w.\-]{1,80}$/.test(k) || !it || typeof it !== 'object') continue; const mine = M.items[k]; if (mine && (mine.u || 0) >= (it.u || 0)) continue; for (const x of ['t','b','ts','u']) if (x in it) it[x] = +it[x] || Date.now(); M.set(k, it); n++ }
  $('bak').close(); refresh(); toast(n ? `Sauvegarde restaurée : ${pl(n, 'élément')}` : 'Tout était déjà sur cet appareil');
});

/* ---------- compte : garage et favoris privés, corrections visibles par tous ---------- */
const team = {me:null, live:false};
if (TEAM) {
  const AKEY = 'cote-onestate-equipe'; let A = load(AKEY), src = null, then = null;
  team.me = A.ok ? A.par : null;
  const keep = () => { try { localStorage.setItem(AKEY, JSON.stringify(A)) } catch {} };
  const key = id => id.replace(/\./g, '_'), url = (p, q = '') => `${TEAM.base}/${p}.json${TEAM.q || '?'}${q}`, day = u => new Date(u).toLocaleString('fr-FR', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
  const send = async (u, o) => { const r = await fetch(u, {...o, signal:AbortSignal.timeout(12000)}), d = await r.json().catch(() => null); if (!r.ok) throw Object.assign(Error(), {code:r.status, d}); return d };
  const NET = 'Pas de réponse du serveur. Rien n’a été enregistré : vérifie ta connexion et réessaie.';
  // identité anonyme : créée une fois, au moment de taper le code d'équipe
  const token = async () => {
    if (A.id && A.end > Date.now() + 6e4) return A.id;
    if (A.re) try { const d = await send(TEAM.jeton + TEAM.cle, {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:`grant_type=refresh_token&refresh_token=${encodeURIComponent(A.re)}`}); Object.assign(A, {id:d.id_token, re:d.refresh_token, uid:d.user_id, end:Date.now() + d.expires_in * 1e3}); keep(); return A.id }
      catch (e) { if (e.code !== 400) throw e; A = {par:A.par}; team.me = null; keep() }
    const d = await send(TEAM.compte + TEAM.cle, {method:'POST', headers:{'Content-Type':'application/json'}, body:'{"returnSecureToken":true}'});
    Object.assign(A, {id:d.idToken, re:d.refreshToken, uid:d.localId, end:Date.now() + d.expiresIn * 1e3}); keep(); return A.id;
  };
  const enter = async (par, code) => {
    try { const t = await token(); await send(url('membres/' + A.uid, 'auth=' + t), {method:'PUT', body:JSON.stringify(code)}); Object.assign(A, {ok:1, par}); team.me = par; keep(); return '' }
    catch (e) { return e.code === 401 || e.code === 403 ? 'Ce code n’est pas le bon.' : e.code ? 'Le serveur a refusé la connexion. Réessaie dans un moment.' : NET }
  };
  const take = all => { E.all = {}; E.items = {};
    for (const [k, e] of Object.entries(all || {})) { const id = k.replace(/_/g, '.'); if (!/^[a-z0-9.\-]{1,60}$/.test(id) || !e || typeof e !== 'object') continue; E.all[id] = e; if (!e.x) E.items[id] = e }
    try { localStorage.setItem('cote-onestate-commun', JSON.stringify({items:E.items, all:E.all})) } catch {} };
  const pull = async () => { try { const was = JSON.stringify(E.all), d = await send(url('prix'), {}); team.live = true; take(d); if (JSON.stringify(E.all) !== was) { refresh(); if (cur && !cur.g && !F.contains(document.activeElement?.closest('input'))) byId[cur.v.id] ? open(byId[cur.v.id]) : F.close() } } catch { team.live = false } panel(); pix() };
  // enregistre pour tous : la valeur et sa ligne d'historique partent ensemble. d vide = retour à l'origine
  share = async (id, d) => {
    if (!team.me) return 'Entre d’abord le code d’équipe.';
    try {
      const t = await token(), h = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), row = {par:A.par, u:{'.sv':'timestamp'}};
      if (d) { for (const k of ['c', 'mx', ...Object.keys(STATS)]) if (num(d[k])) row[k] = num(d[k]); if (d.neuf) Object.assign(row, {neuf:1, nom:clean(d.nom), r:d.r, t:+d.t}); if (d.neuf && d.ph) row.ph = d.ph }
      else { row.x = true; const v = byId[id]; if (v) row.nom = v.nom }
      const put = (row, more) => send(url('', 'auth=' + t), {method:'PATCH', body:JSON.stringify({[`prix/${key(id)}`]:{...row, h}, [`histo/${key(id)}/${h}`]:row, ...more})});
      if (d?.neuf && d.pic) try { await put({...row, ph:h}, {[`photos/${h}`]:d.pic}); const o = IA.sort(d.pic); PIX[h] = o.pic; META[h] = o.m } catch (e) { if (e.code !== 401 && e.code !== 403) throw e; await put(row); setTimeout(() => toast('Enregistré sans la photo : les règles de la base ne sont pas à jour'), 50) }
      else await put(row);
      await pull(); return '';
    } catch (e) { if (e.code === 401 || e.code === 403) { try { await send(url('membres/' + A.uid, 'auth=' + A.id), {}) } catch {} A.ok = 0; team.me = null; keep(); panel(); return 'Modification refusée. Le code d’équipe a peut-être changé : ferme cette fenêtre et entre le nouveau.' }
      return e.code ? 'Ces valeurs ont été refusées. Vérifie les chiffres.' : NET }
  };
  const Q = $('equipe');
  join = cb => { then = cb; $('t-par').value = A.par || ''; $('t-code').value = ''; $('t-err').textContent = ''; Q.showModal(); (A.par ? $('t-code') : $('t-par')).focus() };
  const ok = async () => { const par = clean($('t-par').value).slice(0, 20), code = $('t-code').value.trim(), b = $('t-ok');
    if (par.length < 2) return $('t-err').textContent = 'Choisis un pseudo d’au moins 2 lettres.'; if (!code) return $('t-err').textContent = 'Entre le code d’équipe.';
    b.disabled = true; $('t-err').textContent = ''; const no = await enter(par, code); b.disabled = false; if (no) return $('t-err').textContent = no;
    Q.close(); panel(); toast(`Tu peux modifier les prix, ${par}`); then?.(); then = null };
  $('t-ok').addEventListener('click', ok); Q.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); ok() } });
  // photos partagées : téléchargées une fois, puis gardées sur l'appareil
  const busy = new Set();
  const NOMS = 'cote-onestate-noms'; let vus = {}; try { vus = JSON.parse(localStorage.getItem(NOMS)) || {} } catch {} let relire = 0;
  const retrouve = async () => { if (relire || document.querySelector('dialog[open]')) return; relire = 1; let got = 0; try { for (const v of cars.filter(v => v.neuf && PIX[v.ph] && !META[v.ph] && !MODELES[v.id] && !vus[v.ph])) { const L = await IA.relit(PIX[v.ph], v.nom); if (!L) break; vus[v.ph] = {n:L[0].n, w:L.slice(0, 3).map(x => `${x.n} ${x.w}`).join(' '), auto:1}; META[v.ph] = vus[v.ph]; got = 1 } if (got) { localStorage.setItem(NOMS, JSON.stringify(vus)); IA.stop(); refresh() } } catch {} relire = 0 };
  setInterval(retrouve, 2e4);
  pix = async () => { let got = 0; for (const v of cars.filter(v => v.neuf && v.ph && !PIX[v.ph] && !busy.has(v.ph))) { busy.add(v.ph);
    try { const k = new URL('photo-' + v.ph, location.href.split('#')[0].split('?')[0]).href, c = await self.caches?.open('photos-partagees').catch(() => null); let d = await (await c?.match(k))?.text();
      if (!d) { d = await send(url('photos/' + v.ph), {}); if (d) await c?.put(k, new Response(d)) } if (/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(d)) { const o = IA.sort(d); META[v.ph] = o.m || vus[v.ph]; PIX[v.ph] = o.m ? o.pic : await IA.repare(o.pic).catch(() => o.pic); got = 1 } } catch { busy.delete(v.ph) } }
    if (got) { refresh(); if (cur && !cur.g && cur.v.neuf && byId[cur.v.id] && !F.contains(document.activeElement?.closest('input'))) open(byId[cur.v.id]) } };
  // historique d'une fiche
  const J = $('histo'), what = e => e.x ? (e.neuf || !e.nom ? 'Retiré' : 'Valeurs d’origine') : `Conseillé ${f(num(e.c))}`;
  const history = async id => {
    const nom = byId[id]?.nom || clean(E.all[id]?.nom) || id; J.innerHTML = `<div class="ef"><h2 id="hn">${nom}</h2><p class="note">Chargement de l’historique…</p></div>`; if (!J.open) J.showModal();
    let rows; try { rows = Object.values(await send(url('histo/' + key(id)), {}) || {}).sort((a, b) => b.u - a.u).slice(0, 40) } catch { rows = null }
    J.innerHTML = `<div class="ef"><h2 id="hn">${nom}</h2>${rows ? `<ul class="hl">${rows.map((e, i) => `<li><span><b>${e.x ? ORIGID[id] ? 'Valeurs d’origine' : 'Véhicule supprimé' : what(e)}</b><small>${clean(e.par)}, ${day(num(e.u))}</small></span>${i ? `<button class="ghost" data-i="${i}">Remettre</button>` : '<small>En cours</small>'}</li>`).join('')}</ul>${ORIGID[id] && !rows[0]?.x ? '<button class="ghost" data-i="o">Remettre les valeurs d’origine</button>' : ''}` : `<p>${'Historique indisponible sans connexion.'}</p>`}<p class="err" id="h-err" role="alert"></p><button class="pri" data-i="x">Fermer</button></div>`;
    J.onclick = async e => { const b = e.target.closest('button'); if (e.target === J || b?.dataset.i === 'x') return J.close(); if (!b) return;
      if (!team.me) { J.close(); return join(() => history(id)) }
      const row = b.dataset.i === 'o' ? null : rows[+b.dataset.i]; b.disabled = true; const no = await share(id, row && !row.x ? row : null); if (no) { b.disabled = false; return $('h-err').textContent = no } J.close(); toast(`${nom} : changement fait pour tout le monde`) };
  };
  panel = () => {
    const L = Object.entries(E.all).sort((a, b) => num(b[1].u) - num(a[1].u)).slice(0, 12), old = Object.keys(L0.items).length; $('commun').hidden = false;
    $('commun').innerHTML = `<h2>Prix partagés</h2><p>Une correction faite ici est visible par tous ceux qui ont le site. Il faut le code d’équipe pour modifier. Ton pseudo apparaît à côté de tes changements.</p>
<p class="note">${team.live ? 'Prix à jour.' : 'Pas de connexion aux prix partagés : ce sont les derniers prix reçus sur cet appareil.'} ${team.me ? `Tu modifies sous le pseudo ${team.me}.` : ''}</p>
<div class="acts"><button class="${team.me ? 'ghost' : 'pri'}" data-join>${team.me ? 'Changer de pseudo' : 'Entrer le code d’équipe'}</button><button class="ghost" data-new>Ajouter un véhicule</button>${old ? `<button class="ghost" data-old>Partager mes ${old > 1 ? `${old} anciennes corrections` : 'anciennes corrections'}</button>` : ''}</div>
<h3>Derniers changements</h3>${L.length ? `<ul class="hl">${L.map(([id, e]) => `<li><span><b>${byId[id]?.nom || clean(e.nom) || id}</b><small>${e.x ? ORIGID[id] ? 'Valeurs d’origine' : 'Supprimé' : what(e)}, ${clean(e.par)}, ${day(num(e.u))}</small></span><button class="ghost" data-hist="${id}">Historique</button></li>`).join('')}</ul>` : '<p>Personne n’a encore modifié de prix.</p>'}`;
  };
  document.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('join' in d) join(); else if (d.hist) history(d.hist);
    else if ('old' in d) { if (!team.me) return join(); b.disabled = true; let n = 0, no = ''; for (const [id, it] of Object.entries(L0.items)) { if ((E.all[id]?.u || 0) > (it.u || 0)) { L0.drop(id); continue } no = await share(id, it); if (no) break; L0.drop(id); n++ } panel(); toast(no || `${pl(n, 'correction')} partagée${n > 1 ? 's' : ''}`) } });
  // prix en direct quand l'appli est ouverte
  const watch = () => { src?.close(); src = null; if (document.hidden) return; pull(); src = new EventSource(url('prix')); let first = true, w;
    for (const n of ['put', 'patch']) src.addEventListener(n, () => { if (first) return first = false; clearTimeout(w); w = setTimeout(pull, 150) }) };
  team.start = () => { panel(); watch(); document.addEventListener('visibilitychange', watch); addEventListener('online', watch) };
}
const say = t => { $('g-sync').textContent = t };
const connect = async () => {
  const here = 'Ton garage est enregistré sur cet appareil seulement.', edit = on => document.body.classList.toggle('may', on);
  if (!window.claude?.use) { edit(true); return say(here) }
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]).catch(() => []);
  if (!db) { edit(true); return say(here) }
  const [id, boss] = await Promise.all([user?.id(), user?.canEdit?.()]); edit(!!boss);
  E.attach(db.collection('fiches'), !!boss);
  if (!id) return say(here);
  H.attach(db.collection('data/users/' + id + '/listes/favoris'), true);
  G.attach(db.collection('data/users/' + id), true, ok => say(ok === 1 ? 'Ton garage est enregistré dans ton compte : tu le retrouves sur tous tes appareils.' : ok === 0 ? here : 'L’enregistrement dans ton compte a échoué. Ton garage reste sur cet appareil.'));
};

/* ---------- barèmes ---------- */
$('ptab').innerHTML = Object.entries(P).map(([k, a]) => `<tr><th scope="row"><b class="chip" style="${col(k)}">${a[0]}</b></th>${a.slice(1, 4).map(n => `<td>+${f(n)}</td>`).join('')}</tr>`).join('');
$('wait').innerHTML = Object.entries(WAIT).map(([k, n]) => `<div class="m" style="${col(k)}"><span>${R[k]}</span><i style="width:${n / 7 * 100}%;min-width:max-content">${pl(n, 'jour')}</i></div>`).join('');
const rules = () => { $('mult').innerHTML = Object.keys(R).reverse().map(r => { const n = {}; cars.filter(v => v.r === r).forEach(v => { const m = v.max / v.min; n[m] = (n[m] || 0) + 1 }); const e = Object.entries(n).sort((a, b) => b[1] - a[1]);
  return `<div class="m" style="${col(r)}"><span>${R[r]}</span><i style="width:${Math.max(...e.map(x => +x[0])) / 20 * 100}%;min-width:max-content">× ${e.map(([m]) => m).join(' ou ')}</i></div>` }).join('');
  const vx = cars.filter(v => v.vieux).map(v => v.nom); $('vieux').textContent = vx.length ? `À revérifier en premier, car relevés avant mars 2026 : ${vx.length > 1 ? `${vx.slice(0, -1).join(', ')} et ${vx.at(-1)}` : vx[0]}.` : '';
  $$('.nb').forEach(e => e.textContent = cars.length) };

/* ---------- navigation ---------- */
// adresse -> page ; « offre » et « budget » partagent la page Acheter, « bilan » celle du garage
const PAGE = {catalogue:'catalogue', offre:'acheter', budget:'acheter', comparer:'comparer', garage:'garage', bilan:'garage', baremes:'baremes'}; let view = 'catalogue', base = 'catalogue', scroll = 0;
const go = (h, swap) => { if (location.hash === '#' + h) route(); else if (swap) location.replace('#' + h); else location.hash = h };
const route = () => {
  const h = location.hash.slice(1), v = bySlug[h];
  if (v) { if (cur?.v !== v || cur.g) open(v); return }
  if (F.open && !cur?.g) F.close();
  const was = base; base = PAGE[h] ? h : 'catalogue'; const to = PAGE[base], old = view; if (to !== old) TO.className = ''; if (old === 'catalogue' && to !== old) scroll = scrollY; view = to;
  new Set(Object.values(PAGE)).forEach(n => { $('v-' + n).hidden = n !== to }); ['offre','budget','garage','bilan'].forEach(n => { $('s-' + n).hidden = n !== base });
  $$('.sub button').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === base)); $$('#nav a').forEach(a => a.dataset.v === to ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (to === 'comparer') cmp(); if (to === 'garage') garage();
  if (base === 'offre') offer(); if (base === 'budget') budget();
  if (base !== was) scrollTo(0, to === 'catalogue' ? scroll : 0);
};
addEventListener('hashchange', route);
document.addEventListener('click', e => { const c = e.target.closest('[data-cmp]'), o = e.target.closest('[data-open]'), g = e.target.closest('[data-go]');
  if (c) { e.preventDefault(); toggleCmp(c.dataset.cmp) } else if (o) go(slug(byId[o.dataset.open])); else if (g) go(g.dataset.go) });
document.addEventListener('keydown', e => { if (e.key === '/' && !e.target.matches('input,textarea,select') && !F.open && view === 'catalogue') { e.preventDefault(); $('q').focus() } if (e.key === 'Escape' && $('filt').classList.contains('on')) sheet(false) });

// le compte à rebours avance tout seul
setInterval(() => { if (view === 'garage' && !cur && !$('gar').contains(document.activeElement)) garage(); else if (cur?.g) $$('#d-wait span')[0].innerHTML = waitTxt(C()).replace('<br>', ', '); strip() }, 3e4);
if (!S.v3) { S.v3 = 1; if (innerWidth < 761) S.view = 'l'; save() }
S.of = {...D0.of, ...S.of}; S.bu = {...D0.bu, ...S.bu}; $('bu-b').value = S.bu.b; $('bu-k').value = S.bu.k; $('bu-n').checked = S.bu.n;
const look = t => { document.documentElement.dataset.theme = t; $$('meta[name=theme-color]').forEach(m => { m.content = t === 'dark' ? '#08080b' : '#ffffff'; m.removeAttribute('media') }); $$('#look button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)) };
look(S.look === 'light' ? 'light' : 'dark'); $('look').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.look = b.dataset.t; save(); look(S.look) } });
const refresh = () => { compose(); records(); brands(); names(); rules(); filters(); list(); cmp(); badges(); if (!$('gar').contains(document.activeElement)) garage(); if (base === 'offre') offer(); if (base === 'budget') budget() };
const depuis = location.hash === '#partage'; if (depuis) history.replaceState(null, '', location.pathname);
refresh(); route(); connect(); team.start?.(); if (depuis) partage();
$('nav').addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.dataset.v === view && !F.open) scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}) });
const hot = window.claude?.hot; hot?.snapshot?.(() => ({S, y: scrollY}));
hot?.ready?.(d => { if (d?.S) { S = {...S, ...d.S}; filters(); list(); badges(); if (view === 'comparer') cmp(); if (d.y && !F.open) scrollTo(0, d.y) } });
}
