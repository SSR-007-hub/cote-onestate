// lit une capture de l'écran de vente du jeu, entièrement sur l'appareil : la capture n'est envoyée nulle part
window.LIRE = (() => {
  const DIR = new URL('ocr/', document.currentScript.src).href; let W;
  const script = () => window.Tesseract ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = DIR + 'tesseract.min.js'; s.onload = ok; s.onerror = no; document.head.append(s) });
  const worker = () => W ??= script().then(() => Tesseract.createWorker('fra', 1, {workerPath:DIR + 'worker.min.js', corePath:DIR.slice(0, -1), langPath:DIR.slice(0, -1), workerBlobURL:false})).catch(e => { W = null; throw e });
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), {width:Math.round(w), height:Math.round(h)});
  // découpe un morceau, l'agrandit et le passe en noir sur blanc
  const cut = (im, x, y, w, h, k, lo = 70, hi = 200) => { const c = canvas(w * k, h * k), g = c.getContext('2d', {willReadFrequently:true}); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, w, h, 0, 0, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const v = 255 - Math.max(0, Math.min(255, (Math.max(p[i], p[i + 1], p[i + 2]) - lo) * 255 / (hi - lo))); p[i] = p[i + 1] = p[i + 2] = v } g.putImageData(d, 0, 0); return c };
  const words = d => (d.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines.map(l => l.words.map(w => ({t:w.text, p:plain(w.text), x:w.bbox.x0, y:w.bbox.y0, X:w.bbox.x1, Y:w.bbox.y1})))));
  const digits = s => +s.replace(/[OoQD]/g, '0').replace(/[lI|]/g, '1').replace(/\D/g, '') || 0;
  const RAR = {SECRETE:'secrete', LEGENDAIRE:'legendaire', EPIQUE:'epique', RARE:'rare', SINGULIERE:'singuliere'};
  const dist = (a, b) => { const d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let q = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, q + (a[i - 1] !== b[j - 1])); q = t } } return d[b.length] };
  const rarity = p => { p = p.replace(/[^A-Z]/g, ''); if (p.length < 4) return; let best, m = 3; for (const k in RAR) { const n = dist(p, k); if (n < m && n <= k.length * .34) { m = n; best = k } } return RAR[best] };
  // couleur de l'étiquette de rareté
  const badge = (im, x, y, w, h) => { const c = canvas(w, h), g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(im, x, y, w, h, 0, 0, c.width, c.height); const p = g.getImageData(0, 0, c.width, c.height).data, n = {}, at = {};
    for (let i = 0; i < p.length; i += 4) { const [r, v, b] = [p[i], p[i + 1], p[i + 2]], M = Math.max(r, v, b), m = Math.min(r, v, b); if (M < 90 || M - m < M * .45) continue; let H = M === r ? ((v - b) / (M - m) + 6) % 6 : M === v ? (b - r) / (M - m) + 2 : (r - v) / (M - m) + 4; H *= 60;
      const k = H < 15 || H > 340 ? 'secrete' : H < 55 ? 'legendaire' : H < 175 && H > 125 ? 'singuliere' : H > 195 && H < 245 ? 'rare' : H >= 245 && H < 300 ? 'epique' : 0; if (k) { n[k] = (n[k] || 0) + 1; const e = i / 4, a = at[k] ??= [new Int32Array(c.width), new Int32Array(c.height)]; a[0][e % c.width]++; a[1][e / c.width | 0]++ } }
    const e = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; if (!e || e[1] < w * h * .012) return; const [cx, cy] = at[e[0]], my = Math.max(...cy), ys = [...cy.keys()].filter(i => cy[i] > my * .5), hh = ys.at(-1) - ys[0] + 1, xs = [...cx.keys()].filter(i => cx[i] > hh * .4), bx = xs[0];
    // le mot à gauche de l'étiquette : TOP est jaune, ECO est vert
    let ye = 0, gr = 0; for (let y = ys[0]; y <= ys.at(-1); y++) for (let q = Math.max(0, bx - hh * 2.6 | 0); q < bx - 3; q++) { const i = (y * c.width + q) * 4, [r, v, b] = [p[i], p[i + 1], p[i + 2]], M = Math.max(r, v, b), m = Math.min(r, v, b); if (M < 80 || M - m < M * .3) continue; if (M === v && r < v * .8) gr++; else if (M === r && v > r * .6) ye++ }
    return {r:e[0], eco:gr > ye && gr > 8} };
  const read = async (T, c, o = {}, psm = '6') => { await T.setParameters({tessedit_pageseg_mode:psm, tessedit_char_whitelist:o.only || '', preserve_interword_spaces:'0'}); return (await T.recognize(c, {}, {text:true, blocks:!o.flat})).data };
  const lire = async (file, step = () => {}) => {
    let im = await createImageBitmap(file); step('Préparation du lecteur…'); const T = await worker(); step('Lecture de la capture…');
    const R = im.width, H = im.height, x0 = Math.round(R * .5), k = Math.min(2.4, 1500 / (R - x0));
    const L = words(await read(T, cut(im, x0, 0, R - x0, H, k), {}, '11')), A = L.flat().map(w => ({...w, x:w.x / k + x0, X:w.X / k + x0, y:w.y / k, Y:w.Y / k}));
    const find = (n, m = 2, f = () => true) => A.filter(w => f(w) && w.p.length > 3 && dist(w.p.replace(/[^A-Z]/g, ''), n) <= m).sort((a, b) => dist(a.p, n) - dist(b.p, n))[0];
    const vit = find('VITESSE'), pui = find('PUISSANCE'), acc = find('ACCELERATION', 3), man = find('MANIABILITE', 3), fre = find('FREINAGE'), con = find('CONSOMMATION', 3), head = find('VEHICULE', 2, w => w.y < H * .4), out = {};
    if (!(vit || acc || fre) || !(pui || man || con)) throw Error('ecran');
    const lx = (vit || acc || fre).x, rx = (pui || man || con).x, cw = rx - lx, rows = [vit?.y ?? pui?.y, acc?.y ?? man?.y, fre?.y ?? con?.y], rh = rows[1] && rows[0] ? rows[1] - rows[0] : rows[2] && rows[1] ? rows[2] - rows[1] : cw * .58;
    const top = rows[0] ?? (rows[1] ?? rows[2] - rh) - rh;
    // chiffres des statistiques, case par case
    for (const [n, c, r] of [['vit', 0, 0], ['pui', 1, 0], ['acc', 0, 1], ['man', 1, 1], ['fre', 0, 2]]) {
      const x = (c ? rx : lx) + cw * .24, y = (rows[r] ?? top + r * rh) + rh * .24, z = 60 / (rh * .5); let v = 0; const all = [];
      for (const [lo, hi] of [[90, 210], [60, 160], [120, 235]]) { v = digits((await read(T, cut(im, x, y, cw * .52, rh * .5, z, lo, hi), {only:'0123456789', flat:1}, '7')).text); if (v >= 1 && v < 2500) { if (all.includes(v)) { all.unshift(v); break } all.push(v) } }
      v = all.length > 2 && all[0] !== all.at(-1) ? all.sort((a, b) => String(b).length - String(a).length)[0] : all[0];
      if (v) out[n] = v;
    }
    // prix : « de MIN à MAX », puis le conseillé, qui vaut 3 fois le minimum
    const ven = A.filter(w => /^VENTE/.test(w.p.replace(/[^A-Z]/g, '')) && w.y > top + rh * 2), low = ven.sort((a, b) => b.y - a.y)[0]; let min = 0, max = 0, c = 0;
    const strip = async (y, h, lo, hi) => (await read(T, cut(im, lx - cw * .15, y, Math.min(R - lx + cw * .15, cw * 4.6), h, 48 / (cw * .11), lo, hi), {flat:1}, '6')).text.replace(/\n/g, ' ');
    const price = s => { const t = plain(s).split(/VENTE/).pop(), m = t.match(/D[EF]?\s*([\dOIL][\dOIL .,]*?)\s*[A4@]\s+([\dOIL][\dOIL .,]*)/); return m ? [digits(m[1]), digits(m[2])] : [0, 0] };
    const good = (a, b) => a && b && [4, 6, 8, 10, 14, 20].some(q => a * q === b);
    if (low) for (const [lo, hi] of [[60, 170], [90, 220], [40, 130]]) { const [a, b] = price(await strip(low.y - cw * .05, low.Y - low.y + cw * .1, lo, hi)); if (good(a, b)) { min = a; max = b; break } if (a && !min) { min = a; max = b } }
    const adv = find('CONSEILLE', 2); if (adv) for (const [lo, hi] of [[70, 200], [110, 230]]) { const s = plain(await strip(adv.y - cw * .05, cw * .34, lo, hi)).split(/CONSEI\w*/).pop().split(/FIX|PRI/)[0], v = digits((s.match(/\d[\d .,]*/) || [''])[0]); if (v) { c = v; if (c === min * 3) break } }
    if (good(min, max)) c = min * 3; else if (c && c % 3 === 0) { if (max && ![4, 6, 8, 10, 14, 20].some(q => c / 3 * q === max)) max = 0; min = c / 3 }
    if (c < 1000) c = 0;
    out.c = c || min * 3; out.mx = max; out.sure = good(min, max);
    // nom, rareté et catégorie : au-dessus des statistiques
    const u = cw, y1 = Math.max(0, top - u * .72), hx = lx - u * .1, B = {x:hx, y:y1, w:u * 2.3, h:top - y1 - u * .02}, z = 46 / (u * .085);
    const deja = [], KW = /^(VEHICULE|VENDRE|A|TOP|ECO|ECQ|NO|DE|SERIE|TOR|EGO)$/;
    for (const [lo, hi] of [[110, 230], [70, 180]]) for (const ps of ['6', '11']) {
      const g = words(await read(T, cut(im, B.x, B.y, B.w, B.h, z, lo, hi), {}, ps));
      for (const l of g) { const s = l.map(w => w.p).join(' '); if (/SERI|\d{7}/.test(s)) continue; if (/VEHIC|VENDR/.test(s)) continue;
        for (const w of l) { out.r ??= rarity(w.p); if (/^EC[OQ0]$/.test(w.p)) out.t = 1; if (/^T[O0][PR]$/.test(w.p)) out.t ??= 2 }
        const nm = l.filter(w => w.x > u * .28 * z && !KW.test(w.p) && !rarity(w.p)).map(w => w.t).join(' ').replace(/[^\p{L}\p{N} .\-]/gu, ' ').replace(/^[ .\-]+|[ .\-]+$/g, '').replace(/ +/g, ' '); if (nm.replace(/[^\p{L}\p{N}]/gu, '').length > 3 && /\p{Lu}{3}/u.test(nm)) deja.push(nm) }
    }
    out.noms = deja; const et = badge(im, lx + u * .1, y1, u * 1.25, top - y1 - u * .05); if (et) { out.r = et.r; if (et.eco) out.t = 1 }
    if (find('SUSP', 1) || A.some(w => /^SUSP/.test(w.p))) out.t = 3;
    out.t ??= 2; out.vides = A.filter(w => /^V[I1L]DE$/.test(w.p)).length;
    try { out.photo = await photo(im, lx - u * .1, top + rh * 3.4) } catch {}
    im.close?.(); return out;
  };
  // photo : la voiture claire sur le fond sombre, à gauche
  const photo = async (im, right, low) => {
    const top = im.height * .075, hh = Math.min(im.height * .9, low) - top, s = 700 / right, w = 700, h = Math.round(hh * s), c = canvas(w, h), g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(im, 0, top, right, hh, 0, 0, w, h);
    const p = g.getImageData(0, 0, w, h).data, lum = new Uint8Array(w * h); for (let i = 0; i < lum.length; i++) lum[i] = Math.max(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]);
    // plus grande tache claire, en cases de 5 pixels
    const q = 5, W2 = w / q | 0, H2 = h / q | 0, on = new Uint8Array(W2 * H2); for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { let n = 0; for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) n += lum[(y * q + j) * w + x * q + i] > 85; on[y * W2 + x] = n > 5 }
    let best = null; const seen = new Uint8Array(on.length);
    for (let i = 0; i < on.length; i++) if (on[i] && !seen[i]) { const st = [i]; seen[i] = 1; const b = {n:0, x:1e9, y:1e9, X:0, Y:0}; while (st.length) { const k = st.pop(), x = k % W2, y = k / W2 | 0; b.n++; b.x = Math.min(b.x, x); b.X = Math.max(b.X, x); b.y = Math.min(b.y, y); b.Y = Math.max(b.Y, y);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy, m = Y * W2 + X; if (X >= 0 && Y >= 0 && X < W2 && Y < H2 && on[m] && !seen[m]) { seen[m] = 1; st.push(m) } } } if (!best || b.n > best.n) best = b }
    if (!best || best.n < 150) return;
    const bw = (best.X - best.x + 1) * q / s, bh = (best.Y - best.y + 1) * q / s, cx = (best.x + best.X + 1) / 2 * q / s, cy = top + (best.y + best.Y + 1) / 2 * q / s, wide = Math.max(bw * 1.1, bh * 1.12 * 872 / 404), tall = wide * 404 / 872;
    const o = canvas(560, 260), t = o.getContext('2d', {willReadFrequently:true}); t.imageSmoothingQuality = 'high'; t.drawImage(im, cx - wide / 2, cy - tall / 2, wide, tall, 0, 0, 560, 260);
    cutout(o, t); let url = o.toDataURL('image/webp', .8); if (!url.startsWith('data:image/webp')) url = o.toDataURL('image/png'); return url.length < 260000 ? url : undefined;
  };
  // rend le fond transparent en partant des bords
  const cutout = (o, t) => {
    const w = o.width, h = o.height, d = t.getImageData(0, 0, w, h), p = d.data, N = w * h, l = new Float32Array(N); for (let i = 0; i < N; i++) l[i] = Math.max(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]);
    const edge = []; for (let x = 0; x < w; x++) edge.push(l[x], l[N - 1 - x]); for (let y = 0; y < h; y++) edge.push(l[y * w], l[y * w + w - 1]); edge.sort((a, b) => a - b); const lim = Math.min(48, edge[edge.length * .9 | 0] + 9);
    const bg = new Uint8Array(N), st = []; const add = i => { if (!bg[i] && l[i] <= lim) { bg[i] = 1; st.push(i) } }; for (let x = 0; x < w; x++) { add(x); add(N - 1 - x) } for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1) }
    while (st.length) { const i = st.pop(), x = i % w; if (x) add(i - 1); if (x < w - 1) add(i + 1); if (i >= w) add(i - w); if (i < N - w) add(i + w) }
    // referme les petites entrées (pneus, bas de caisse), puis adoucit le bord
    const blur = (a, r) => { for (const [n, m, sx, sy] of [[h, w, 1, w], [w, h, w, 1]]) for (let j = 0; j < n; j++) { let s = 0; const line = new Float32Array(m); for (let i = -r; i <= r; i++) s += a[j * sy + Math.max(0, Math.min(m - 1, i)) * sx]; for (let i = 0; i < m; i++) { line[i] = s / (2 * r + 1); s += a[j * sy + Math.min(m - 1, i + r + 1) * sx] - a[j * sy + Math.max(0, i - r) * sx] } for (let i = 0; i < m; i++) a[j * sy + i * sx] = line[i] } return a };
    let f = Float32Array.from(bg, v => 1 - v); f = blur(f, 7).map(v => v > .2 ? 1 : 0); f = blur(f, 7).map(v => v > .8 ? 1 : 0); for (let i = 0; i < N; i++) f[i] = Math.max(f[i], 1 - bg[i]); f = blur(f, 2).map(v => v > .5 ? 1 : 0);
    const id = new Int32Array(N); let big = 0, bn = 0, c = 0; for (let i = 0; i < N; i++) if (f[i] && !id[i]) { c++; const q = [i]; id[i] = c; let n = 0; while (q.length) { const k = q.pop(), x = k % w; n++; for (const m of [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (m >= 0 && m < N && f[m] && !id[m]) { id[m] = c; q.push(m) } } if (n > bn) { bn = n; big = c } }
    for (let i = 0; i < N; i++) f[i] = id[i] === big ? 1 : 0;
    const bot = new Int32Array(w).fill(-1), T0 = new Int32Array(w).fill(-1); for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (f[y * w + x]) { if (T0[x] < 0) T0[x] = y; bot[x] = y }
    for (let x = 0; x < w; x++) for (let y = T0[x]; y >= 0 && y < bot[x]; y++) f[y * w + x] = 1; // passages de roue
    const hull = []; for (let x = 0; x < w; x++) if (bot[x] >= 0) { while (hull.length > 1) { const [a, b] = [hull.at(-2), hull.at(-1)]; if ((b[1] - a[1]) * (x - a[0]) <= (bot[x] - a[1]) * (b[0] - a[0])) hull.pop(); else break } hull.push([x, bot[x]]) }
    const sh = new Float32Array(N); for (let k = 1; k < hull.length; k++) { const [a, b] = [hull[k - 1], hull[k]]; for (let x = a[0]; x <= b[0]; x++) { const Y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); for (let y = Math.max(0, bot[x] - 6); y <= Y + 2 && y < h; y++) sh[y * w + x] = .78 } } blur(sh, 2); blur(f, 1);
    for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) p[i * 4 + j] = Math.max(0, Math.min(255, (p[i * 4 + j] - 20) * 1.09)); const A = Math.max(0, Math.min(1, (f[i] - .25) * 1.5)), Z = A + sh[i] * (1 - A); for (let j = 0; j < 3; j++) p[i * 4 + j] = Z ? p[i * 4 + j] * A / Z : 0; p[i * 4 + 3] = Z * 255 } t.putImageData(d, 0, 0);
  };
  return {lire, stop: async () => { const w = await W?.catch(() => {}); W = null; w?.terminate() }};
})();
