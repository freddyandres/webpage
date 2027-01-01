'use strict';
/* ---------- entender lo escrito ---------- */
const NUM = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };
const DIA = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'], MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// op.base: el día para lo que no dice fecha («a las 3»). op.gana: ese día manda sobre el escrito. op.sin: no buscar fecha ni hora. Deja en op.esc la fecha escrita, si la hay.
function leer(txt, op = {}) {
  let s = ' ' + txt.replace(/\s+/g, ' ').trim() + ' '; const o = { tags: [] }, T = hoy(), B = op.base || T;
  // compara sin tildes conservando posiciones
  const nn = () => s.split('').map(c => c.normalize('NFD')[0].toLowerCase()).join('');
  const tk = (re, f) => { const m = nn().match(re); if (!m) return; const r = f(m, s.substr(m.index, m[0].length)); if (r === false) return; s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); return 1; };
  const tf = op.sin ? () => 1 : tk, pon = d => { op.esc = d; o.due = op.gana ? B : d; };
  const dw = (w, de = T) => { const n = (DIA.indexOf(w) - day(de).getDay() + 7) % 7; return add(de, n || 7); };
  tk(/ !([a-e])(?= )/, m => { o.p = m[1].toUpperCase(); }) || tk(/,? prioridad ([a-e])(?=[ ,.])/, m => { o.p = m[1].toUpperCase(); });
  const en = m => { o.en = { baja: 'b', poca: 'b', media: 'm', alta: 'a', mucha: 'a' }[m[1]]; };
  tk(/,? (?:con |de )?(poca|media|mucha) energia(?=[ ,.])/, en) || tk(/,? (?:con |de )?energia (baja|media|alta)(?=[ ,.])/, en) || tk(/(?:,| con) (baja|alta) energia(?=[ ,.])/, en);
  while (tk(/ @([\p{L}\d_-]+)(?=[ ,.])/u, (m, r) => { o.tags.push(tagOf(r.trim())); }));
  for (const p of all(p => p.k === 'p').sort((a, b) => b.name.length - a.name.length)) { const n = norm(p.name), x = nn(), i = [` #${n} `, ` proyecto ${n} `, ` proyecto ${n},`].find(k => x.includes(k)); if (i) { const j = x.indexOf(i); s = s.slice(0, j) + ' ' + s.slice(j + i.length - 1); o.proj = p.id; break; } }
  if (!o.proj) tk(/ #([\p{L}\d_-]+)(?=[ ,.])/u, (m, r) => { o.np = r.trim().slice(1); });
  // «en 20 minutos» es una hora; «20 minutos» es lo que dura
  tf(/ en (\d{1,3}|un|una|dos|tres|media) (min|mins|minutos?|horas?)(?=[ ,.])/, m => { const n = (m[1] === 'media' ? .5 : +m[1] || NUM[m[1]]) * (m[2][0] === 'h' ? 60 : 1), d = new Date(Date.now() + n * 6e4); pon(iso(d)); o.time = aHora(d.getHours() * 60 + d.getMinutes()); });
  const du = f => m => /( en| cada| hace| de| tras)$/.test(nn().slice(0, m.index)) ? false : void (o.min = f(m) || undefined);
  tk(/ (?:por |de )?(\d{1,2}|una|dos|tres|cuatro) horas? y media(?=[ ,.])/, du(m => (+m[1] || NUM[m[1]]) * 60 + 30)) || tk(/ (?:por |de )?hora y media(?=[ ,.])/, du(() => 90)) || tk(/ (?:por |de )?media hora(?=[ ,.])/, du(() => 30)) || tk(/ (?:por |de )?(\d{1,2}|una|dos|tres|cuatro) (?:horas?|h)(?=[ ,.])/, du(m => (+m[1] || NUM[m[1]]) * 60)) || tk(/ (?:por |de )?(\d{1,3}) ?(?:min|mins|minutos?)(?=[ ,.])/, du(m => +m[1]));
  let sigue = 0; const hr = (h, m, ap) => { h = +h || NUM[h]; if (!h || h > 23) return false; ap ||= ''; if (h === 12) { if (/noche/.test(ap)) { h = 0; sigue = 1; } else if (/^a|manana|madrugada/.test(ap)) h = 0; } else if (/^p|tarde|noche/.test(ap)) h += h < 12 ? 12 : 0; else if (!ap && h < 7) h += 12; o.time = String(h).padStart(2, '0') + ':' + (m || '00'); };
  tf(/ (?:a las? )?(\d{1,2})(?::(\d\d))? ?(a\.? ?m\.?|p\.? ?m\.?)(?=[ ,.])/, m => hr(m[1], m[2], m[3])) || tf(/ a las? (\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?::(\d\d)| y (media|cuarto))?(?: (?:de|por|en) la (manana|tarde|noche|madrugada)| del mediodia)?(?=[ ,.])/, m => hr(m[1], m[2] || { media: '30', cuarto: '15' }[m[3]], m[4])) || tk(/ (\d{1,2}):(\d\d)(?=[ ,.])/, m => hr(m[1], m[2]));
  // «por la mañana» habla del momento, no del día siguiente
  const mom = m => { if (!o.time) o.time = { manana: '09:00', tarde: '15:00', noche: '19:00' }[m[1]]; };
  tf(/ esta (manana|tarde|noche)(?=[ ,.])/, m => { mom(m); pon(T); }) || tk(/ (?:por|en) la (manana|tarde|noche)(?=[ ,.])/, mom) || tk(/ al mediodia(?=[ ,.])/, () => { o.time ||= '12:00'; });
  if (!op.sin) leeRep(tk, nn, o, op, B, mom);
  const f = d => pon(d);
  tf(/ pasado manana(?=[ ,.])/, () => f(add(T, 2))) || tk(/ manana(?=[ ,.])/, () => f(add(T, 1))) || tk(/ hoy(?=[ ,.])/, () => f(T)) ||
  tk(/ (?:la )?proxima semana(?=[ ,.])/, () => f(add(lunes(T), 7))) || tk(/ (?:el |este )?fin de semana(?=[ ,.])/, () => f(add(lunes(T), day(T).getDay() ? 5 : 6))) ||
  tk(/ en (\d+|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|diez) (dia|semana)s?(?=[ ,.])/, m => f(add(T, (+m[1] || NUM[m[1]]) * (m[2] === 'dia' ? 1 : 7)))) ||
  tk(/ (?:el )?(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?: (?:de|del) (\d{4}))?(?=[ ,.])/, m => { const y = +m[3] || day(T).getFullYear(); let d = iso(new Date(y, MES.indexOf(m[2]), +m[1])); if (!m[3] && d < T) d = iso(new Date(y + 1, MES.indexOf(m[2]), +m[1])); f(d); }) ||
  tk(/ (?:el |este |proximo )?(?:proximo )?(domingo|lunes|martes|miercoles|jueves|viernes|sabado)(?=[ ,.])(?! a (?:domingo|lunes|martes|miercoles|jueves|viernes|sabado))/, m => / (?:los|primer|segundo|tercer|cuarto|ultimo|(?:domingo|lunes|martes|miercoles|jueves|viernes|sabado) a)$/.test(nn().slice(0, m.index)) ? false : f(dw(m[1])));
  if (o.rep) cierraRep(o, op, B, sigue); else { if (o.time && !o.due) o.due = B; if (sigue) o.due = add(o.due, 1); }
  o.title = cap(s.replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').replace(/^[\s,.]+|[\s,]+$/g, '') || txt.trim() || ' ');
  return o;
}
// Al capturar gana lo último que hizo la persona: escribir una fecha, tocar un día o quitarlo.
// x.due es el día propuesto o elegido; x.f recuerda si se tocó (el), si se quitó (sin) y qué fecha decía el texto en ese momento.
// x.f.rep guarda la repetición elegida y la que decía el texto. En varias líneas (solo = 0), la que trae su fecha escrita la conserva.
function leeCon(t, x = {}, solo = 1) {
  const f = x.f || {}, p = {}, l = leer(t, p), g = f.rep;
  const o = !solo ? leer(t, { base: x.due }) : f.sin ? ((l.due || '') === f.sin.due ? leer(t, { sin: 1 }) : l) : leer(t, { base: x.due, gana: f.el && (!p.esc || p.esc === f.el.esc) });
  // La repetición elegida con un toque también gana, salvo que después se escriba otra
  if (g && (p.er || '') === g.esc) { if (g.v) { const d = primera(g.v, o.due || x.due || hoy()); o.rep = { ...g.v, de: d }; o.due = d; } else delete o.rep; }
  return o;
}
function guardar(txt, x = {}, solo = 1) {
  const o = leeCon(txt, x, solo); if (o.np) { o.proj = put({ id: uid(), k: 'p', name: cap(o.np), area: x.area || S.mode, at: Date.now(), tags: [] }).id; delete o.np; }
  const d = { ...x, ...o, due: o.due || x.due || '' }; delete d.f; d.proj = d.proj || x.proj || '';
  d.st = d.due || d.proj ? 'next' : (x.st || 'in');
  if (d.p === 'D') d.st = 'wait'; return nueva(d);
}

/* ---------- Biblia ---------- */
const LB = 'Génesis,gn gen|Éxodo,ex exo|Levítico,lv lev|Números,nm num|Deuteronomio,dt deut|Josué,jos|Jueces,jue|Rut,rt|1 Samuel,1s 1sam|2 Samuel,2s 2sam|1 Reyes,1r 1re|2 Reyes,2r 2re|1 Crónicas,1cr 1cro|2 Crónicas,2cr 2cro|Esdras,esd|Nehemías,neh ne|Ester,est|Job,jb|Salmos,sal salmo sl ps|Proverbios,pr prov prv|Eclesiastés,ec ecl|Cantares,cnt cant cantar|Isaías,is isa|Jeremías,jer jr|Lamentaciones,lam lm|Ezequiel,ez eze|Daniel,dn dan|Oseas,os|Joel,jl|Amós,am|Abdías,abd|Jonás,jon|Miqueas,mi miq|Nahúm,nah|Habacuc,hab|Sofonías,sof|Hageo,hag|Zacarías,zac|Malaquías,mal|Mateo,mt mat|Marcos,mr mc mar|Lucas,lc luc|Juan,jn|Hechos,hch hech|Romanos,ro rom|1 Corintios,1co 1cor|2 Corintios,2co 2cor|Gálatas,ga gal|Efesios,ef efe|Filipenses,fil flp|Colosenses,col|1 Tesalonicenses,1ts 1tes|2 Tesalonicenses,2ts 2tes|1 Timoteo,1ti 1tim|2 Timoteo,2ti 2tim|Tito,tit|Filemón,flm|Hebreos,he heb|Santiago,stg sant|1 Pedro,1p 1pe 1ped|2 Pedro,2p 2pe 2ped|1 Juan,1jn|2 Juan,2jn|3 Juan,3jn|Judas,jud|Apocalipsis,ap apoc'.split('|').map(x => { const [n, a] = x.split(','); return { n, a: [norm(n).replace(/ /g, ''), ...a.split(' ')] }; });
const libro = t => { t = norm(t).replace(/[ .]/g, '').replace(/^iii/, '3').replace(/^ii/, '2').replace(/^i(?=co|sa|re|cr|te|ti|pe|jn|ju)/, '1').replace(/^primerade?/, '1').replace(/^segundade?/, '2'); if (t.length < 2) return 0; let i = LB.findIndex(b => b.a.includes(t)); if (i < 0 && t.length > 3) i = LB.findIndex(b => b.a[0].startsWith(t)); return i + 1; };
const RC = /((?:[123]\s?|i{1,3} |primera (?:de )?|segunda (?:de )?)?[\p{L}]{2,}\.?)\s(\d{1,3})(?:[:.,](\d{1,3})(?:\s?[-–]\s?(\d{1,3}))?)?$/iu;
const capit = new Map();
async function pasaje(b, c, v, w) {
  const k = b + '/' + c; if (!capit.has(k)) capit.set(k, fetch(`/biblia/${k}.json`).then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(e => { capit.delete(k); throw e; }));
  const vs = (await capit.get(k)).verses, n = vs.length, h = Math.min(w || v || Math.min(n, 1), n);
  if (v > n) return { cita: `${LB[b - 1].n} ${c}`, err: `Ese capítulo tiene ${n} versículos.` };
  return { cita: `${LB[b - 1].n} ${c}:${v || 1}${h > (v || 1) ? '-' + h : ''}`, tx: vs.filter(x => x.verse >= (v || 1) && x.verse <= h).map(x => x.text.replace(/¶/g, '').trim()).join(' ') };
}
const VS = '20/16/3 20/21/5 20/6/6 20/10/4 20/12/24 20/13/4 20/14/23 20/22/29 21/9/10 21/11/4 51/3/23 48/6/9 46/15/58 50/4/13 6/1/9 19/90/12 19/90/17 49/5/15/16 59/1/22 55/1/7 23/40/31 42/14/28 42/16/10 40/6/33 58/12/1 16/2/18 35/2/2 45/12/11 19/37/5 19/118/24'.split(' ');
// Cada frase se comprobó en la obra que cita. No agregar ninguna sin encontrarla antes en su fuente
const FR = [
  ['La diligencia es madre de la buena ventura.', 'Cervantes', 'Don Quijote, II, 43'],
  ['Maneja tu trabajo; que él no te maneje a ti.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['¡Como si se pudiera matar el tiempo sin herir la eternidad!', 'Henry David Thoreau', 'Walden'],
  ['Un hoy vale por dos mañanas.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['Simplemente empiezas. No hay un método mágico para empezar.', 'Arnold Bennett', 'Cómo vivir con 24 horas al día'],
  ['¿Amas la vida? Entonces no malgastes el tiempo, porque de él está hecha la vida.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['Hay tiempo para todo en el día si haces una sola cosa a la vez.', 'Lord Chesterfield', 'Cartas a su hijo'],
  ['El tiempo perdido no se vuelve a encontrar.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['No es que tengamos poco tiempo, es que perdemos mucho.', 'Séneca', 'De la brevedad de la vida, 1'],
  ['Nada grande se produce de repente.', 'Epicteto', 'Disertaciones, I, 15'],
  ['No actúes como si tuvieras diez mil años por delante.', 'Marco Aurelio', 'Meditaciones, IV, 17'],
  ['Escribe en tu corazón que cada día es el mejor día del año.', 'Ralph Waldo Emerson', 'Sociedad y soledad'],
  ['La riqueza perdida se repone con trabajo; el tiempo perdido se va para siempre.', 'Samuel Smiles', 'Ayúdate'],
  ['Mientras se aplaza, la vida pasa.', 'Séneca', 'Cartas a Lucilio, 1'],
  ['Vuelve automáticas, cuanto antes, tantas acciones útiles como puedas.', 'William James', 'Charlas a los maestros'],
  ['Simplifica, simplifica.', 'Henry David Thoreau', 'Walden'],
  ['Pequeños golpes derriban grandes robles.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['La mayoría de los que se arruinan, se arruinan por intentar demasiado.', 'Arnold Bennett', 'Cómo vivir con 24 horas al día'],
  ['El que no madruga con el sol, no goza del día.', 'Cervantes', 'Don Quijote, II, 43'],
  ['La pereza lo hace todo difícil; el trabajo, todo fácil.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['Todo nos es ajeno; solo el tiempo es nuestro.', 'Séneca', 'Cartas a Lucilio, 1'],
  ['La llave que se usa siempre brilla.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['Como pasamos los días es, por supuesto, como pasamos la vida.', 'Annie Dillard', 'The Writing Life'],
  ['Tu mente es para tener ideas, no para guardarlas.', 'David Allen', 'Getting Things Done'],
  ['A la larga, solo damos en el blanco al que apuntamos.', 'Henry David Thoreau', 'Walden'],
  ['Quien empieza ya tiene hecha la mitad. Atrévete a saber: empieza.', 'Horacio', 'Epístolas, I, 2'],
  ['No subes al nivel de tus metas; caes al nivel de tus sistemas.', 'James Clear', 'Hábitos atómicos'],
  ['Lo que merece hacerse, merece hacerse bien.', 'Lord Chesterfield', 'Cartas a su hijo'],
  ['El tiempo es el recurso más escaso, y si no se administra, nada más puede administrarse.', 'Peter Drucker', 'El ejecutivo eficaz'],
  ['Emplea bien tu tiempo si quieres ganar descanso.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['Aférrate a la tarea de hoy y dependerás menos de la de mañana.', 'Séneca', 'Cartas a Lucilio, 1'],
  ['Nunca dejes para mañana lo que puedes hacer hoy.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['La provisión de tiempo es, en verdad, un milagro diario.', 'Arnold Bennett', 'Cómo vivir con 24 horas al día'],
  ['No se ganó Zamora en una hora.', 'Cervantes', 'Don Quijote, II, 71'],
  ['Si el tiempo es lo más valioso, perderlo es el mayor derroche.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['Solo amanece el día para el que estamos despiertos.', 'Henry David Thoreau', 'Walden'],
  ['No hay ganancia sin esfuerzo.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['Todo hábito se mantiene y crece con las acciones que le corresponden.', 'Epicteto', 'Disertaciones, II, 18'],
  ['No hagas nada más que lo necesario.', 'Marco Aurelio', 'Meditaciones, IV, 24'],
  ['La recompensa de algo bien hecho es haberlo hecho.', 'Ralph Waldo Emerson', 'Ensayos'],
  ['La forma más corta de hacer muchas cosas es hacer una sola a la vez.', 'Samuel Smiles', 'Ayúdate'],
  ['Estar en todas partes es no estar en ninguna.', 'Séneca', 'Cartas a Lucilio, 2'],
  ['Nadie más infeliz que aquel en quien nada es hábito, salvo la indecisión.', 'William James', 'Charlas a los maestros'],
  ['Quien se levanta tarde tiene que correr todo el día.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['La atención firme a un solo objeto es señal segura de un gran talento.', 'Lord Chesterfield', 'Cartas a su hijo'],
  ['Con tiempo, todo es posible; sin él, nada.', 'Arnold Bennett', 'Cómo vivir con 24 horas al día'],
  ['Más vale un toma que dos te daré.', 'Cervantes', 'Don Quijote, II, 7'],
  ['La gota constante desgasta la piedra.', 'Benjamin Franklin', 'El camino a la riqueza'],
  ['El costo de una cosa es la cantidad de vida que hay que dar a cambio.', 'Henry David Thoreau', 'Walden'],
  ['Ningún viento es favorable para quien no sabe a qué puerto va.', 'Séneca', 'Cartas a Lucilio, 71'],
  ['Como no tienes seguro ni un minuto, no desperdicies una hora.', 'Benjamin Franklin', 'El camino a la riqueza']
];
const nDia = d => Math.round(day(d) / 864e5) + (S.otra?.[0] === d ? S.otra[1] : 0);
