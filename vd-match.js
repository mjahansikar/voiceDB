/* Voice Dashboard — sound-alike matcher.
   Speech engines mishear names ("Zubair" -> "Jubair", "Mohammed" -> "Muhammad", "الزبير", "ज़ुबैर").
   This turns every word into a sound key that ignores those differences, then matches what was heard
   against every value in the file. When two values fit equally well it asks instead of guessing,
   and it remembers the user's choice for next time. */
(function (G) {
  const AR = { 'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 't', 'ج': 'j', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'u', 'ي': 'i', 'ى': 'a', 'ة': 'a', 'ء': '', 'ئ': 'i', 'ؤ': 'u', 'ـ': '', 'پ': 'p', 'چ': 'ch', 'گ': 'g', 'ک': 'k', 'ی': 'i' };
  const DC = { 'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n', 'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h', 'क़': 'q', 'ख़': 'kh', 'ग़': 'g', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f' };
  const DV = { 'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o', 'ऋ': 'ri' };
  const DM = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ृ': 'ri', 'ॅ': 'e' };
  /* any script to rough Latin letters */
  function latin(s) {
    s = String(s == null ? '' : s).normalize('NFC').toLowerCase();
    let o = '';
    const a = [...s];
    for (let i = 0; i < a.length; i++) {
      const c = a[i], n = a[i + 1];
      if (AR[c] !== undefined) { o += AR[c]; continue }
      if (/[ً-ٰٟ]/.test(c)) continue;
      if (DC[c] !== undefined) { o += DC[c]; if (n === '्' || n === '़') { i++; if (a[i + 1] === '्') i++ } else if (DM[n]) { o += DM[n]; i++ } else if (n && (DC[n] !== undefined || DV[n])) o += 'a'; continue }
      if (DV[c]) { o += DV[c]; continue }
      if (DM[c]) { o += DM[c]; continue }
      if (c === 'ं' || c === 'ँ') { o += 'n'; continue }
      if (/[ऀ-ॿ]/.test(c)) continue;
      o += c;
    }
    return o.normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  /* words that carry no sound of the name itself */
  const FILLER = new Set(['al', 'el', 'ul', 'il', 'the', 'llc', 'l.l.c', 'co', 'company', 'est', 'establishment', 'fze', 'fzc', 'fzco', 'ltd', 'limited', 'pvt', 'inc', 'and', '&', 'bin', 'ibn', 'bint', 'mr', 'mrs', 'ms', 'dr', 'sh', 'shk', 'sheikh', 'shaikh']);
  const ASK = new Set(('did do does done we our us you your i my me spend spent spending paid pay pays cost costs much many how what which when where why show give tell total totals sum overall '
    + 'kitna kitni kitne kitana kitani hua hui hue tha thi the kharch kharcha kharche kharchaa kharach ka ki ke ko men mein mai main par pe se aur hai hain kya kaun kab kahan sabse jyada zyada kam '
    + 'batao bataiye dikhao dikhaiye chahiye wala wali wale kul jod totala tatal hissa hisa percent percentage pratishat pratisat share parasenta parsenta '
    + 'mujhe mujh muje mujhko hame hamein humko mera meri mere apna apni thik theek thika karni karna karo karke karani karana kar chahiye chahie kaisa kaisi kaise raha rahi rahe sakte sakta sakti hoga hogi please plz okay haan nahi nahin kyun kyon abhi bas sirf jara zara thoda kuch sab saare yaar bhai').split(' '));
  /* sound key: letters that people and speech engines swap are folded together */
  function key(w) {
    let s = latin(w).replace(/[^a-z0-9]/g, '');
    if (!s) return '';
    if (/^\d+$/.test(s)) return s;
    s = s.replace(/^al(?=[bcdfghjklmnpqrstvwxyz][a-z]{2,})/, '');
    s = s.replace(/ph/g, 'f').replace(/kh/g, 'k').replace(/gh/g, 'g').replace(/sh/g, 's').replace(/ch/g, 's').replace(/th/g, 't').replace(/dh/g, 'd').replace(/bh/g, 'b').replace(/jh/g, 'j').replace(/ck/g, 'k')
      .replace(/q/g, 'k').replace(/c/g, 'k').replace(/x/g, 'ks').replace(/w/g, 'v').replace(/z/g, 'j').replace(/y/g, 'i').replace(/h/g, '');
    s = s.replace(/[aeiou]+/g, 'a').replace(/(.)\1+/g, '$1');
    return s;
  }
  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let p = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c }
    return p[n];
  }
  /* how alike two sound keys are, 0..1; short keys must match exactly */
  function sim(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const L = Math.max(a.length, b.length);
    if (Math.min(a.length, b.length) < 3) return 0;
    const d = lev(a, b);
    let s = 1 - d / L;
    /* speech often drops or adds the last sound: "jubai" for "jubair" */
    const sh = a.length < b.length ? a : b, lg = a.length < b.length ? b : a;
    if (sh.length >= 4 && lg.length - sh.length === 1 && lg.startsWith(sh)) s = Math.max(s, .86);
    if (L <= 4) return d <= 1 && a[0] === b[0] ? Math.max(s, .75) : 0;
    return s;
  }
  const words = s => latin(s).split(/[^a-z0-9]+/).filter(Boolean);
  const isAr = s => /[\u0600-\u06ff]/.test(String(s));
  /* consonants only: Arabic writing has no short vowels, so compare without them */
  const skel = k => /^\d+$/.test(k) ? k : k.replace(/a/g, '').replace(/(.)\1+/g, '$1');
  function ssim(a, b) { const x = skel(a), y = skel(b); if (!x || !y) return 0; if (x === y) return x.length >= 2 ? .88 : 0; return x.length >= 3 && y.length >= 3 ? sim(x, y) * .92 : 0 }
  const sig = w => !FILLER.has(w);
  /* index every distinct text value of the table */
  function index(rows, cols, types) {
    const ent = [], seen = new Set();
    for (const c of cols) {
      if (types && (types[c] === 'num' || types[c] === 'date')) continue;
      for (const r of rows) {
        const v = r[c];
        if (v === '' || v == null || v instanceof Date || typeof v === 'number') continue;
        const val = String(v), id = c + '\u0001' + val;
        if (seen.has(id)) continue; seen.add(id);
        const ws = words(val).filter(sig).map(key).filter(Boolean);
        if (!ws.length) continue;
        ent.push({ col: c, val, full: ws.join(''), ws, ar: isAr(val), rw: new Set(words(val)) });
        if (ent.length >= 30000) return { ent, cols };
      }
    }
    return { ent, cols };
  }
  const ALIAS_KEY = 'vd_alias';
  function aliases() { try { return JSON.parse(localStorage.getItem(ALIAS_KEY) || '{}') } catch (e) { return {} } }
  const hkey = t => words(t).filter(sig).map(key).filter(Boolean).join('');
  function remember(heard, col, val) { try { const a = aliases(); const k = hkey(heard); if (k.length < 3) return; a[k] = { col, val }; const ks = Object.keys(a); if (ks.length > 500) delete a[ks[0]]; localStorage.setItem(ALIAS_KEY, JSON.stringify(a)) } catch (e) { } }
  /* score one heard phrase against one value */
  function scoreEnt(hk, hws, e, har) {
    let s = sim(hk, e.full);
    if (har || e.ar) {
      s = Math.max(s, ssim(hk, e.full));
      if (hws.length === 1) for (const w of e.ws) s = Math.max(s, ssim(hk, w) * (e.ws.length > 1 ? .95 : 1));
      else for (let i = 0; i + hws.length <= e.ws.length; i++) s = Math.max(s, ssim(hk, e.ws.slice(i, i + hws.length).join('')));
    }
    if (hws.length === 1) { for (const w of e.ws) s = Math.max(s, sim(hk, w) * (e.ws.length > 1 ? .99 : 1)) }
    else if (e.ws.length > hws.length) {
      for (let i = 0; i + hws.length <= e.ws.length; i++) s = Math.max(s, sim(hk, e.ws.slice(i, i + hws.length).join('')) * .98);
    }
    /* several words in any order: "electricity office" fits "Electricity & Water Chrgs [Office]" */
    if (hws.length > 1 && e.ws.length >= hws.length) {
      let t = 0, ok = true;
      for (const h of hws) { let b = 0; for (const w of e.ws) b = Math.max(b, sim(h, w)); if (b < .8) { ok = false; break } t += b }
      if (ok) s = Math.max(s, t / hws.length * .97);
    }
    return s;
  }
  /* find values that sound like a part of what was heard.
     opts.skip: words that are commands or column names; opts.min: lowest score to accept */
  function find(text, idx, opts) {
    opts = opts || {};
    const min = opts.min || .78, skip = opts.skip || new Set(), al = aliases();
    if (!idx || !idx.ent.length) return { best: null, amb: null, list: [] };
    const raw = String(text).split(/\s+/).filter(Boolean);
    const toks = raw.map((t, ri) => ({ raw: t, ri, w: words(t).filter(w => sig(w) && !ASK.has(w)) })).filter(t => t.w.length);
    const found = [];
    for (let l = Math.min(4, toks.length); l >= 1; l--) {
      for (let i = 0; i + l <= toks.length; i++) {
        const part = toks.slice(i, i + l);
        const plain = part.map(t => t.w.join(' ')).join(' ');
        if (l === 1 && skip.has(plain)) continue;
        if (part.every(t => t.w.every(w => skip.has(w)))) continue;
        /* a phrase starting or ending with a command word is covered by a shorter one */
        if (l > 1 && (part[0].w.every(w => skip.has(w)) || part[l - 1].w.every(w => skip.has(w)))) continue;
        const hws = [].concat(...part.map(t => t.w.map(key))).filter(Boolean), hk = hws.join('');
        if (hk.length < 3) continue;
        const heardRaw = raw.slice(part[0].ri, part[l - 1].ri + 1).join(' '), har = isAr(heardRaw);
        const a = al[hk];
        if (a) { const e = idx.ent.find(x => x.val === a.val && x.col === a.col); if (e) { found.push({ col: e.col, val: e.val, score: 1.01, heard: plain, heardRaw, i, l, learned: true }); continue } }
        const shortW = l === 1 && part[0].w.length === 1 && part[0].w[0].length <= 3 && !isAr(part[0].raw) ? part[0].w[0] : null;
        for (const e of idx.ent) {
          if (opts.exclude && opts.exclude.has(e.col)) continue;
          if (shortW && !e.rw.has(shortW)) continue;
          const s = scoreEnt(hk, hws, e, har);
          if (s >= (opts.loose ? .6 : min)) found.push({ col: e.col, val: e.val, score: s, heard: plain, heardRaw, i, l });
        }
      }
    }
    /* a word that fits many different values ("rental", "expenses", "tower") is a common word, not a name: ignore it */
    { const per = new Map(); for (const f of found) { if (f.score < min || f.learned) continue; const k = f.i + ':' + f.l; if (!per.has(k)) per.set(k, new Set()); per.get(k).add(f.col + '\u0001' + f.val) }
      const gen = new Set([...per].filter(([k, v]) => v.size > (+k.split(':')[1] === 1 ? 3 : 4)).map(([k]) => k));
      if (gen.size) for (let n = found.length - 1; n >= 0; n--) { const f = found[n]; if (!f.learned && gen.has(f.i + ':' + f.l) && f.score < 1) found.splice(n, 1) } }
    const dedupe = arr => { const out = [], ids = new Set(); for (const f of arr) { const id = f.col + '\u0001' + f.val; if (!ids.has(id)) { ids.add(id); out.push(f) } } return out };
    found.sort((a, b) => b.score - a.score || b.l - a.l || a.val.length - b.val.length);
    const list = dedupe(found);
    /* the longest phrase that names something wins: "barka tower" beats the bare word "tower" */
    const strong = dedupe(found.filter(f => f.score >= min).sort((a, b) => b.l - a.l || b.score - a.score));
    if (!strong.length) return { best: null, amb: null, list };
    /* tie-break: the value that shares more of the user's actual words wins ("direct expenses" -> Direct Expenses, not Direct Income) */
    const qw = new Set(words(text)), ov = f => { const e = idx.ent.find(x => x.col === f.col && x.val === f.val); let n = 0; if (e) e.rw.forEach(w => { if (qw.has(w)) n++ }); return n };
    { const same = strong.filter(f => f.i === strong[0].i && f.l === strong[0].l && f.score >= strong[0].score - .04);
      if (same.length > 1) { const o = same.map(ov), mx = Math.max(...o); if (o.filter(x => x === mx).length === 1 || new Set(same.filter((f, k) => o[k] === mx).map(f => f.val.toLowerCase())).size === 1) { const w = same[o.indexOf(mx)]; strong.splice(strong.indexOf(w), 1); strong.unshift(w); for (const f of same) if (f !== w && f.val.toLowerCase() !== w.val.toLowerCase()) f.score = Math.min(f.score, w.score - .05) } } }
    const top = strong[0];
    /* other different values that fit the same words almost as well: ask, don't guess */
    const rivals = strong.filter(f => f !== top && f.score >= top.score - .04 && f.i === top.i && f.l === top.l && f.val.toLowerCase() !== top.val.toLowerCase());
    const uniq = arr => arr.filter((f, k) => arr.findIndex(g => g.val.toLowerCase() === f.val.toLowerCase()) === k);
    if (rivals.length && !top.learned && top.score < 1) return { best: null, amb: uniq([top, ...rivals]).slice(0, 6), list };
    if (rivals.length && top.score === 1 && rivals.some(r => r.score === 1) && !top.learned) return { best: null, amb: [top, ...rivals.filter(r => r.score === 1)].slice(0, 6), list };
    return { best: top, amb: null, list };
  }
  /* best value inside one column for a value the AI gave that is not in the data */
  function snap(v, col, idx, min) {
    if (!idx) return null;
    const hws = words(v).filter(sig).map(key).filter(Boolean), hk = hws.join('');
    if (hk.length < 3) return null;
    let best = null;
    for (const e of idx.ent) { if (e.col !== col) continue; const s = scoreEnt(hk, hws, e, isAr(v)); if (!best || s > best.score) best = { val: e.val, score: s } }
    return best && best.score >= (min || .75) ? best : null;
  }
  /* among several transcripts the speech engine offered, the one that names something in the data */
  function pick(list, idx, skip) {
    let best = null;
    list.forEach((t, k) => { const r = find(t, idx, { skip }); const s = r.best ? r.best.score : r.amb ? r.amb[0].score - .01 : 0; if (!best || s > best.s + (k ? .05 : 0)) best = { t, s, k } });
    return best ? best.t : list[0];
  }
  G.VDM = { latin, key, hkey, sim, index, find, snap, pick, remember, aliases };
})(typeof window !== 'undefined' ? window : globalThis);
