// Marking rules. Pure functions with no page access, so they can be tested on their own.
export const SKILLS = {
  read: 'Reading scales', tech: 'Technique and set-up', time: 'Timing', table: 'Tables and headings', prec: 'Precision and significant figures', calc: 'Calculations',
  graph: 'Plotting graphs', line: 'Best-fit lines', grad: 'Gradients and intercepts', unit: 'Units and constants', unc: 'Uncertainty', concl: 'Conclusions', lim: 'Limitations', imp: 'Improvements', plan: 'Planning'
};
const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9, '⁻': '-' };
export const norm = s => String(s ?? '').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, c => SUP[c]).replace(/[−–—]/g, '-').replace(/Ω|Ω|ohms?/gi, 'ohm').replace(/[\s^·*.()]/g, '').replace(/℃|°C|degC|°/g, 'C').replace(/seconds?|secs?$/i, 's').replace(/metres?|meters?/i, 'm').replace(/amps?|amperes?/i, 'A').replace(/volts?/i, 'V').replace(/newtons?/i, 'N').replace(/degrees?/i, 'C');
export const num = s => { const t = String(s ?? '').replace(/[−–]/g, '-').replace(/,/g, '.').replace(/\s|×/g, m => m == '×' ? 'x' : '').replace(/x10\^?(-?\d+)/i, 'e$1'); return t === '' || isNaN(+t) ? NaN : +t; };
const bare = s => String(s ?? '').replace(/[−–-]/g, '').replace(',', '.').replace(/(e|x|×).*$/i, '').trim();
export const dp = s => { const m = bare(s).split('.'); return m[1] ? m[1].length : 0; };
export const sf = s => bare(s).replace('.', '').replace(/^0+/, '').length;
export const U = {
  len: { cm: 1, m: 100, mm: .1 }, s: { s: 1 }, s2: { s2: 1 }, A: { A: 1, mA: .001 }, V: { V: 1, mV: .001 }, N: { N: 1 }, g: { g: 1, kg: 1000 }, C: { C: 1 }, none: null,
  per(a, b) { const o = {}; for (const i in a) for (const j in b) { const q = j.match(/^(\D+)(\d?)$/), e = q[2] || 1; o[`${i}${q[1]}-${e}`] = o[`${i}/${j}`] = a[i] / b[j]; } return o; }
};
export const unitF = (map, s) => { const n = norm(s); return map && Object.hasOwn(map, n) ? map[n] : null; };
/** Is a heading or axis label in the accepted "quantity / unit" form? */
export function heading(col, s) {
  s = String(s ?? '').trim(); if (!s) return { ok: false, f: 1, why: 'blank' };
  if (!col.units) return /\/\s*[a-z]{1,2}$/i.test(s) && !col.q.test(norm(s)) ? { ok: false, f: 1, why: 'has a unit, but this quantity has none' } : { ok: col.q.test(norm(s)), f: 1, why: 'does not name the quantity' };
  const cut = []; for (let i = 1; i < s.length; i++) if ('/('.includes(s[i])) cut.push([s.slice(0, i), s.slice(i + 1).replace(/\)\s*$/, '')]); const m = s.match(/^(.*?)\s+in\s+(.*)$/i); if (m) cut.push([m[1], m[2]]);
  let unit = null; for (const [a, b] of cut) { const f = unitF(col.units, b); if (f != null) { unit = f; if (col.q.test(norm(a))) return { ok: true, f }; } }
  return { ok: false, f: unit ?? 1, why: unit != null ? 'does not name the quantity clearly' : 'needs the quantity, a slash, then the unit' };
}
const near = (a, b, rel, abs = 0) => isFinite(a) && isFinite(b) && Math.abs(a - b) <= Math.max(Math.abs(b) * rel, abs);
const fmt = (x, n = 3) => isFinite(x) ? String(+(+x).toPrecision(n)) : 'nothing';
export { near, fmt };
const mk = (ok, sk, t, fb) => ({ ok: !!ok, sk, t, fb });
export { mk };

/* ---- table ---- */
export function tableInfo(T, A) {
  const h = {}, tab = A.table || { head: {}, rows: [] }; T.cols.forEach(c => h[c.k] = c.fixed ? { ok: true, f: 1 } : heading(c, tab.head[c.k]));
  const rows = tab.rows.map(r => { const o = { raw: r }; T.cols.forEach(c => o[c.k] = num(r[c.k]) * h[c.k].f); return o; }).filter(o => T.cols.filter(c => c.raw && !c.opt).every(c => isFinite(o[c.k])));
  return { h, rows };
}
export function markTable(T, A, E) {
  const { h, rows } = tableInfo(T, A), out = [], x = T.x, y = T.y, uniq = [];
  let why = '';
  for (const r of rows) {
    if (uniq.some(q => near(q[x], r[x], .004))) { why = why || 'Two rows use the same setting. Each row needs a different value.'; continue; }
    const t = T.truth(r, E.p, A), ok = near(r[y], t, T.rel ?? .04, T.abs ?? 0), s = !T.seen || E.seen.some(v => Math.abs(v - r[x]) <= T.seen);
    if (ok && s) uniq.push(r); else why = why || (!s ? `The row with ${T.xn} = ${fmt(r[x])} was not set up on the bench, or the ${T.xn} reading is out. Check it at eye level.` : `At ${T.xn} = ${fmt(r[x])} your ${T.yn} is ${fmt(r[y])}, but this apparatus should give about ${fmt(t)}. ${T.slip || 'Repeat that reading.'}`);
  }
  const need = T.n, top = T.rowMarks ?? 4;
  for (let i = 0; i < top; i++) { const q = need - top + 1 + i; out.push(mk(uniq.length >= q, i == top - 1 ? 'read' : 'tech', `At least ${q} good sets of readings`, uniq.length >= q ? `${uniq.length} sets match the apparatus.` : (why || `You have ${uniq.length} usable ${uniq.length == 1 ? 'set' : 'sets'}. Fill in more rows.`))); }
  const xs = uniq.map(r => r[x]), lo = Math.min(...xs), hi = Math.max(...xs);
  if (T.range) out.push(mk(xs.length > 1 && lo <= T.range[0] && hi >= T.range[1], 'tech', 'Uses a wide range', xs.length > 1 ? `Your ${T.xn} runs from ${fmt(lo)} to ${fmt(hi)} ${T.xu}. Full credit needs readings at or below ${T.range[0]} and at or above ${T.range[1]} ${T.xu}.` : 'No range to judge yet.'));
  if (T.heads !== false) { const bad = T.cols.find(c => !h[c.k].ok); out.push(mk(!bad, 'table', 'Column headings', bad ? `The heading for ${bad.hint} ${h[bad.k].why}. Write it like "${bad.eg}".` : 'Every heading has a quantity and, where needed, a unit.')); }
  const badp = T.cols.filter(c => c.raw && c.dp && !c.opt).map(c => { const u = Object.entries(c.units || {}).find(e => e[1] == h[c.k].f)?.[0], al = c.dp[u]; const d = rows.map(r => dp(r.raw[c.k])); return !al || !d.length ? null : d.some(v => v != d[0]) ? `Readings of ${c.hint} do not all have the same number of decimal places.` : !al.includes(d[0]) ? `Readings of ${c.hint} in ${u} should have ${al.join(' or ')} decimal place${al.join() == '1' ? '' : 's'}, to match the instrument.` : null; }).filter(Boolean);
  const both = T.cols.some(c => c.calc) && T.range && top == 4 && T.prec !== false && T.sf !== false, pr = both ? null : 1;
  if (T.prec !== false && pr) out.push(mk(rows.length >= 3 && !badp.length, 'prec', 'Raw readings match the instrument', badp[0] || (rows.length < 3 ? 'Not enough readings to judge.' : 'Consistent, and right for the instrument.')));
  const calc = T.cols.filter(c => c.calc);
  if (calc.length) {
    let e1 = '', e2 = ''; for (const r of rows) for (const c of calc) { const w = c.calc(r, A, E.p), v = r[c.k], raw = r.raw[c.k]; if (!e1 && !near(v, w, .012, .6 * 10 ** -dp(raw) * h[c.k].f)) e1 = `With ${T.xn} = ${fmt(r[x])}, ${c.hint} should be ${fmt(w / h[c.k].f)} but you have ${raw || 'nothing'}.`; if (!e2 && isFinite(v)) { const n = c.sf || (m => [m, m + 1])(Math.min(...c.from.map(k => sf(r.raw[k])))); if (sf(raw) < n[0] || sf(raw) > n[1]) e2 = `${raw} has ${sf(raw)} significant figure${sf(raw) == 1 ? '' : 's'}. Use ${n[0] == n[1] ? n[0] : n[0] + ' or ' + n[1]}, because your raw data has ${n[0]}.`; } }
    out.push(mk(rows.length >= 3 && !e1, 'calc', 'Calculated values correct', e1 || (rows.length < 3 ? 'Not enough rows to check.' : 'All calculated values agree with your raw data.')));
    if (T.sf !== false) out.push(mk(rows.length >= 3 && !e1 && !e2 && !(both && badp.length), 'prec', both ? 'Decimal places and significant figures' : 'Significant figures in calculated values', (both && badp[0]) || e2 || e1 || (rows.length < 3 ? 'Not enough rows to check.' : 'Same number as the raw data, or one more.')));
  } else if (T.sf !== false && T.prec !== false) out.push(mk(rows.length >= T.n - 1, 'table', 'All readings recorded in one table', rows.length >= T.n - 1 ? 'Complete table.' : 'Fill in every row as you take the reading.'));
  return out;
}

/* ---- graph ---- */
export const NX = 8, NY = 10;
export const gx = (G, v) => (v - num(G.x0)) / num(G.xs), gy = (G, v) => (v - num(G.y0)) / num(G.ys);
export const ix = (G, u) => num(G.x0) + u * num(G.xs), iy = (G, u) => num(G.y0) + u * num(G.ys);
const nice = s => { const v = Math.abs(num(s)); if (!(v > 0)) return false; const m = v / 10 ** Math.floor(Math.log10(v) + 1e-9); return [1, 2, 2.5, 4, 5, 10].some(k => Math.abs(m - k) < 1e-6); };
export function lsq(p) { const n = p.length, sx = p.reduce((a, q) => a + q[0], 0) / n, sy = p.reduce((a, q) => a + q[1], 0) / n, m = p.reduce((a, q) => a + (q[0] - sx) * (q[1] - sy), 0) / p.reduce((a, q) => a + (q[0] - sx) ** 2, 0); return { m, c: sy - m * sx }; }
export function dataPts(T, g, A) { const { h, rows } = tableInfo(T, A); return rows.map(r => [r[g.x] / h[g.x].f, r[g.y] / h[g.y].f]).filter(p => p.every(isFinite)); }
export function markGraph(T, g, A) {
  const G = A.graph || {}, cx = T.cols.find(c => c.k == g.x), cy = T.cols.find(c => c.k == g.y), D = dataPts(T, g, A), out = [];
  const lx = heading(cx, G.xl), ly = heading(cy, G.yl), sx = D.map(p => gx(G, p[0])), sy = D.map(p => gy(G, p[1])), rx = Math.max(...sx) - Math.min(...sx), ry = Math.max(...sy) - Math.min(...sy);
  const inside = D.length > 1 && sx.every(v => v > -.05 && v < NX + .05) && sy.every(v => v > -.05 && v < NY + .05), sc = nice(G.xs) && nice(G.ys), half = rx >= NX / 2 - .05 && ry >= NY / 2 - .05;
  out.push(mk(lx.ok && ly.ok && sc && inside && half, 'graph', 'Axes and scales', !lx.ok ? `The x-axis label ${lx.why}. Write "${cx.eg}".` : !ly.ok ? `The y-axis label ${ly.why}. Write "${cy.eg}".` : !sc ? 'Each large square should be worth 1, 2 or 5, times any power of ten. Use 2.5 or 4 only if none of those fit.' : !inside ? 'Some of your data does not fit on the grid.' : !half ? `Your points should cover at least half the grid each way. They cover ${fmt(rx, 2)} of ${NX} squares across and ${fmt(ry, 2)} of ${NY} up. Try a false origin.` : 'Labelled, sensible and well spread.'));
  const P = (G.pts || []).map(p => [...p]), used = new Set(); let miss = null, off = 0;
  D.forEach((d, i) => { let b = -1, m = 9; P.forEach((p, j) => { const e = Math.max(Math.abs(p[0] - sx[i]), Math.abs(p[1] - sy[i])); if (!used.has(j) && e < m) { m = e; b = j; } }); if (m <= .078) used.add(b); else { off++; miss ??= [d, m]; } });
  out.push(mk(D.length >= Math.min(5, T.n) && !off, 'graph', 'Points plotted', D.length < Math.min(5, T.n) ? `Plot at least ${Math.min(5, T.n)} points.` : off ? `The point (${fmt(miss[0][0], 4)}, ${fmt(miss[0][1], 4)}) is ${miss[1] > 3 ? 'missing' : `about ${Math.max(1, Math.round(miss[1] * 10))} small square${miss[1] > .15 ? 's' : ''} out`}. The limit is half a small square.` : 'Every row is plotted to within half a small square.'));
  if (g.curve) return out;
  const f = P.length > 1 ? lsq(P) : null, rms = f ? Math.sqrt(P.reduce((a, p) => a + (p[1] - f.m * p[0] - f.c) ** 2, 0) / P.length) : 9;
  if (g.quality) out.push(mk(P.length >= 5 && rms < .42 && Math.sign(f.m) == g.quality, 'read', 'Quality of your data', P.length < 5 ? 'At least 5 points are needed.' : Math.sign(f.m) != g.quality ? 'The trend is in the wrong direction.' : rms >= .42 ? 'The points scatter too far from a straight line. Repeat the reading that sits furthest away.' : 'Your points lie close to a straight line.'));
  out.push(markLine(G, P, f, rms)); return out;
}
function markLine(G, P, f, rms) {
  const L = G.line; if (!L || P.length < 3) return mk(false, 'line', 'Line of best fit', 'Plot your points, then place a line through the trend.');
  const m = (L[3] - L[1]) / (L[2] - L[0]), c = L[1] - m * L[0], a = Math.min(...P.map(p => p[0])), b = Math.max(...P.map(p => p[0])), e1 = m * a + c - f.m * a - f.c, e2 = m * b + c - f.m * b - f.c, tol = .16 + rms * .9;
  const span = Math.min(L[0], L[2]) <= a + .3 && Math.max(L[0], L[2]) >= b - .3, ok = Math.abs(e1) < tol && Math.abs(e2) < tol;
  return mk(ok && span, 'line', 'Line of best fit', !ok ? (e1 * e2 > 0 ? `Your line is too ${e1 > 0 ? 'high' : 'low'}. Shift it so points lie evenly on both sides.` : `Rotate your line: it is too ${e1 > 0 ? 'high' : 'low'} at the left and too ${e2 > 0 ? 'high' : 'low'} at the right.`) : !span ? 'The line should run the whole length of your points.' : 'Balanced along its whole length.');
}
export function markGrad(A, withC, T, g) {
  const G = A.graph || {}, L = G.line, [x1, y1, x2, y2, m, c] = ['x1', 'y1', 'x2', 'y2', 'm', 'c'].map(k => num(A.f[k])), out = []; if (!L) { const o = [mk(0, 'grad', 'Gradient', 'Draw your line first.')]; if (withC) o.push(mk(0, 'grad', 'y-intercept', 'Draw your line first.')); return o; }
  const s = (L[3] - L[1]) / (L[2] - L[0]), on = (x, y) => { const e = gy(G, y) - (L[1] + s * (gx(G, x) - L[0])); return Math.abs(e) <= .085 * Math.max(1, Math.hypot(1, s)); };
  const a = on(x1, y1), b = on(x2, y2), len = Math.hypot(gx(G, x2) - gx(G, x1), gy(G, y2) - gy(G, y1)) / Math.hypot(L[2] - L[0], L[3] - L[1]), want = (y2 - y1) / (x2 - x1);
  out.push(mk(a && b && len > .5 && near(m, want, .012), 'grad', 'Gradient', !a || !b ? `The point (${a ? fmt(x2, 4) + ', ' + fmt(y2, 4) : fmt(x1, 4) + ', ' + fmt(y1, 4)}) is not on your line. Read both coordinates to half a small square.` : !(len > .5) ? 'Your triangle is too small. Use points more than half the length of the line apart.' : !near(m, want, .012) ? `(${fmt(y2, 4)} − ${fmt(y1, 4)}) ÷ (${fmt(x2, 4)} − ${fmt(x1, 4)}) = ${fmt(want)}, not ${fmt(m)}. Check the order and the sign.` : 'Large triangle, accurate read-offs, correct sum.'));
  if (withC) { const w = y1 - m * x1, w2 = y2 - m * x2, tol = num(G.ys) * .13; out.push(mk(a && b && isFinite(c) && (near(c, w, .015, tol) || near(c, w2, .015, tol)), 'grad', 'y-intercept', !isFinite(c) ? 'No intercept given.' : !a || !b ? 'Needs an accurate point from your line.' : near(c, w, .015, tol) || near(c, w2, .015, tol) ? 'Correct use of c = y − mx.' : `c = y − mx = ${fmt(y1, 4)} − (${fmt(m)} × ${fmt(x1, 4)}) = ${fmt(w)}. ${num(G.x0) != 0 ? 'You used a false origin, so the edge of the grid is not x = 0.' : ''}`)); }
  return out;
}
/** Conversion from graph units to base units for the gradient and the intercept. */
export function gScale(A, T, g) { const { h } = tableInfo(T, A); return { m: h[g.y].f / h[g.x].f, c: h[g.y].f }; }
export function markPQ(A, T, g, o) {
  const s = gScale(A, T, g), m = num(A.f.m) * s.m * (o.sP || 1), c = num(A.f.c) * s.c * (o.sQ || 1), uP = unitF(o.uP, A.f.P_u), uQ = unitF(o.uQ, A.f.Q_u), P = num(A.f.P), Q = num(A.f.Q);
  const v = (x, want, uf, map) => uf != null ? near(x * uf, want, .015) : Object.values(map).some(f => near(x * f, want, .015)), okv = v(P, m, uP, o.uP) && v(Q, c, uQ, o.uQ), s2 = sf(A.f.P) > 1 && sf(A.f.Q) > 1;
  return [mk(okv && s2, 'unit', 'Values of P and Q', !isFinite(P) || !isFinite(Q) ? 'Compare the equation with y = mx + c.' : !okv ? `Compare with y = mx + c: ${o.say}. Use your own gradient and intercept.` : !s2 ? 'Give at least 2 significant figures.' : `${o.say[0].toUpperCase() + o.say.slice(1)}.`), mk(uP != null && uQ != null, 'unit', 'Units of P and Q', uP != null && uQ != null ? 'Both units follow from the axes.' : `P has the units of y ÷ x, for example ${o.eP}. Q has the units of y, for example ${o.eQ}.`)];
}

/* ---- written answers ---- */
const VAGUE = [[/human error|not accurate|inaccurate(?!.*because)/i, 'too vague. Name the quantity and say why it is hard to measure'], [/^\W*(repeat|take)( the)? (reading|measurement|result|experiment)s?( and| to|\W*$)/i, 'not enough. Say you would take readings at more different values and plot a graph'], [/^\W*parallax( error)?\W*$/i, 'incomplete. Say which quantity it affects'], [/use (a )?(better|more (accurate|precise)|digital)( \w+)?\W*$/i, 'not specific enough. Name the instrument and what it measures']];
export function markPoints(lines, pts, sk, own = {}) {
  const used = new Set(), out = lines.map((s, i) => {
    const t = (s || '').trim(); if (!t) return mk(false, sk, `Point ${i + 1}`, 'Blank.');
    const j = pts.findIndex((p, q) => !used.has(q) && p.re.every(r => r.test(t))); if (j >= 0) { used.add(j); return mk(true, sk, `Point ${i + 1}`, pts[j].say); }
    const v = VAGUE.find(v => v[0].test(t)), rep = pts.some((p, q) => used.has(q) && p.re.every(r => r.test(t))); return { ...mk(!!own[i], sk, `Point ${i + 1}`, own[i] ? 'You awarded this mark yourself after comparing it with the model points.' : rep ? 'This repeats a point you already made.' : v ? `This is ${v[1]}.` : 'The marker did not recognise this point. Compare it with the model points. If yours says the same thing, award it yourself.'), self: !rep, i };
  }); return out;
}
export function markText(s, groups, sk, t, model) { const ok = groups.every(r => r.test(s || '')); return { ...mk(ok, sk, t, model), text: 1 }; }

export function markTangent(A, T, g, at) {
  const G = A.graph || {}, P = [...(G.pts || [])].sort((a, b) => a[0] - b[0]), L = G.line, u = gx(G, at); if (!L || P.length < 4) return [mk(0, 'line', 'Tangent', 'Plot the curve, then place your line as a tangent.')];
  const f = curve(P), y = f(u), s = (f(u + .05) - f(u - .05)) / .1, m = (L[3] - L[1]) / (L[2] - L[0]), yl = L[1] + m * (u - L[0]), touch = Math.abs(yl - y) < .16, sl = Math.abs(Math.atan(m) - Math.atan(s)) < .14;
  return [mk(touch && sl, 'line', 'Tangent drawn at the right place', !touch ? `Your line does not touch the curve at ${at}.` : !sl ? 'Your line touches the curve but tilts too much. The gaps on each side should be equal.' : 'It touches at the right point with even gaps.'), markGrad(A, 0, T, g)[0]];
}
/** Smooth monotone curve through points sorted by x (Fritsch-Carlson). */
export function curve(P) {
  P = P.filter((p, i) => !i || p[0] - P[i - 1][0] > .02); const n = P.length; if (n < 2) return () => P[0]?.[1] ?? 0; const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(!i ? d[0] : i == n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return x => { let i = 0; while (i < n - 2 && x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = Math.max(0, Math.min(1, (x - P[i][0]) / h)), a = t * t, b = a * t; return (2 * b - 3 * a + 1) * P[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * P[i + 1][1] + (b - a) * h * m[i + 1]; };
}
