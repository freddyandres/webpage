// El prisma: la tilde del logo, en 3D, con los proyectos adentro. WebGL directo, sin librerías.
// Sin WebGL, la página muestra las imágenes normales.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const arts = $$('.proyecto'), cv = $('#prisma');
  let activo = -1;

  // ---- barra clara sobre las secciones oscuras
  const barra = $('.barra'), oscura = $('.tecnologia');
  const secciones = $$('main > section, footer');
  const pintarBarra = () => {
    const s = secciones.findLast(e => e.getBoundingClientRect().top < 36) || secciones[0];
    barra.classList.toggle('oscura', s === oscura);
    barra.style.background = s === secciones[0] || s.className === 'proyectos' ? 'var(--niebla)' : getComputedStyle(s).backgroundColor;
  };
  addEventListener('scroll', pintarBarra, { passive: true }); pintarBarra();

  // ---- sonido: una nota por proyecto, apagado hasta que la persona lo pida
  const bs = $('#sonido'); let ac = null, salida, suena = false;
  const ESCALA = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79];
  const nota = (m, t = 0, g = .22) => {
    const f = 440 * 2 ** ((m - 69) / 12), a = ac.currentTime + t;
    [[1, 1, 1.6], [3.93, .28, .35], [.5, .45, 2.2]].forEach(([k, v, d]) => {
      const o = ac.createOscillator(), e = ac.createGain();
      o.frequency.value = f * k; e.gain.setValueAtTime(0, a); e.gain.linearRampToValueAtTime(g * v, a + .006); e.gain.exponentialRampToValueAtTime(.0001, a + d);
      o.connect(e).connect(salida); o.start(a); o.stop(a + d + .05);
    });
  };
  const tocar = i => { if (!suena) return; const n = ESCALA[i]; nota(n); nota(n + 7, .11, .13); nota(n + 12, .22, .1); };
  bs.hidden = !(window.AudioContext);
  bs.onclick = () => {
    if (!ac) {
      ac = new AudioContext(); salida = ac.createGain(); salida.gain.value = .7;
      const eco = ac.createDelay(1), vuelta = ac.createGain(); eco.delayTime.value = .33; vuelta.gain.value = .32;
      salida.connect(ac.destination); salida.connect(eco); eco.connect(vuelta).connect(eco); vuelta.connect(ac.destination);
    }
    ac.resume(); suena = !suena; bs.textContent = suena ? bs.dataset.off : bs.dataset.on; tocar(Math.max(0, activo));
  };

  const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return;
  const compilar = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, compilar(gl.VERTEX_SHADER, `
    attribute vec3 p,n; uniform vec2 vista,centro,giro; uniform vec3 tam; uniform float sesgo; varying vec3 vn; varying vec2 uv; varying vec2 vp;
    void main(){
      vec3 v=vec3(p.x*tam.x+sesgo*p.y*tam.y,p.y*tam.y,p.z*tam.z), m=normalize(vec3(n.x,n.y-sesgo*n.x,n.z));
      vp=p.xy; float ancho=tam.x+abs(sesgo)*tam.y; uv=vec2(v.x/ancho+.5,.5-p.y);
      float a=cos(giro.y),b=sin(giro.y),c=cos(giro.x),d=sin(giro.x);
      v=vec3(a*v.x+b*v.z,v.y,-b*v.x+a*v.z); m=vec3(a*m.x+b*m.z,m.y,-b*m.x+a*m.z);
      v=vec3(v.x,c*v.y-d*v.z,d*v.y+c*v.z); vn=vec3(m.x,c*m.y-d*m.z,d*m.y+c*m.z);
      float w=1.-v.z/1800.; gl_Position=vec4((v.xy+centro*w)*2./vista,-v.z/3000.*w,w);
    }`));
  gl.attachShader(pr, compilar(gl.FRAGMENT_SHADER, `
    precision highp float; varying vec3 vn; varying vec2 uv,vp; uniform sampler2D ta,tb; uniform vec2 ra,rb; uniform vec3 tam; uniform float mezcla,frente,sesgo;
    vec3 cubrir(sampler2D t,vec2 r){ float q=(tam.x+abs(sesgo)*tam.y)/tam.y, k=r.x/r.y; vec2 e=k>q?vec2(q/k,1.):vec2(1.,k/q); return texture2D(t,(uv-.5)*e+.5).rgb; }
    void main(){
      vec3 N=normalize(vn); vec3 col;
      if(frente>.5){
        float corte=smoothstep(-.02,.02,mezcla*1.04-.02-(vp.x+.5));
        col=mix(cubrir(ta,ra),cubrir(tb,rb),mezcla<=0.?0.:mezcla>=1.?1.:corte);
        vec2 borde=(.5-abs(vp))*tam.xy; float f=1.-smoothstep(5.,6.5,min(borde.x,borde.y));
        col=mix(col,mix(vec3(0.,.64,.42),vec3(.45,.95,.75),.5+vp.y),f*smoothstep(.02,.25,sesgo));
      } else {
        float luz=max(dot(N,normalize(vec3(-.45,.8,.5))),0.);
        col=mix(vec3(0.,.27,.2),vec3(.1,.83,.57),luz)+.18*pow(luz,6.);
        col*=.86+.14*sin((vp.y+vp.x)*7.);
      }
      gl_FragColor=vec4(col,1.);
    }`));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return; }
  gl.useProgram(pr);
  const U = Object.fromEntries(['vista', 'centro', 'giro', 'tam', 'sesgo', 'ta', 'tb', 'ra', 'rb', 'mezcla', 'frente'].map(k => [k, gl.getUniformLocation(pr, k)]));
  // caja unidad: primero la cara del frente y luego las demás
  const d = [];
  [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1]].forEach(n => {
    const u = n[0] ? [0, 1, 0] : [1, 0, 0], w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
    [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { for (let i = 0; i < 3; i++) d.push((n[i] + a * u[i] + b * w[i]) / 2); d.push(...n); });
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
  ['p', 'n'].forEach((k, i) => { const l = gl.getAttribLocation(pr, k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, i * 12); });
  gl.enable(gl.DEPTH_TEST); gl.uniform1i(U.ta, 0); gl.uniform1i(U.tb, 1);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

  // ---- imágenes y videos
  const ext = document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E"') ? 'mp4' : 'webm';
  const P = arts.map((el, i) => {
    const o = { el, i, pantalla: $('.pantalla', el), r: el.classList.contains('vertical') ? [460, 1000] : [832, 520], tex: gl.createTexture(), v: null, lista: false };
    gl.bindTexture(gl.TEXTURE_2D, o.tex);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([6, 49, 42]));
    const im = new Image(); im.onload = () => { if (!o.lista) subir(o, im); pedir(); }; im.src = `/media/${el.dataset.id}.jpg`;
    return o;
  });
  const subir = (o, f) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f); };
  const usar = (o, si) => {
    if (quieto) return;
    if (si && !o.v) { const v = o.v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = `/media/${o.el.dataset.id}.${ext}`; }
    if (!o.v) return;
    if (si) { if (o.v.paused) o.v.play().catch(() => {}); if (o.v.readyState > 1) { subir(o, o.v); o.lista = true; } }
    else if (!o.v.paused) o.v.pause();
  };

  // ---- medidas
  const raiz = document.documentElement; raiz.classList.add('gl');
  const palabra = $('.portada .palabra svg'), lema = $('.lema'), SESGO = .576;
  let A, Al, chico, M = {};
  const medir = () => {
    A = raiz.clientWidth; Al = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = A * dpr; cv.height = Al * dpr; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.vista, A, Al);
    const y = scrollY, w = palabra.getBoundingClientRect(), k = w.width / 4183; chico = A <= 860;
    const x0 = w.left + (3366 - 60) * k, base = w.top + y + (170 + 160) * k, techo = chico ? lema.getBoundingClientRect().bottom + y + 26 : 84;
    const sesgo = chico ? .36 : SESGO, h = Math.max(60, chico ? Math.min(base - techo, A * .62) : base - techo);
    const ancho = chico ? Math.max(60, A - x0 - h * sesgo - 26) : Math.max(167 * k, Math.min(A * .235, A - x0 - h * sesgo - 24));
    M.portada = { x: x0 + ancho / 2 + h * sesgo / 2, y: base - h / 2, w: ancho, h, s: sesgo };
    M.p = P.map(o => { const r = o.pantalla.getBoundingClientRect(), a = o.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + y + r.height / 2, w: r.width, h: r.height, c: a.top + y + a.height / 2 }; });
    pedir();
  };

  // ---- cuadro
  const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
  const CICLO = [1, 3, 4, 5, 2].filter(i => P[i]); let raton = [0, 0], suaveR = [0, 0], cicloT = 0, previo = 0, pedido = 0;
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(cuadro); };
  const pintar = (o, c, oB, mz) => {
    gl.uniform2f(U.centro, c.x - A / 2, Al / 2 - c.y); gl.uniform3f(U.tam, c.w, c.h, c.d); gl.uniform1f(U.sesgo, c.s); gl.uniform2f(U.giro, c.gx, c.gy);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (oB || o).tex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tex);
    gl.uniform2fv(U.ra, o.r); gl.uniform2fv(U.rb, (oB || o).r); gl.uniform1f(U.mezcla, mz || 0);
    gl.uniform1f(U.frente, 1); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.uniform1f(U.frente, 0); gl.drawArrays(gl.TRIANGLES, 6, 30);
  };
  function cuadro(t) {
    pedido = 0; const dt = Math.min(60, t - previo); previo = t; const y = scrollY;
    if (document.hidden) return;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (oscura.getBoundingClientRect().top < 0) { P.forEach(o => usar(o, false)); return; }
    for (const i of [0, 1]) suaveR[i] += (raton[i] - suaveR[i]) * (1 - Math.exp(-dt / 140));
    const viaje = suave(0.05, .85, y / Math.max(1, M.p[0].c - Al / 2)), enUso = new Set();
    // proyectos: se enderezan al llegar al centro y siguen la diagonal de la tilde al irse
    let cerca = 0, dist = 9; const cola = [];
    M.p.forEach((m, i) => {
      const o = (m.c - Al / 2 - y) / Al, a = Math.abs(o); if (a < dist) { dist = a; cerca = i; }
      if (a > 1.35 || (!i && viaje < 1)) return;
      const q = Math.sign(o) * suave(.16, 1, a) , s = suave(.16, .6, a), dy = chico ? o * Al : q * Al * 1.02;
      const c = quieto ? { x: m.x, y: m.y - y, w: m.w, h: m.h, d: 1, s: 0, gx: 0, gy: 0 }
        : { x: m.x - (chico ? 0 : dy * SESGO * .55), y: m.y - m.c + Al / 2 + dy, w: m.w * mix(1, .72, s), h: m.h, d: mix(26, 70, s), s: SESGO * s, gx: -suaveR[1] * .07 + q * .12, gy: suaveR[0] * .13 - s * .38 };
      cola.push([i, c]); if (a < .8) enUso.add(i);
    });
    if (viaje < 1) {
      const a = M.portada, b = M.p[0], v = quieto ? 0 : viaje;
      const c = { x: mix(a.x, b.x, v), y: mix(a.y - y, chico ? b.y - y : b.y - b.c + Al / 2, v), w: mix(a.w, b.w, v), h: mix(a.h, b.h, v), d: mix(64, 26, v), s: a.s * (1 - suave(.45, 1, v)), gx: -suaveR[1] * .06, gy: mix(-.2, 0, v) + suaveR[0] * .12 + (quieto ? 0 : Math.sin(v * Math.PI) * .5) };
      if (quieto) { pintar(P[CICLO[0]], c); if (y > 0 && !cola.some(q => q[0] === 0)) pintar(P[0], { x: b.x, y: b.y - y, w: b.w, h: b.h, d: 1, s: 0, gx: 0, gy: 0 }); }
      else {
        cicloT += dt / 3600; const n = Math.floor(cicloT), f = cicloT - n, A1 = CICLO[n % CICLO.length], B1 = CICLO[(n + 1) % CICLO.length], fin = suave(.3, .5, v);
        enUso.add(A1); if (f > .55) enUso.add(B1); if (y > 0) enUso.add(0);
        fin > 0 ? pintar(P[A1], c, P[0], fin) : pintar(P[A1], c, P[B1], suave(.76, 1, f));
      }
    }
    P.forEach((o, i) => usar(o, enUso.has(i)));
    cola.forEach(([i, c]) => pintar(P[i], c));
    const nuevo = y > Al * .5 ? cerca : -1; if (nuevo !== activo) { activo = nuevo; if (nuevo >= 0) tocar(nuevo); }
    if (!quieto) pedir();
  }
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') raton = [e.clientX / A * 2 - 1, e.clientY / Al * 2 - 1]; }, { passive: true });
  addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', medir); document.addEventListener('visibilitychange', pedir);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); raiz.classList.remove('gl'); });
  document.fonts.ready.then(medir); new ResizeObserver(medir).observe(document.body); medir();
})();
