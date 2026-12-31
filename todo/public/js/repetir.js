'use strict';
/* ---------- tareas que se repiten: la regla ---------- */
// rep.n y rep.u (d, w, m, y): cada cuánto. dias: días de la semana, 0 es domingo. dom: día del mes; doms: varios.
// pos y dsem: «el segundo martes»; pos -1 es el último. base 'fin': cuenta desde que se completa. hasta y veces: cuándo termina.
// de: la fecha que la regla le da a esta vez. Mover la tarea cambia su fecha (due) y no de: así las siguientes siguen en su sitio.
const DN = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], POSN = { 1: 'primer', 2: 'segundo', 3: 'tercer', 4: 'cuarto', '-1': 'último' };
const finMes = d => { const x = day(d); return new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); };
const mesMas = (d, n) => { const x = day(d); return iso(new Date(x.getFullYear(), x.getMonth() + n, 1)); };
const desdeLu = w => (w + 6) % 7, ordenD = l => [...new Set(l)].sort((a, b) => desdeLu(a) - desdeLu(b));
const conY = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l.at(-1) : l[0] || '';
// Las fechas de la regla en el mes que empieza en m. El 31 cae el último día de los meses más cortos
function delMes(m, r, dom) {
  const f = finMes(m);
  if (r.pos) { const p = (r.dsem - day(m).getDay() + 7) % 7 + 1; let x = r.pos < 0 ? p + 28 : p + 7 * (r.pos - 1); if (x > f) x -= 7; return [add(m, x - 1)]; }
  return [...new Set((r.doms || [r.dom || dom]).map(x => Math.min(x, f)))].sort((a, b) => a - b).map(x => add(m, x - 1));
}
// La siguiente fecha después de d
function suma(d, r) {
  if (r.base === 'fin') r = { n: r.n, u: r.u };
  if (r.u === 'd') return add(d, r.n);
  if (r.u === 'w') {
    if (!r.dias?.length) return add(d, 7 * r.n);
    const s = r.dias.map(desdeLu), k = s.filter(x => x > desdeLu(day(d).getDay())); return add(lunes(d), k.length ? Math.min(...k) : 7 * r.n + Math.min(...s));
  }
  if (r.doms) { const x = delMes(mesMas(d, 0), r).find(x => x > d); if (x) return x; }
  return delMes(mesMas(d, (r.u === 'y' ? 12 : 1) * r.n), r, day(d).getDate())[0];
}
// La primera fecha que cumple la regla, desde d y contando ese día
function primera(r, d) {
  if (r.base === 'fin') return d;
  if (r.u === 'w' && r.dias?.length) while (!r.dias.includes(day(d).getDay())) d = add(d, 1);
  if (r.u === 'm' && (r.pos || r.doms || r.dom)) for (let m = mesMas(d, 0), i = 0; i < 3; i++, m = mesMas(m, 1)) { const x = delMes(m, r).find(x => x >= d); if (x) return x; }
  return d;
}
// La vez que sigue: siempre después de hoy y de la fecha actual, para no acumular atrasos
function prox(e) {
  const T = hoy(), r = e.rep, due = e.due || T, lim = due > T ? due : T; if (r.base === 'fin') return suma(T, r);
  let d = r.de || due, n = 0; do d = suma(d, r); while (d <= lim && ++n < 4000); return d;
}
const vuelve = e => { const d = prox(e), r = e.rep; return r.veces === 1 || (r.hasta && d > r.hasta) ? '' : d; };
const proximas = (r, d, k = 3) => { const l = []; for (let v = r.veces || 1e9; l.length < k && v-- > 0 && !(r.hasta && d > r.hasta); d = suma(d, r)) l.push(d); return l; };
// Las veces que faltan hasta z, para el calendario
function futuras(e, d, z) {
  const l = [], r = e.rep, T = hoy(), lim = d > T ? d : T; let q = (r.veces || 1e9) - 1;
  for (let x = suma(r.de || d, r), n = 0; x <= z && n < 1500 && !(r.hasta && x > r.hasta); x = suma(x, r), n++) if (x > lim) { if (q-- < 1) break; l.push(x); }
  return l;
}
const claveR = r => r ? JSON.stringify([r.n, r.u, r.base || '', r.base ? '' : [r.dias && ordenD(r.dias), r.pos, r.pos && r.dsem, r.doms || (!r.pos && r.dom)]]) : '';

/* ---------- la regla en palabras ---------- */
function repTx(r) {
  if (!r) return ''; const { n, u } = r, t = n === 1 ? { d: 'cada día', w: 'cada semana', m: 'cada mes', y: 'cada año' }[u] : `cada ${n} ${{ d: 'días', w: 'semanas', m: 'meses', y: 'años' }[u]}`;
  if (r.base === 'fin') return `${t} después de completarla`;
  if (u === 'w' && r.dias?.length) { const l = ordenD(r.dias), k = l.join(''), x = k === '12345' ? 'de lunes a viernes' : conY(l.map(i => DN[i])); return n > 1 ? `${t}, ${l.length > 1 ? (k === '12345' ? '' : 'los ') : 'el '}${k === '60' ? 'fines de semana' : x}` : l.length === 7 ? 'cada día' : k === '60' ? 'cada fin de semana' : k === '12345' ? x : 'cada ' + x; }
  if (u === 'm') return t + (r.pos ? `, el ${POSN[r.pos]} ${DN[r.dsem]}` : r.doms ? `, el ${r.doms.map(x => x > 30 ? 'último día' : x).join(' y el ')}` : r.dom ? `, el ${r.dom > 30 ? 'último día' : r.dom}` : '');
  return t + (u === 'y' && r.de ? `, el ${fmt(r.de, { day: 'numeric', month: 'long' })}` : '');
}
const repFin = (r, ya) => r?.hasta ? `hasta el ${fmt(r.hasta, { day: 'numeric', month: 'long', ...(r.hasta.slice(0, 4) === hoy().slice(0, 4) ? {} : { year: 'numeric' }) })}` : r?.veces ? (r.veces === 1 ? ya ? 'por última vez' : 'una sola vez' : `${r.veces} veces${ya ? ' más' : ''}`) : '';
const repTodo = (r, ya) => [repTx(r), repFin(r, ya)].filter(Boolean).join(', ');
const elDia = d => { const n = diff(d, hoy()); return n === 0 ? 'hoy' : n === 1 ? 'mañana' : 'el ' + fmt(d, n > 0 && n < 7 ? { weekday: 'long' } : { ...(n < 300 ? { weekday: 'long' } : { year: 'numeric' }), day: 'numeric', month: 'long' }); };

/* ---------- entender la regla escrita ---------- */
const REGLAS = (() => {
  const NU = '(\\d{1,3}|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)', DS = '(?:domingos?|lunes|martes|miercoles|jueves|viernes|sabados?)', LD = `(${DS}(?:(?:,? y |, ?| )${DS})*)`, OR = '(primer|primeros|segundos?|tercer|terceros|cuartos?|ultimos?)', ME = `(${MES.join('|')})`, CM = '(?:cada|todos los) mes(?:es)?';
  const num = x => +x || NUM[x] || 1, dias = t => t.match(/domingo|lunes|martes|miercoles|jueves|viernes|sabado/g).map(x => DIA.indexOf(x)), pos = t => ({ p: 1, s: 2, t: 3, c: 4, u: -1 })[t[0]], sem = (l, n = 1) => ({ n, u: 'w', dias: ordenD(l) }), dom = x => +x > 0 && +x < 32 ? +x : 0;
  const mes = (n, a, b) => dom(a) && (!b || dom(b)) ? { n, u: 'm', ...(b ? { doms: [+a, +b].sort((x, y) => x - y) } : { dom: +a }) } : 0;
  return [
    [`cada (?:${NU} )?mes(?:es)?,? (?:el )?${OR} (${DS})`, m => ({ n: num(m[1]), u: 'm', pos: pos(m[2]), dsem: dias(m[3])[0] })],
    [`(cada |los |el |todos los )?${OR} (${DS})( del? (?:cada |todos los )?mes(?:es)?)?`, m => /cada|los /.test(m[1] || '') || /cada|todos/.test(m[4] || '') ? { n: 1, u: 'm', pos: pos(m[2]), dsem: dias(m[3])[0] } : 0],
    [`cada (?:${NU} )?mes(?:es)?,? (?:el )?ultimo dia(?: del mes)?`, m => ({ n: num(m[1]), u: 'm', dom: 31 })],
    [`(cada )?(?:el )?ultimo dia del? (cada |todos los )?mes(?:es)?`, m => m[1] || m[2] ? { n: 1, u: 'm', dom: 31 } : 0],
    [`(?:el |los |cada )?(?:dias? )?(\\d{1,2})(?:,? y (?:el )?(\\d{1,2}))? de ${CM}`, m => mes(1, m[1], m[2])], [`(?:el |los |dias? )(?:dias? )?(\\d{1,2})(?:,? y (?:el )?(\\d{1,2}))?,? ${CM}`, m => mes(1, m[1], m[2])], [`cada (\\d{1,2}) del? mes`, m => mes(1, m[1])],
    [`cada (?:${NU} )?mes(?:es)?,? (?:el |los |dias? )(?:dias? )?(\\d{1,2})(?:,? y (?:el )?(\\d{1,2}))?(?! de ${ME})`, m => mes(num(m[1]), m[2], m[3])], [`(?:cada quincena|todas las quincenas|quincenalmente)`, () => ({ n: 1, u: 'm', doms: [15, 30] })],
    [`(?:cada|todos los) (\\d{1,2}) de ${ME}`, m => dom(m[1]) && { n: 1, u: 'y', fe: [MES.indexOf(m[2]), +m[1]] }], [`(?:el )?(\\d{1,2}) de ${ME},? (?:de )?(?:cada ano|todos los anos)`, m => dom(m[1]) && { n: 1, u: 'y', fe: [MES.indexOf(m[2]), +m[1]] }],
    [`cada ${NU} semanas,? (?:el |los |en )?(?:dias? )?${LD}`, m => sem(dias(m[2]), num(m[1]))], [`(?:el |los )?${LD},? cada ${NU} semanas`, m => sem(dias(m[1]), num(m[2]))],
    // «de lunes a viernes» se repite; «de lunes a martes» suele ser otra cosa
    [`(cada |todos los dias de |todos los |los |de )?(${DS}) a (${DS})`, m => { const [a] = dias(m[2]), [b] = dias(m[3]), n = (b - a + 7) % 7 + 1; return n > 2 || /cada|todos/.test(m[1] || '') ? sem(Array.from({ length: n }, (_, i) => (a + i) % 7)) : 0; }],
    [`(?:cada|todos los) dias? (?:habil(?:es)?|laboral(?:es)?|laborables?|de semana|entre semana|de trabajo)`, () => sem([1, 2, 3, 4, 5])], [`(?:cada|todos los|los) (?:fin|fines) de semana`, () => sem([6, 0])],
    [`(?:cada semana,? (?:el |los )?|cada |todos los |(los ))(?:dias? )?${LD}`, (m, an) => m[1] && / (?:de|en|con|para|por|a|entre)$/.test(an) ? 0 : sem(dias(m[2]))],
    [`(?:(?:cada )?dia de por medio|(?:un )?dia si,? (?:y )?(?:un |otro )?(?:dia )?no)`, () => ({ n: 2, u: 'd' })], [`(?:cada|todas las) (manana|tarde|noche)s?`, m => ({ n: 1, u: 'd', mom: m[1] })], [`(?:cada dia|todos los dias|a diario|diariamente)`, () => ({ n: 1, u: 'd' })],
    [`cada (?:${NU} )?(dia|semana|mes|ano|bimestre|trimestre|semestre)(?:e?s)?`, m => { const k = { bimestre: 2, trimestre: 3, semestre: 6 }[m[2]]; return { n: num(m[1]) * (k || 1), u: k ? 'm' : { d: 'd', s: 'w', m: 'm', a: 'y' }[m[2][0]] }; }],
    [`(?:todas las semanas|semanalmente)`, () => ({ n: 1, u: 'w' })], [`(?:todos los meses|mensualmente)`, () => ({ n: 1, u: 'm' })], [`trimestralmente`, () => ({ n: 3, u: 'm' })], [`(?:todos los anos|anualmente)`, () => ({ n: 1, u: 'y' })]
  ].map(([s, f]) => [new RegExp(`,? ${s}(?=[ ,.])`), f]).concat([[NU, DS, ME]]);
})();
const [NU_, DS_, ME_] = REGLAS.pop(), rx = s => new RegExp(`,? ${s}(?=[ ,.])`);
const FINALES = { com: rx('(?:contando )?(?:desde|despues de) que (?:la |lo )?(?:complet[eo]|termin[eo]|hag[ao]|acab[eo])'), com2: rx('(?:despues|luego) de (?:completar|terminar|hacer)(?:la|lo)?'), fe: rx(`hasta (?:el )?(?:dia )?(\\d{1,2}) de ${ME_}(?: del? (\\d{4}))?`), ds: rx(`hasta (?:el )?(?:proximo )?(${DS_})`), fin: rx(`hasta (?:el )?(?:fin|final|finales) (?:de|del) (mes|ano|${ME_.slice(1, -1)})`), mes: rx(`hasta ${ME_}(?: del? (\\d{4}))?`), por: rx(`(?:durante|por) (?:los proximos |las proximas )?${NU_} (dia|semana|mes|ano)(?:e?s)?`), veces: rx(`(?:por|solo|durante) ${NU_} veces`), desde: /,? (?:desde|a partir del?|empezando|comenzando|iniciando)(?= )/ };
// tk y nn vienen de leer(): tk quita del texto lo que reconoce. op.er recuerda lo escrito
function leeRep(tk, nn, o, op, B, mom) {
  for (const [re, f] of REGLAS) if (tk(re, (m, raw) => { const r = f(m, nn().slice(0, m.index)); if (!r) return false; o.rep = r; op.er = norm(raw); })) break;
  const r = o.rep; if (!r) return; const T = hoy(), num = x => +x || NUM[x] || 1, enF = (m, d, y) => { const a = +y || day(B).getFullYear(), f = a => { const p = iso(new Date(a, m, 1)); return add(p, Math.min(d, finMes(p)) - 1); }; return !y && f(a) < B ? f(a + 1) : f(a); };
  if (r.mom) { mom([, r.mom]); delete r.mom; } if (r.fe) { o.due = enF(...r.fe); r.dom = r.fe[1]; delete r.fe; }
  if (!r.dias && !r.pos && !r.dom && !r.doms) tk(FINALES.com, () => { r.base = 'fin'; }) || tk(FINALES.com2, () => { r.base = 'fin'; });
  const fin = (m, d, y) => { r.hasta = enF(m, d, y); if (!y) r.sinA = x => { B = x; return enF(m, d); }; };
  tk(FINALES.fe, m => fin(MES.indexOf(m[2]), +m[1], m[3])) || tk(FINALES.ds, m => { const n = (DIA.indexOf(m[1].replace(/(domingo|sabado)s/, '$1')) - day(T).getDay() + 7) % 7; r.hasta = add(T, n || 7); }) || tk(FINALES.fin, m => { if (m[1] === 'mes') { r.hasta = enF(day(B).getMonth(), 31); r.sinA = x => add(x, finMes(x) - +x.slice(8)); } else fin(m[1] === 'ano' ? 11 : MES.indexOf(m[1]), 31); }) || tk(FINALES.mes, m => fin(MES.indexOf(m[1]), 31, m[2])) || tk(FINALES.por, m => { r.por = [num(m[1]), m[2][0] === 's' ? 'w' : m[2][0] === 'a' ? 'y' : m[2][0]]; }) || tk(FINALES.veces, m => { r.veces = num(m[1]); });
  tk(FINALES.desde, () => {});
}
// Con la fecha ya entendida: se completa la regla y se busca la primera vez que cumple
function cierraRep(o, op, B, sigue) {
  const r = o.rep, T = hoy(); let d = o.due || B; if (sigue) { d = add(d, 1); if (r.dias) r.dias = ordenD(r.dias.map(x => (x + 1) % 7)); }
  if (r.base !== 'fin') { if (r.u === 'w' && !r.dias) r.dias = [day(d).getDay()]; if ((r.u === 'm' && !r.pos && !r.doms && !r.dom) || r.u === 'y') r.dom = day(d).getDate(); }
  d = primera(r, d);
  // «Cada día a las 8 a. m.» escrito a las 10 empieza la próxima vez
  if (!op.esc && !op.gana && d === T && o.time && aMin(o.time) < ahoraM()) d = r.u === 'd' ? add(d, 1) : r.u === 'w' && !r.base ? suma(d, r) : d;
  if (r.hasta && r.hasta < d && r.sinA) r.hasta = r.sinA(d); delete r.sinA;
  if (r.por) { const [n, u] = r.por; r.hasta = add(u === 'd' ? add(d, n) : u === 'w' ? add(d, 7 * n) : suma(d, { n, u }), -1); delete r.por; }
  r.de = o.due = d;
}

/* ---------- elegir cada cuánto ---------- */
// Lo más usado, según el día de la tarea
function repOps(d) {
  const w = day(d).getDay(), q = +d.slice(8), f = finMes(d);
  return [{ n: 1, u: 'd' }, { n: 1, u: 'w', dias: [1, 2, 3, 4, 5] }, { n: 1, u: 'w', dias: [w] }, { n: 1, u: 'm', dom: q === f ? 31 : q }, { n: 1, u: 'm', pos: q + 7 > f ? -1 : Math.ceil(q / 7), dsem: w }, { n: 1, u: 'y', dom: q, de: d }];
}
// Los días del mes que se pueden elegir: cualquiera, 15 y 30, o el día de la semana de la tarea («el segundo martes»)
function repMes(d, r) {
  const w = day(d).getDay(), q = +d.slice(8), l = [...Array.from({ length: 31 }, (_, i) => ({ dom: i + 1 })), { doms: [15, 30] }, ...(q < 29 ? [{ pos: Math.ceil(q / 7), dsem: w }] : []), ...(q + 7 > finMes(d) ? [{ pos: -1, dsem: w }] : [])], k = x => claveR({ n: 1, u: 'm', ...x }), m = r.pos ? { pos: r.pos, dsem: r.dsem } : r.doms ? { doms: r.doms } : { dom: r.dom };
  if (!l.some(x => k(x) === k(m))) l.push(m); return l.map(x => [x, k(x) === k(m)]);
}
// boxFn.er: r la regla, d el día de la tarea, per si se está personalizando, on qué hacer con cada cambio
const erNueva = (r, d, on, bot) => ({ r, d, on, bot, per: !!r && !repOps(d).some(x => claveR(x) === claveR(r)) || !!(r?.hasta || r?.veces) });
function erProx() {
  const { r, d } = boxFn.er; if (!r) return ''; if (r.base === 'fin') return 'La siguiente fecha se calcula el día en que la completes.';
  const p = primera(r, d), l = proximas({ ...r, de: p }, p); return l.length ? `${l.length === 1 ? 'Solo' : 'Próximas'}: ${conY(l.map(x => cerca(x).toLowerCase()))}.` : 'La fecha final es anterior a la primera vez.';
}
const UNID = [['d', 'día', 'días'], ['w', 'semana', 'semanas'], ['m', 'mes', 'meses'], ['y', 'año', 'años']];
function pintaRep() {
  const e = $('rp'); if (!e) return; const er = boxFn.er, { r, d, per } = er, a = document.activeElement, foco = e.contains(a) && (a.id || llave(a));
  if (e.contains(a) && a.matches('input:not([type=checkbox])')) { $('rp-x').textContent = erProx(); [...$('rp-u').options].forEach((o, i) => { o.text = UNID[i][+(r.n > 1) + 1]; }); return; }
  const ch = (i, t, sm, on) => `<button data-a="rop" data-v="${i}" aria-pressed="${on}"><span>${t}</span>${sm ? `<small>${sm}</small>` : ''}</button>`, ops = repOps(d), c = r || {}, opt = (l, v) => l.map(x => `<option value="${x[0]}" ${x[0] === v ? 'selected' : ''}>${x[1]}</option>`).join('');
  // En el título, cada cuánto; debajo, qué día
  const pr = !!r && !ops.some(x => claveR(x) === claveR(r));
  const cor = x => x.u === 'w' && x.dias.length === 5 ? ['Lunes a viernes', ''] : x.u === 'w' ? [cap(repTx(x)), ''] : x.u === 'd' ? ['Cada día', ''] : [x.u === 'y' ? 'Cada año' : 'Cada mes', x.pos ? `${POSN[x.pos]} ${DN[x.dsem]}` : x.u === 'y' ? fmt(d, { day: 'numeric', month: 'short' }) : x.dom > 30 ? 'último día' : `el ${x.dom}`];
  e.innerHTML = (!per ? `<div class="cu">${ch('', 'No se repite', '', !r)}${ops.map((x, i) => ch(i, ...cor(x), claveR(x) === claveR(r))).join('')}${ch('per', 'Personalizar', pr ? cap(repTx(r)) : '', pr)}</div>` : `<div class="rpc"><div class="row"><label for="rp-n">Cada</label><input type="number" id="rp-n" min="1" max="999" inputmode="numeric" value="${c.n}"><select id="rp-u" aria-label="Días, semanas, meses o años">${opt(UNID.map(x => [x[0], x[+(c.n > 1) + 1]]), c.u)}</select></div>
${c.u === 'w' && !c.base ? `<div class="dsm" role="group" aria-label="Días de la semana">${[1, 2, 3, 4, 5, 6, 0].map(w => `<button data-a="rdia" data-v="${w}" aria-pressed="${(c.dias || []).includes(w)}" aria-label="${DN[w]}">${DN[w][0].toUpperCase()}</button>`).join('')}</div>` : ''}${c.u === 'm' && !c.base ? `<div class="row"><label for="rp-d">El día</label><select id="rp-d">${repMes(d, c).map(([x, on], i) => `<option value="${i}" ${on ? 'selected' : ''}>${x.dom < 31 ? x.dom : cap(repTx({ n: 1, u: 'm', ...x }).slice(13))}</option>`).join('')}</select></div>` : ''}
<div class="row"><label for="rp-f">Termina</label><select id="rp-f">${opt([['', 'Nunca'], ['h', 'En una fecha'], ['v', 'Después de varias veces']], c.hasta ? 'h' : c.veces ? 'v' : '')}</select>${c.hasta ? `<input type="date" id="rp-h" aria-label="Última fecha" value="${c.hasta}">` : c.veces ? `<input type="number" id="rp-v" min="1" max="999" inputmode="numeric" aria-label="Cuántas veces" value="${c.veces}">` : ''}</div>
<label class="rpb"><input type="checkbox" id="rp-b" ${c.base ? 'checked' : ''}><span>Contar desde el día en que la complete</span></label></div>`) + `<p class="soft sm" id="rp-x" role="status">${erProx()}</p>${per ? `<div class="row rpf">${er.bot ? '<button class="pri" data-a="rok">Guardar</button>' : ''}<button class="soft" data-a="rvol">Ver opciones rápidas</button></div>` : ''}`;
  if (foco) ($(foco) || [...e.querySelectorAll('button')].find(b => llave(b) === foco))?.focus({ preventScroll: true });
}
// listo: ya no falta nada por elegir
function erPon(r, listo) { const er = boxFn.er; er.r = r; er.on(r, listo); if (boxFn.er === er && $('rp')) pintaRep(); }
const erCon = c => { const { de, ...r } = boxFn.er.r; erPon({ ...r, ...c }); };
const repA = {
  rop(b) { const er = boxFn.er, v = b.dataset.v; if (v === 'per') { er.per = true; return erPon(er.r || repOps(er.d)[2]); } er.per = false; const { de, ...r } = v === '' ? {} : repOps(er.d)[+v]; erPon(v === '' ? null : r, 1); },
  rvol() { boxFn.er.per = false; pintaRep(); $('rp').querySelector('button').focus(); },
  rdia(b) { const w = +b.dataset.v, l = boxFn.er.r.dias || []; if (l.length === 1 && l[0] === w) return; erCon({ dias: ordenD(l.includes(w) ? l.filter(x => x !== w) : [...l, w]) }); },
  rok: () => boxFn.er.on(boxFn.er.r, 1),
  repe: b => repetir(b.dataset.id || H), salta: b => saltar(b.dataset.id || H), muda: b => { const e = M.get(b.dataset.id || H), r = mudaRep(e); if (r) paso(`Ahora se repite ${repTx(r)}`, () => P(e.id, { rep: r })); }, hechas: b => veces(b.dataset.id || H),
  crep(b) { if ($('box').open && $('crp')) return capRepe(!boxFn.er); captura('', {}); capRepe(1); }, idea(b) { const v = S.borr || ''; captura(b.dataset.t, {}); boxFn.borr = v; }
};
document.addEventListener('input', e => { const i = e.target.id, v = e.target.value; if (!boxFn.er || !/^rp-[nvh]$/.test(i) || !v) return; if (i === 'rp-h') return erCon({ hasta: v }); const n = Math.min(999, Math.max(1, Math.floor(+v) || 1)); erCon(i === 'rp-n' ? { n } : { veces: n }); });
document.addEventListener('change', e => {
  const i = e.target.id, v = e.target.value, er = boxFn.er; if (!er || !/^rp-/.test(i)) return; const d = er.d, r = er.r, w = day(d).getDay(), q = +d.slice(8), sin = { dias: undefined, pos: undefined, dsem: undefined, doms: undefined, dom: undefined };
  const propio = u => u === 'w' ? { dias: [w] } : u === 'm' ? { dom: q === finMes(d) ? 31 : q } : u === 'y' ? { dom: q } : {};
  if (i === 'rp-u') erCon({ ...sin, u: v, ...(r.base ? {} : propio(v)) }); if (i === 'rp-b') erCon({ ...sin, base: e.target.checked ? 'fin' : undefined, ...(e.target.checked ? {} : propio(r.u)) });
  if (i === 'rp-d') erCon({ ...sin, ...repMes(d, r)[+v][0] }); if (i === 'rp-f') erCon({ hasta: v === 'h' ? suma(d, { n: 3, u: 'm' }) : undefined, veces: v === 'v' ? 10 : undefined });
  if (i === 'rp-n') e.target.value = er.r.n; if (i === 'rp-v') e.target.value = er.r.veces;
});

/* ---------- la repetición de una tarea ---------- */
function repetir(id) {
  const e = M.get(id); if (!e) return; const d = e.due || hoy(); let r = e.rep || null;
  // Las reglas de versiones anteriores no decían el día
  if (r && !r.base && r.u === 'w' && !r.dias) r = { ...r, dias: [day(d).getDay()] }; if (r && !r.base && r.u !== 'w' && r.u !== 'd' && !r.dom && !r.doms && !r.pos) r = { ...r, dom: +d.slice(8) };
  caja(`<div class="row cah"><h2 class="sp">¿Cada cuánto se repite?</h2><button class="soft" data-a="bx">Cerrar</button></div><p class="soft cuq">${esc(e.title)}</p><div id="rp"></div>`, { er: erNueva(r, d, (r, listo) => listo && ponRep(id, r), 1) }); pintaRep(); $('rp').querySelector('[aria-pressed=true]')?.focus();
}
const limpiaR = ({ de, ...r }) => Object.fromEntries(Object.entries(r).filter(x => x[1] !== undefined));
function ponRep(id, r) {
  const e = M.get(id), T = hoy(); if (!r) { cerrar(); return e.rep && paso('Ya no se repite', () => P(id, { rep: null })); }
  r = limpiaR(r); if (r.hasta && r.hasta < primera(r, e.due || T)) return toast('La fecha final es anterior a la primera vez'); cerrar();
  if (e.rep && claveR(e.rep) === claveR(r) && (e.rep.hasta || '') === (r.hasta || '') && (e.rep.veces || 0) === (r.veces || 0)) return;
  let d = primera(r, e.due || T); if (d < T && d !== e.due) d = primera(r, T);
  paso(`Se repite ${repTx({ ...r, de: d })}` + (d !== e.due ? `. Empieza ${elDia(d)}` : ''), () => P(id, { rep: { ...r, de: d }, due: d, ...(e.st === 'in' || e.st === 'some' ? { st: 'next' } : {}) }));
}
// Pasa a la fecha d y deja todo listo para esa vez. hecha: queda en el registro
function avanza(id, d, hecha) {
  const e = M.get(id), n = e.due ? diff(d, e.due) : 0, bl = e.blocks, rep = { ...e.rep, de: d }; if (hecha && rep.veces) rep.veces--;
  P(id, { due: d, frog: '', rep, ...(hecha ? { hist: [...(e.hist || []), [e.due, Date.now()]].slice(-400) } : {}), ...(bl ? { blocks: bl.map(b => b.t === 'chk' && b.on ? { ...b, on: false } : b) } : {}) }); eds.forEach(x => x.id === id && x.recarga());
  for (const h of hijos(id)) P(h.id, { st: 'next', doneAt: 0, due: h.due && add(h.due, n) });
}
function saltar(id) { const e = M.get(id), d = e?.rep && vuelve(e); if (!d) return; eds.forEach(x => x.id === id && x.flush()); if ($('box').open) cerrar(); paso(`Esta vez no. Vuelve ${elDia(d)}`, () => avanza(id, d)); }
// Si esta vez se movió, la misma regla contada desde la fecha nueva. Con varios días a la semana no hay una sola respuesta
const movida = e => !!(e.rep && !e.rep.base && e.due && e.rep.de && e.rep.de !== e.due && !(e.rep.u === 'd' && e.rep.n === 1));
function mudaRep(e) {
  const r = e.rep, d = e.due, w = day(d).getDay(), q = +d.slice(8), f = finMes(d); if (!movida(e) || (r.u === 'w' && r.dias?.length > 1) || r.doms) return null;
  return { ...r, de: d, ...(r.u === 'w' ? { dias: [w] } : r.pos ? { dsem: w, pos: q + 7 > f ? -1 : Math.ceil(q / 7) } : r.u === 'd' ? {} : { dom: r.u === 'm' && q === f ? 31 : q }) };
}
const hechasDe = e => [...(e.hist || []), ...(e.st === 'done' && e.rep ? [[e.due, e.doneAt]] : [])];
function repInfo(e) {
  if (!e.rep) return ''; const v = abierta(e) ? vuelve(e) : '', mv = abierta(e) && movida(e), h = hechasDe(e).length, m = mv && mudaRep(e);
  const t = !abierta(e) ? '' : e.rep.base ? '' : !v ? 'Es la última vez.' : mv ? `Esta vez quedó para ${elDia(e.due)}. La siguiente sigue siendo ${elDia(v)}.` : `Después, ${elDia(v)}.`;
  return `${t ? `<p class="soft sm">${t}</p>` : ''}<div class="chips">${m ? '<button class="chip" data-a="muda">Mover también las siguientes</button>' : ''}${v ? '<button class="chip" data-a="salta">Saltar esta vez</button>' : ''}${h ? `<button class="chip" data-a="hechas">${h === 1 ? 'Completada una vez' : `Completada ${h} veces`}</button>` : ''}</div>`;
}
function veces(id) {
  const e = M.get(id), l = hechasDe(e).reverse(); caja(`<div class="row cah"><h2 class="sp">${l.length === 1 ? 'Completada una vez' : `Completada ${l.length} veces`}</h2><button class="soft" data-a="bx">Cerrar</button></div><p class="soft cuq">${esc(e.title)}</p><ul class="hvz">${l.slice(0, 60).map(([p, t]) => { const x = iso(new Date(t)); return `<li><span>${fecha(x)}</span><small class="soft">${p && p !== x ? `Era para ${elDia(p)}` : ''}</small></li>`; }).join('')}</ul>${l.length > 60 ? `<p class="soft sm">Y ${l.length - 60} más.</p>` : ''}`);
}

/* ---------- la repetición al capturar ---------- */
function capRepe(ab) { if (ab) { capCal(null); const g = capRegla(); boxFn.er = erNueva(g.r, g.d, (r, listo) => { capPonR(r); if (listo) { capRepe(0); (lineas().length ? $('cok') : $('ct')).focus(); } }); $('crp').innerHTML = '<div id="rp"></div>'; pintaRep(); } else { boxFn.er = null; $('crp').innerHTML = ''; } pre(); }
function capRegla() { const l = lineas(), x = boxFn.x, o = l.length === 1 ? leeCon(l[0], x) : null, r = (o ? o.rep : x.f?.rep?.v) || null; return { r, d: o?.due || x.due || (r ? primera(r, hoy()) : hoy()) }; }
function capPonR(r) {
  const l = lineas(), p = {}, x = boxFn.x, er = boxFn.er; if (l.length === 1) leer(l[0], p); const { sin, ...f } = x.f || {}; boxFn.x = { ...x, f: { ...f, rep: { v: r && limpiaR(r), esc: p.er || '' } } }; 
  // Sin texto todavía, el día propuesto acompaña a la regla y vuelve si se quita
  if (!l.length) { er.b ??= x.due || ''; boxFn.x.due = r ? primera(r, er.b || hoy()) : er.b; } pre();
}

/* ---------- todas las que se repiten ---------- */
const IDEAS = [['Planear la semana', 'cada domingo 7 pm 20 min'], ['Revisar pendientes', 'de lunes a viernes 8 am 10 min'], ['Pagar el arriendo', 'el 5 de cada mes'], ['Pagar la tarjeta', 'cada quincena'], ['Revisar mis gastos', 'el último día de cada mes 20 min'], ['Llamar a la familia', 'cada sábado'], ['Regar las plantas', 'cada 3 días'], ['Cambiar el filtro del agua', 'cada 6 meses después de completarla'], ['Renovar el SOAT', 'cada año']];
const Wrep = {
  repiten() {
    partes.x = () => {
      const l = tareas(e => e.rep), ya = new Set(l.map(e => norm(e.title))), id = IDEAS.filter(x => !ya.has(norm(x[0])));
      return [['d', 'Por días'], ['w', 'Por semanas'], ['m', 'Por meses'], ['y', 'Por años']].map(([u, n]) => { const g = l.filter(e => e.rep.u === u); return g.length ? cb(n) + lista(g) : ''; }).join('') + (l.length ? '' : '<p class="soft">Al completar una tarea que se repite, vuelve sola en su próxima fecha.</p>') + (id.length ? `${cb('Ideas para empezar')}<p class="soft sm">Toca una para ajustarla antes de guardar. También puedes escribir la repetición así, con tus palabras.</p>${id.map(([t, r]) => `<button class="lnk" data-a="idea" data-t="${esc(t + ' ' + r)}"><span>${esc(t)}</span><small>${esc(repTx({ ...leer(t + ' ' + r).rep, de: '' }))}</small></button>`).join('')}` : '');
    };
    return volver() + cab('Se repiten') + `<div class="row"><button class="pri" data-a="crep">Crear tarea que se repite</button></div><div data-p="x"></div>`;
  }
};
