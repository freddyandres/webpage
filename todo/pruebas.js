// Pruebas en navegador real. Uso: node pruebas.js http://localhost:4103   (necesita playwright)
const { chromium } = require('playwright'), assert = require('assert');
const URL_ = process.argv[2] || 'http://localhost:4103', HORA = '2026-12-31T10:24:00-05:00', T = '2026-12-31', M = '2027-01-01', n = +new Date(HORA);
const e = (id, o) => ({ id, k: 'e', title: id, st: 'next', at: n - 1e6, up: n - 1e6, tags: [], area: 't', due: '', ...o });
let navegador; const res = [];
async function abrir(datos = [], op = {}) {
  const { hora = HORA, movil, sw, ...r } = op, c = await navegador.newContext({ viewport: movil ? { width: 390, height: 844 } : { width: 1360, height: 860 }, isMobile: !!movil, hasTouch: !!movil, locale: 'es-CO', timezoneId: 'America/Bogota', serviceWorkers: sw ? 'allow' : 'block', acceptDownloads: true, ...r });
  const p = await c.newPage(); p.setDefaultTimeout(6000); p.errores = []; p.on('pageerror', x => p.errores.push(x.message)); if (hora) await p.clock.install({ time: new Date(hora) }); await p.goto(URL_); await p.waitForFunction(() => document.querySelector('#nav button'));
  if (datos.length) { await p.evaluate(l => new Promise(ok => { const t = db.transaction('x', 'readwrite'); l.forEach(o => t.objectStore('x').put(o)); t.oncomplete = ok; }), datos); await p.reload(); await p.waitForFunction(() => document.querySelector('#nav button')); }
  p.o = id => p.evaluate(i => M.get(i), id); p.ir = async h => { await p.evaluate(h => go(h), h); await p.waitForTimeout(120); }; return p;
}
const P = []; const prueba = (t, f) => P.push([t, f]);

prueba('entiende horas, momentos y duración', async () => {
  const p = await abrir(), l = t => p.evaluate(t => { const { title, due, time, min, rep, p } = leer(t); return [title, due, time, min, rep && rep.n + rep.u, p].map(x => x ?? ''); }, t);
  const c = [
    ['Almuerzo el viernes a las 12 de la tarde', ['Almuerzo', M, '12:00', '', '', '']], ['Almuerzo el viernes a las 12 pm', ['Almuerzo', M, '12:00', '', '', '']],
    ['Revisar el servidor hoy a las 12 de la noche', ['Revisar el servidor', M, '00:00', '', '', '']], ['Llamar a Ana el lunes por la mañana', ['Llamar a Ana', '2027-01-04', '09:00', '', '', '']],
    ['Informe el martes en la mañana', ['Informe', '2027-01-05', '09:00', '', '', '']], ['Reunión el lunes a las 8 de la mañana', ['Reunión', '2027-01-04', '08:00', '', '', '']], ['Leer mañana por la noche', ['Leer', M, '19:00', '', '', '']],
    ['Llamar al banco mañana a las 9 am 15 min', ['Llamar al banco', M, '09:00', 15, '', '']], ['Estudiar inglés media hora', ['Estudiar inglés', '', '', 30, '', '']], ['Taller hora y media', ['Taller', '', '', 90, '', '']], ['Diseñar 2 horas !a', ['Diseñar', '', '', 120, '', 'A']],
    ['Sacar la pizza en 20 minutos', ['Sacar la pizza', T, '10:44', '', '', '']], ['Pagar arriendo el 5 de enero', ['Pagar arriendo', '2027-01-05', '', '', '', '']], ['Pagar luz cada mes', ['Pagar luz', T, '', '', '1m', '']], ['Gimnasio todos los lunes a las 6', ['Gimnasio', '2027-01-04', '18:00', '', '1w', '']],
    ['Planear la próxima semana', ['Planear', '2027-01-04', '', '', '', '']], ['Comprar pan', ['Comprar pan', '', '', '', '', '']], ['Cita el jueves a las 5 de la tarde', ['Cita', '2027-01-07', '17:00', '', '', '']], ['Revisar los 3 minutos de video', null],
  ];
  for (const [t, r] of c) if (r) assert.deepStrictEqual(await l(t), r, t);
});
prueba('«Ahora» elige bien', async () => {
  const q = p => p.evaluate(() => { salta.clear(); return elegir().e?.id; });
  let p = await abrir([e('reunion', { due: T, time: '10:00', min: 60 }), e('sapo', { due: T, p: 'A', frog: T, min: 50 }), e('corta', { due: T, min: 5 }), e('futura', { due: M, p: 'A' }), e('espera', { due: T, st: 'wait', p: 'A' }), e('tarde', { due: T, time: '15:00' })]);
  assert.equal(await q(p), 'reunion'); await p.evaluate(() => P('reunion', { st: 'done', doneAt: Date.now() })); assert.equal(await q(p), 'sapo');
  await p.click('[data-a=tengo][data-v="5"]'); assert.equal(await p.textContent('.mo h2'), 'corta'); await p.click('[data-a=tengo][data-v="5"]');
  await p.click('[data-a=otrat]'); assert.notEqual(await p.textContent('.mo h2'), 'sapo');
  p = await abrir([e('larga', { due: T, p: 'A', min: 120 }), e('cabe', { due: T, min: 20 }), e('junta', { due: T, time: '11:00' })]); assert.equal(await q(p), 'cabe', 'lo que no cabe antes del compromiso no va primero');
  p = await abrir([e('madre', { due: T, p: 'A' }), e('hija', { parent: 'madre' })]); assert.equal(await q(p), 'hija', 'propone el paso, no la tarea grande');
  p = await abrir(); assert.match(await p.textContent('.mo h2'), /Todo al día/);
});
prueba('foco: cuenta, pausa, sobrevive a recargar y completa', async () => {
  const p = await abrir([e('a', { due: T, min: 25 }), e('b', { due: T, min: 10 })]); await p.evaluate(() => enfoca('a')); await p.clock.runFor(5 * 6e4); assert.equal(await p.textContent('#fn'), '20:00');
  await p.click('[data-a=fpau]'); await p.clock.runFor(3 * 6e4); assert.equal(await p.textContent('#fn'), '20:00'); await p.click('[data-a=fpau]');
  await p.fill('.fo-i input', 'Comprar café'); await p.keyboard.press('Enter'); assert.ok(await p.evaluate(() => all(x => x.title === 'Comprar café' && x.st === 'in').length === 1));
  await p.keyboard.press('Escape'); await p.waitForSelector('#fop:not([hidden])'); await p.reload(); await p.waitForSelector('#fop:not([hidden])'); await p.click('#fop'); await p.clock.runFor(21 * 6e4); assert.match(await p.textContent('#fn'), /^\+/);
  await p.click('[data-a=fok]'); const a = await p.o('a'); assert.equal(a.st, 'done'); assert.ok(a.foc >= 25 && a.foc <= 27, 'minutos ' + a.foc); await p.click('.fo [data-a=foco]'); assert.match(await p.textContent('.fo h1'), /^b$/); await p.click('[data-a=fdej]'); assert.ok(await p.isHidden('#fop')); assert.deepEqual(p.errores, []);
});
prueba('acomodar el día respeta lo ocupado y la jornada, y se deshace', async () => {
  const p = await abrir([e('fija', { due: T, time: '11:00', min: 60 }), e('a', { due: T, p: 'A', min: 60 }), e('b', { due: T, min: 30 }), e('v', { due: '2026-12-29', min: 15 }), e('per', { due: T, area: 'p', min: 45 })]);
  await p.click('.cb [data-a=acomodar]'); await p.waitForTimeout(200); const l = await p.evaluate(() => ['fija', 'a', 'b', 'v', 'per'].map(i => { const x = M.get(i); return [i, x.due, aMin(x.time), x.min]; }));
  for (const [i, d, h, m] of l) { assert.equal(d, T, i); assert.ok(i === 'fija' || h >= 10 * 60 + 24, i); for (const [j, , g, q] of l) if (i !== j) assert.ok(h + m <= g || g + q <= h, `${i} se cruza con ${j}`); }
  assert.ok(l[4][2] >= 18 * 60, 'lo personal va después de la jornada'); assert.match(p.url(), /horas-/); await p.click('#toast button'); assert.equal((await p.o('a')).time || '', ''); assert.equal((await p.o('v')).due, '2026-12-29');
});
prueba('calendario: arrastrar, cambiar duración y crear con el mouse', async () => {
  const p = await abrir([e('suelta', { due: T, min: 30 }), e('fija', { due: T, time: '11:00', min: 60 })]); await p.ir('semana-' + T);
  const caja = async s => { for (let i = 0; i < 20; i++) { const b = await p.locator(s).first().boundingBox(); if (b) return b; await p.waitForTimeout(50); } throw new Error('no se ve ' + s); }, lleva = async (s, x, y) => { const b = await caja(s); await p.mouse.move(b.x + 20, b.y + 8); await p.mouse.down(); await p.mouse.move(b.x + 40, b.y + 20, { steps: 3 }); await p.mouse.move(x, y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(450); };
  let g = await caja(`.co[data-d="${M}"]`); await lleva('.sh .ev', g.x + 30, g.y + 13 * 56 + 10); let s = await p.o('suelta'); assert.deepEqual([s.due, s.time], [M, '13:00']);
  g = await caja(`.co[data-d="${T}"]`); await lleva('.co .ev[data-id=fija]', g.x + 20, g.y + 14.5 * 56 + 8); s = await p.o('fija'); assert.deepEqual([s.due, s.time, s.min], [T, '14:30', 60]);
  const t = await caja('.ev[data-id=fija] .tir'); await p.mouse.move(t.x + 20, t.y + 4); await p.mouse.down(); await p.mouse.move(t.x + 20, t.y + 32, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(450); assert.equal((await p.o('fija')).min, 90);
  await p.click('#toast button'); assert.equal((await p.o('fija')).min, 60, 'deshacer');
  await lleva('.co .ev[data-id=fija]', g.x + 20, (await caja(`.sh[data-d="${T}"]`)).y + 12); assert.equal((await p.o('fija')).time, '');
  assert.ok(!(await p.evaluate(() => $('sheet').open)), 'arrastrar no abre la tarea'); await p.mouse.click(g.x + 60, g.y + 12 * 56 + 30); await p.waitForSelector('#ct'); await p.fill('#ct', 'Almorzar'); await p.keyboard.press('Enter'); const x = await p.evaluate(() => all(x => x.title === 'Almorzar')[0]); assert.deepEqual([x.due, x.time], [T, '12:30']);
  await p.keyboard.press('Escape'); await p.ir('mes-' + T); g = await caja('.cel[data-d="2026-12-24"]'); await lleva('.cel .ev[data-id=suelta]', g.x + 40, g.y + 60); s = await p.o('suelta'); assert.deepEqual([s.due, s.time], ['2026-12-24', '13:00']); assert.deepEqual(p.errores, []);
});
prueba('calendario y lista con el dedo: mantener, deslizar y desplazar', async () => {
  const p = await abrir([e('a', { due: T, min: 30 }), e('b', { due: T }), e('c', { due: T })], { movil: 1 }), cd = await p.context().newCDPSession(p), toca = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await p.ir('horas-' + T); let b = await p.locator('.sh .ev[data-id=a]').boundingBox(), g = await p.locator('.co').boundingBox(); await toca('touchStart', b.x + 40, b.y + 10); await p.clock.runFor(500); await p.waitForTimeout(80); for (let i = 1; i < 9; i++) await toca('touchMove', b.x + 40, b.y + 10 + i * (g.y + 12 * 56 + 10 - b.y - 10) / 8); await toca('touchEnd'); await p.waitForTimeout(400); let a = await p.o('a'); assert.deepEqual([a.due, a.time], [T, '12:00']);
  await p.ir('dia-' + T); const desl = async (id, dx) => { await p.locator(`.t[data-id=${id}]`).first().scrollIntoViewIfNeeded(); const b = await p.locator(`.t[data-id=${id}]`).first().boundingBox(); const y = b.y + 20, x = 190; await toca('touchStart', x, y); for (let i = 1; i < 9; i++) await toca('touchMove', x + dx * i / 8, y + 1); await toca('touchEnd'); await p.clock.runFor(600); await p.waitForTimeout(300); };
  await desl('b', 140); assert.equal((await p.o('b')).st, 'done'); await desl('c', -140); assert.equal((await p.o('c')).due, M); assert.ok(!(await p.evaluate(() => $('sheet').open))); assert.deepEqual(p.errores, []);
});
prueba('las repeticiones se ven en el calendario y se completan', async () => {
  const p = await abrir([e('r', { due: T, time: '08:00', rep: { n: 1, u: 'w' } }), e('m', { due: T, rep: { n: 1, u: 'm', dom: 31 } })]); await p.ir('mes-2027-01-15'); assert.equal(await p.locator('.cel .ev.gh[data-id=r]').count(), 4); assert.equal(await p.locator('.cel[data-d="2027-01-31"] .ev.gh[data-id=m]').count(), 1);
  await p.ir('mes-2027-02-15'); assert.equal(await p.locator('.cel[data-d="2027-02-28"] .ev.gh[data-id=m]').count(), 1); await p.evaluate(() => completar('r')); assert.equal((await p.o('r')).due, '2027-01-07');
});
prueba('cerrar el día pasa lo pendiente y elige la primera de mañana', async () => {
  const p = await abrir([e('a', { due: T, frog: T, time: '15:00' }), e('b', { due: T }), e('c', { due: M })]); await p.click('[data-a=cierre]'); await p.click('[data-a=csel][data-id=b]'); await p.click('[data-a=cpri][data-id=c]'); await p.click('#box .pri');
  const [a, b, c] = [await p.o('a'), await p.o('b'), await p.o('c')]; assert.deepEqual([a.due, a.frog, b.due, c.frog], [M, '', T, M]); await p.click('#toast button'); assert.deepEqual([(await p.o('a')).due, (await p.o('a')).frog], [T, T]);
});
prueba('la papelera devuelve proyectos con sus tareas, hábitos y subtareas', async () => {
  const p = await abrir([{ id: 'p', k: 'p', name: 'Obra', area: 't', at: n, up: n, tags: [] }, e('a', { proj: 'p' }), e('s', { parent: 'a', proj: 'p' }), { id: 'h', k: 'h', name: 'Leer', area: 'p', at: n, up: n, log: { [T]: 1 } }, e('x', {}), e('y', { parent: 'x' })]);
  await p.ir('proyecto-p'); await p.click('[data-a=pdel]'); await p.click('#box .pri'); await p.evaluate(() => { P('h', { del: Date.now() }); A.del({ dataset: { id: 'x' } }); }); await p.ir('papelera'); assert.equal(await p.locator('#view [data-a=rest]').count(), 3, 'uno por cada cosa borrada');
  for (const i of ['p', 'h', 'x']) { await p.click(`[data-a=rest][data-id=${i}]`); await p.waitForTimeout(60); } for (const i of ['p', 'a', 's', 'h', 'x', 'y']) assert.ok(!(await p.o(i)).del, i); assert.equal((await p.o('a')).proj, 'p'); assert.equal((await p.o('y')).parent, 'x'); assert.match(await p.textContent('#view'), /Está vacía/); assert.deepEqual(p.errores, []);
});
prueba('datos de la versión anterior se abren igual y la copia va y vuelve', async () => {
  const viejos = [e('a', { due: T, p: 'B', time: '15:30', tags: ['x'] }), e('raro', { due: T, time: undefined, tags: undefined }), { id: 'd-t-' + T, k: 'e', title: '', st: '', day: T, area: 't', at: n, up: n, tags: [], blocks: [{ i: '1', t: 'p', x: 'Apunte' }, { i: '2', t: 'todo', x: 'a', ref: 'a' }] }, { id: 'ajustes', k: 's', mode: 't', cerr: [], copia: n }];
  const p = await abrir(viejos); for (const h of ['dia-' + T, 'horas-' + T, 'semana-' + T, 'mes-' + T, 'trimestre-' + T, 'notas', 'explorar', 'datos', 'papelera', 'habitos', 'lista-imp', 'lista-done', 'etiqueta-x', 'cal', 'nota-zz', 'dia-2026-99-99', 'constructor']) await p.ir(h); assert.deepEqual(p.errores, []);
  assert.equal(await p.evaluate(() => S.mode), 't'); await p.ir('datos'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=expj]')]); const f = await d.path(), q = await abrir(); await q.ir('datos'); await q.setInputFiles('#imp', { name: 'copia.json', mimeType: 'application/json', buffer: require('fs').readFileSync(f) }); await q.waitForFunction(() => M.has('a')); assert.equal((await q.o('a')).time, '15:30'); assert.equal((await q.o('d-t-' + T)).blocks.length, 2);
});
prueba('teclado: capturar, buscar, foco visible y cuadros', async () => {
  const p = await abrir([e('Pagar la luz', { id: 'luz', due: T })]); await p.keyboard.press('n'); await p.keyboard.type('Escribir a Marta mañana 9 am'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); assert.equal(await p.evaluate(m => all(x => x.title === 'Escribir a Marta' && x.due === m && x.time === '09:00').length, M), 1);
  await p.keyboard.press('/'); await p.keyboard.type('luz'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); assert.ok(await p.evaluate(() => $('sheet').open && H === 'luz')); await p.keyboard.press('Escape'); await p.keyboard.press('c'); await p.waitForTimeout(150); assert.match(p.url(), /semana-/); await p.keyboard.press('Control+k'); await p.keyboard.type('zapatos'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); assert.equal(await p.inputValue('#ct'), 'zapatos'); assert.deepEqual(p.errores, []);
});
prueba('el aviso no se pierde al cambiar de cuadro', async () => {
  const p = await abrir([e('a', { due: T }), e('s1', { parent: 'a' }), e('s2', { parent: 'a' })]); await p.evaluate(() => hoja('a')); await p.click('#sheet .t[data-id=s1] .ck'); await p.waitForTimeout(500); await p.click('#sheet .t[data-id=s2] .tx'); await p.waitForTimeout(100); await p.click('[data-a=hok]'); await p.waitForTimeout(200); assert.ok(await p.evaluate(() => !!$('toast'))); assert.deepEqual(p.errores, []);
});
prueba('avisa a la hora mientras está abierta', async () => {
  const p = await abrir([e('cita', { due: T, time: '10:30' }), { id: 'ajustes', k: 's', mode: '', avi: '5' }]); await p.clock.runFor(63e3); assert.match(await p.textContent('#toast'), /5 min: cita/); await p.click('#toast button'); assert.ok(await p.evaluate(() => H === 'cita'));
});
prueba('sin conexión: abre, escribe, completa, calendario y versículo', async () => {
  const p = await abrir([e('a', { due: T })], { sw: 1, hora: null }), c = p.context(); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(async () => { const k = (await caches.keys()).find(x => x.startsWith('todo-')); return k && (await (await caches.open(k)).keys()).length >= 18; });
  await p.ir('actualidad'); await p.waitForSelector('.nw'); await c.setOffline(true); await p.goto(URL_ + '/'); await p.waitForSelector('.tit h1'); assert.ok(await p.isVisible('#red'), 'dice que no hay conexión'); assert.ok(await p.evaluate(() => document.fonts.load('16px Archivo').then(f => f.length > 0)), 'la letra está guardada'); assert.ok((await p.textContent('#vs')).length > 20);
  await p.evaluate(() => captura()); await p.fill('#ct', 'Escrita sin internet hoy a las 11 pm'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.evaluate(() => completar('a')); await p.ir('cal'); await p.reload(); await p.waitForSelector('.rj'); assert.equal(await p.evaluate(() => all(x => x.title === 'Escrita sin internet').length), 1); assert.equal((await p.o('a')).st, 'done');
  await p.ir('actualidad'); await p.waitForSelector('.nw'); await p.ir('datos'); await p.waitForFunction(() => /Puedes abrir la app/.test($('view').textContent)); const q = await c.newPage(); await q.goto(URL_ + '/#notas'); await q.waitForSelector('.tit h1'); await c.setOffline(false); await p.waitForFunction(() => $('red').hidden); assert.deepEqual(p.errores, []);
});
(async () => { navegador = await chromium.launch(); const f = process.argv[3];
  await Promise.all(P.filter(x => !f || x[0].includes(f)).map(async ([t, fn]) => { try { await fn(); res.push(['bien', t]); } catch (x) { res.push(['FALLA', t + '\n   ' + String(x.stack || x).split('\n').slice(0, 14).join('\n   ')]); } }));
  await navegador.close(); res.sort().forEach(r => console.log(...r)); process.exit(res.some(r => r[0] !== 'bien') ? 1 : 0); })();
