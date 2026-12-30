// El prisma: la tilde del logo, en 3D, con los proyectos adentro. WebGL directo, sin librerías.
// Sin WebGL, la página muestra las imágenes normales.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, raiz = document.documentElement;
  const arts = $$('.proyecto'), cv = $('#prisma');
  let activo = -1;
  raiz.classList.add('js');

  // ---- el logo: «bacán» lleva la tilde en la a; cuando llega «ía», salta a la í y toma su color
  const saltar = svg => {
    const paso = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a))), onda = x => Math.sin(Math.PI * x), T = 2350, cuadros = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60 * T, sube = 1 - Math.pow(1 - paso(t, 150, 1000), 5), j = paso(t, 1420, 2060), e = j < .5 ? 2 * j * j : 1 - 2 * (1 - j) * (1 - j), c = paso(j, .35, .65);
      cuadros.push({ transform: `translate(${-1130 * (1 - e)}px,${1100 * (1 - sube) - 2480 * j * (1 - j) + 60 * onda(paso(t, 2060, T))}px) rotate(${-16 * Math.sin(j * Math.PI * 2)}deg) scaleY(${1 - .24 * onda(paso(t, 1150, 1440))})`, fill: `rgb(255,${255 - 61 * c},${255 - 224 * c})` });
    }
    const listo = () => svg.classList.add('puesta');
    return $('.tilde', svg).animate(cuadros, { duration: T, fill: 'backwards' }).finished.then(listo, listo);
  };

  // ---- textos: entran una sola vez, cuando se ven
  const ver = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); if (e.target.tagName === 'FOOTER' && !quieto) saltar($('.palabra svg', e.target)); } }), { rootMargin: '0px 0px -22% 0px' });
  $$('.ficha, .tecnologia, .nombre, footer').forEach(e => ver.observe(e));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    raiz.classList.add('lista'); const llega = () => raiz.classList.add('salto');
    quieto ? llega() : saltar($('.portada .palabra svg')).then(llega);
  }));

  // ---- barra: se guarda al bajar y vuelve al subir
  const barra = $('.barra'), portada = $('.portada'), proyectos = $('.proyectos'), oscura = $('.tecnologia'), nombre = $('.nombre'), indice = $('.indice'), marcas = $$('a', indice);
  let yAntes = scrollY;
  const pintarBarra = () => {
    const y = scrollY, enClaro = oscura.getBoundingClientRect().top < 36 && nombre.getBoundingClientRect().bottom > 36;
    if (Math.abs(y - yAntes) > 4) { barra.classList.toggle('fuera', y > yAntes && y > 90 && !barra.matches(':focus-within')); yAntes = y; }
    barra.classList.toggle('clara', enClaro); barra.classList.toggle('sobre', y > 90);
    const r = proyectos.getBoundingClientRect(); indice.classList.toggle('visible', r.top < innerHeight * .4 && r.bottom > innerHeight * .8);
  };
  addEventListener('scroll', pintarBarra, { passive: true }); pintarBarra();
  barra.addEventListener('focusin', () => barra.classList.remove('fuera'));
  const activar = i => { activo = i; marcas.forEach((m, k) => k === i ? m.setAttribute('aria-current', 'true') : m.removeAttribute('aria-current')); if (i >= 0) tocar(i); };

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

  // ---- el fondo: ondas de luz, en el color de lo que se está viendo
  let tono = [13, 28, 94], raton = [0, 0], avisar = () => {};
  (() => {
    const lz = $('#luz'), g = lz.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!g) return;
    const pg = g.createProgram(), pie = $('footer');
    [[g.VERTEX_SHADER, 'attribute vec2 p; void main(){gl_Position=vec4(p,0.,1.);}'], [g.FRAGMENT_SHADER, `
      precision highp float; uniform vec2 v,m; uniform vec3 c; uniform float t,y;
      float azar(vec2 q){ q=fract(q*vec2(.1031,.1030)); q+=dot(q,q.yx+33.33); return fract((q.x+q.y)*q.x); }
      // un pliegue de seda: sube suave, cae un poco más rápido y nunca hace filo
      float pliegue(float x,float k){ return pow(.5+.5*sin(x+.55*sin(x)),k); }
      void main(){
        vec2 q=gl_FragCoord.xy/v.y; float a=v.x/v.y;
        vec3 noche=c*.40, viva=min(c*2.65+.015,vec3(1.));
        viva*=min(1.,sqrt(.13/dot(viva*viva,vec3(.21,.72,.07)))); // el texto blanco siempre se lee encima
        vec2 foco=vec2(a*(.74+.05*sin(t*.13))+m.x*.07,.60+.06*cos(t*.17)-m.y*.05), e=(q-foco)*vec2(min(1.,1.5/a),1.);
        float luz=exp(-dot(e,e)*2.3), baja=exp(-dot(q-vec2(.05,-.15),q-vec2(.05,-.15))*2.);
        float w=q.x*.95-q.y*.42+.20*sin(q.y*2.3+t*.15+m.x*.25)+.11*sin(q.x*2.1-t*.12+1.3)-y*.09;
        float A=pliegue(w*6.1+.7+t*.05,3.), B=pliegue(w*2.7-1.2-y*.12+.7*sin(q.y*1.4-t*.09),2.), C=pliegue(w*11.+q.y*2.2-t*.08,5.);
        vec3 col=mix(noche,c,.28+.55*luz+.25*baja);
        col+=viva*(A*.42+B*.42)*(luz*.95+baja*.34+.06);
        col+=mix(viva,vec3(1.),.25)*C*B*luz*.20;
        col*=1.-.30*smoothstep(.55,1.25,length((gl_FragCoord.xy/v-.5)*vec2(1.1,1.2)));
        col+=(azar(gl_FragCoord.xy)-.5)*.022;
        gl_FragColor=vec4(col,1.);
      }`]].forEach(([k, f]) => { const o = g.createShader(k); g.shaderSource(o, f); g.compileShader(o); g.attachShader(pg, o); });
    g.linkProgram(pg); if (!g.getProgramParameter(pg, g.LINK_STATUS)) { console.warn(g.getProgramInfoLog(pg)); return; }
    g.useProgram(pg); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(g.getAttribLocation(pg, 'p'), 2, g.FLOAT, false, 0, 0);
    const u = Object.fromEntries(['v', 'm', 'c', 't', 'y'].map(k => [k, g.getUniformLocation(pg, k)])); let antes = -1e3, rm = [0, 0], pend = 0;
    const talla = () => { lz.width = innerWidth; lz.height = innerHeight; g.viewport(0, 0, lz.width, lz.height); antes = -1e3; mover(); };
    const mover = () => { if (!pend) pend = requestAnimationFrame(cuadroLuz); };
    const cuadroLuz = t => {
      pend = 0; if (document.hidden) return;
      // solo se dibuja si se ve: arriba o en el pie
      if (oscura.getBoundingClientRect().top <= 0 && pie.getBoundingClientRect().top >= innerHeight) return;
      if (quieto || t - antes > 30) {
        antes = t; for (const i of [0, 1]) rm[i] += (raton[i] - rm[i]) * .08;
        g.uniform2f(u.v, lz.width, lz.height); g.uniform2f(u.m, rm[0], rm[1]); g.uniform3f(u.c, ...tono.map(x => x / 255)); g.uniform1f(u.t, quieto ? 4 : t / 1000 % 5000); g.uniform1f(u.y, quieto ? 0 : scrollY / innerHeight);
        g.drawArrays(g.TRIANGLES, 0, 3);
      }
      if (!quieto) mover();
    };
    raiz.classList.add('luz'); avisar = mover; talla(); addEventListener('resize', talla); addEventListener('scroll', mover, { passive: true }); document.addEventListener('visibilitychange', mover);
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') raton = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
    lz.addEventListener('webglcontextlost', () => raiz.classList.remove('luz'));
  })();

  const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return;
  const compilar = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, compilar(gl.VERTEX_SHADER, `
    attribute vec4 p; attribute vec3 q; uniform vec2 vista,centro,giro; uniform vec3 tam; uniform float sesgo,modo,aura,radio,canto; varying vec3 vn,vv; varying vec2 uv,vp;
    void main(){
      // p: esquina y dirección del arco; q: giro del borde redondeado y cara (1) o espalda (0)
      vec2 e=modo>1.5?p.xy*(.5*tam.xy+aura):p.xy*(tam.xy*.5-radio)+p.zw*(radio-canto+canto*q.x);
      vec3 n=vec3(p.zw*q.x,q.y), m=normalize(vec3(n.x,n.y-sesgo*n.x,n.z));
      vec3 v=vec3(e.x+sesgo*e.y,e.y,modo>1.5?-tam.z*.5-6.:mix(-tam.z*.5,tam.z*.5-canto+canto*q.y,q.z));
      vp=e/tam.xy; float ancho=tam.x+abs(sesgo)*tam.y; uv=vec2(v.x/ancho+.5,.5-vp.y);
      float a=cos(giro.y),b=sin(giro.y),c=cos(giro.x),d=sin(giro.x);
      v=vec3(a*v.x+b*v.z,v.y,-b*v.x+a*v.z); m=vec3(a*m.x+b*m.z,m.y,-b*m.x+a*m.z);
      v=vec3(v.x,c*v.y-d*v.z,d*v.y+c*v.z); vn=vec3(m.x,c*m.y-d*m.z,d*m.y+c*m.z); vv=v;
      float w=1.-v.z/1800.; gl_Position=vec4((v.xy+centro*w)*2./vista,-v.z/3000.*w,w);
    }`));
  gl.attachShader(pr, compilar(gl.FRAGMENT_SHADER, `
    precision highp float; const vec3 SOL=vec3(1.,.761,.122),TURQUI=vec3(.051,.110,.369); varying vec3 vn,vv; varying vec2 uv,vp; uniform sampler2D ta,tb; uniform vec2 ra,rb,vista; uniform vec3 tam; uniform float mezcla,modo,sesgo,aura,liso,fuerza,radio,canto;
    float orilla(vec2 e){ vec2 k=abs(e)-(tam.xy*.5-radio); return length(max(k,0.))+min(max(k.x,k.y),0.)-radio; }
    vec2 encaje(vec2 u,vec2 r){ float q=(tam.x+abs(sesgo)*tam.y)/tam.y, k=r.x/r.y; vec2 e=k>q?vec2(q/k,1.):vec2(1.,k/q); return (u-.5)*e+.5; }
    vec3 cubrir(sampler2D t,vec2 r,vec2 u){ return texture2D(t,encaje(u,r)).rgb; }
    // un estudio de fotografía inventado: fondo turquí, piso dorado y dos luces largas
    vec3 estudio(vec3 r){
      vec3 c=mix(TURQUI*.6,mix(SOL,TURQUI,.35),smoothstep(-.7,.9,r.y));
      c+=vec3(.95,.98,1.)*smoothstep(.12,.0,abs(r.x*.8+r.y*.6-.42))*.9;
      c+=vec3(.55,.70,1.)*smoothstep(.06,.0,abs(r.x*.8+r.y*.6+.25))*.6;
      return c;
    }
    void main(){
      if(modo>1.5){
        float d=max(orilla(vp*tam.xy),0.)/aura, a=pow(max(1.-d,0.),3.)*fuerza;
        vec3 c=mix(texture2D(ta,clamp(uv,.02,.98)).rgb,texture2D(tb,clamp(uv,.02,.98)).rgb,clamp(mezcla,0.,1.)); c*=c;
        gl_FragColor=vec4(c*a*.62,a*.62); return;
      }
      vec3 N=normalize(vn), V=normalize(vec3(-vv.xy/1800.,1.)), R=reflect(-V,N); float F=pow(1.-max(dot(N,V),0.),4.); vec3 col;
      if(modo<.5){
        float x=vp.x+.5, corte=smoothstep(-.45,.45,mezcla*1.9-.45-x), dentro=mezcla<=0.?0.:mezcla>=1.?1.:corte;
        vec2 corre=vec2(.09*(1.-mezcla),0.);
        col=mix(cubrir(ta,ra,uv-vec2(.06*mezcla,0.)*(1.-step(1.,mezcla))),cubrir(tb,rb,mezcla<=0.||mezcla>=1.?uv:uv+corre),dentro);
        vec3 E=estudio(normalize(R+vec3(vp*.5,0.)));
        col=mix(col,E,(.035+.5*F));
        float bisel=1.-smoothstep(.2,1.8,-orilla(vp*tam.xy)-canto);
        col=mix(col,mix(SOL,vec3(1.),smoothstep(-.4,.5,vp.y-vp.x*.6)),bisel*.8);
        col=mix(col,SOL,liso);
      } else {
        vec3 E=estudio(normalize(R+vec3(vp*.6,0.))); float brillo=pow(max(dot(N,normalize(vec3(-.35,.75,.62))),0.),18.);
        col=mix(E,SOL*(.66+.45*dot(E,vec3(.3,.6,.1))),.78)+vec3(1.,.95,.8)*brillo*.55;
        col=mix(col,SOL*mix(.84,1.,smoothstep(-.3,.8,N.y)),liso);
      }
      gl_FragColor=vec4(col,1.);
    }`));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return; }
  gl.useProgram(pr);
  const U = Object.fromEntries(['vista', 'centro', 'giro', 'tam', 'sesgo', 'ta', 'tb', 'ra', 'rb', 'mezcla', 'modo', 'aura', 'liso', 'fuerza', 'radio', 'canto'].map(k => [k, gl.getUniformLocation(pr, k)]));
  // una lámina de esquinas redondas y borde suave: la cara, el canto y un cuadro para el resplandor
  const d = [], punto = (c, q) => d.push(...c, ...q), ARCO = 14, borde = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach((e, c) => { for (let i = 0; i <= ARCO; i++) { const t = (c + i / ARCO) * Math.PI / 2; borde.push([...e, Math.cos(t), Math.sin(t)]); } });
  const vuelta = f => borde.forEach((c, i) => f(c, borde[(i + 1) % borde.length]));
  vuelta((a, b) => { punto([0, 0, 0, 0], [0, 1, 1]); punto(a, [0, 1, 1]); punto(b, [0, 1, 1]); });
  const CARA = d.length / 7, anillos = [0, 1, 2, 3, 4, 5, 6].map(i => [Math.sin(i * Math.PI / 12), Math.cos(i * Math.PI / 12), 1]); anillos.push([1, 0, 0]);
  for (let i = 1; i < anillos.length; i++) vuelta((a, b) => { const x = anillos[i - 1], y = anillos[i]; punto(a, x); punto(a, y); punto(b, y); punto(a, x); punto(b, y); punto(b, x); });
  const CANTO = d.length / 7 - CARA;
  [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(e => punto([...e, 0, 0], [0, 1, 1]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
  [['p', 4, 0], ['q', 3, 16]].forEach(([k, n, o]) => { const l = gl.getAttribLocation(pr, k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 28, o); });
  gl.enable(gl.DEPTH_TEST); gl.uniform1i(U.ta, 0); gl.uniform1i(U.tb, 1); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

  // ---- imágenes y videos
  const ext = document.createElement('video').canPlayType('video/mp4; codecs="avc1.42E01E"') ? 'mp4' : 'webm';
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // la luz que suelta cada pantalla: su imagen reducida a unos pocos puntos de color
  const lc = document.createElement('canvas'), lx = lc.getContext('2d', { willReadFrequently: true });
  const aureola = (o, im) => { lc.width = lc.height = 32; lx.drawImage(im, 0, 0, 32, 32); lx.drawImage(lc, 0, 0, 32, 32, 0, 0, 16, 16); lx.drawImage(lc, 0, 0, 16, 16, 0, 0, 8, 8); lx.drawImage(lc, 0, 0, 8, 8, 0, 0, 4, 4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.luz); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, lx.getImageData(0, 0, 4, 4)); };
  const P = arts.map((el, i) => {
    const o = { el, i, fijo: $('.fijo', el), pantalla: $('.pantalla', el), tono: rgb(el.dataset.tono), r: el.classList.contains('vertical') ? [690, 1500] : [1120, 700], tex: gl.createTexture(), luz: gl.createTexture(), v: null, t: -1, lista: false };
    for (const x of [o.tex, o.luz]) {
      gl.bindTexture(gl.TEXTURE_2D, x);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(o.tono));
    }
    const im = new Image(); im.onload = () => { if (!o.lista) subir(o, im); aureola(o, im); pedir(); }; im.src = `/media/${el.dataset.id}.jpg?v=${el.dataset.v}`;
    return o;
  });
  const subir = (o, f) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f); };
  const usar = (o, si) => {
    if (quieto) return;
    if (si && !o.v) { const v = o.v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = `/media/${o.el.dataset.id}.${ext}?v=${o.el.dataset.v}`; }
    if (!o.v) return;
    if (si) { if (o.v.paused) o.v.play().catch(() => {}); if (o.v.readyState > 1 && o.v.currentTime !== o.t) { o.t = o.v.currentTime; subir(o, o.v); o.lista = true; } }
    else if (!o.v.paused) o.v.pause();
  };

  // ---- medidas
  raiz.classList.add('gl');
  const palabra = $('.portada .palabra svg'), lema = $('.lema'), SESGO = .5;
  let A, Al, chico, M = {}, fin = 1;
  const medir = () => {
    A = raiz.clientWidth; Al = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(A * dpr) || cv.height !== Math.round(Al * dpr)) { cv.width = Math.round(A * dpr); cv.height = Math.round(Al * dpr); }
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.vista, A, Al);
    const y = scrollY, w = palabra.getBoundingClientRect(), k = w.width / 4236; chico = A <= 860;
    const x0 = w.left + 3350 * k, base = w.top + y + (400 - 60) * k, techo = chico ? lema.getBoundingClientRect().bottom + y + 26 : 84;
    const sesgo = chico ? .36 : SESGO, h = Math.max(60, chico ? Math.min(base - techo, A * .62) : base - techo);
    const ancho = chico ? Math.max(60, A - x0 - h * sesgo - 26) : Math.max(167 * k, Math.min(A * .235, A - x0 - h * sesgo - 24));
    M.portada = { x: x0 + ancho / 2 + h * sesgo / 2, y: base - h / 2, w: ancho, h, s: sesgo, r: Math.min(ancho * .3, h * .16) };
    M.tilde = { x: x0 + 238 * k, y: w.top + y + 170 * k, w: 222 * k, h: 340 * k, s: .75, r: 0 }; // la tilde a su tamaño real en el logo
    M.p = P.map(o => {
      const a = o.el.getBoundingClientRect(), f = o.fijo.getBoundingClientRect(), r = o.pantalla.getBoundingClientRect(), ini = a.top + y;
      const queda = chico ? 0 : Math.max(0, a.height - Al);
      return { x: r.left + r.width / 2, y: r.top - f.top + r.height / 2, w: r.width, h: r.height, r: r.width < r.height ? r.width * .13 : Math.max(14, Math.min(30, r.width * .036)), ini, fin: ini + queda, medio: ini + a.height / 2 - Al / 2 };
    });
    fin = oscura.getBoundingClientRect().top + y;
    pedir();
  };

  // ---- cuadro
  const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
  const frena = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4), AZUL = [13, 28, 94];
  const CICLO = [3, 5, 1, 4, 2].filter(i => P[i]); let suaveR = [0, 0], cicloT = 0, previo = 0, pedido = 0, ys = scrollY, ent = quieto || scrollY > innerHeight * .3 ? 1 : 0, reloj = 0, tonoAntes = '';
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(cuadro); };
  const pintar = (o, c, oB, mz) => {
    gl.uniform2f(U.centro, c.x - A / 2, Al / 2 - c.y); gl.uniform3f(U.tam, c.w, c.h, c.d); gl.uniform1f(U.sesgo, c.s); gl.uniform2f(U.giro, c.gx, c.gy); gl.uniform1f(U.liso, c.b || 0); gl.uniform1f(U.radio, c.r); gl.uniform1f(U.canto, Math.min(c.r * .4, c.d * .4, c.filo || 3.2));
    const poner = k => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (oB || o)[k]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o[k]); };
    gl.uniform2fv(U.ra, o.r); gl.uniform2fv(U.rb, (oB || o).r); gl.uniform1f(U.mezcla, mz || 0);
    if (c.luz > .01) {
      poner('luz'); gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1f(U.modo, 2); gl.uniform1f(U.aura, Math.min(A, Al) * .42); gl.uniform1f(U.fuerza, c.luz); gl.drawArrays(gl.TRIANGLES, CARA + CANTO, 6);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    poner('tex'); gl.uniform1f(U.modo, 0); gl.drawArrays(gl.TRIANGLES, 0, CARA); gl.uniform1f(U.modo, 1); gl.drawArrays(gl.TRIANGLES, CARA, CANTO);
  };
  // el fondo toma el color de cada proyecto
  const fondo = y => {
    const e = [[0, AZUL], ...M.p.flatMap((m, i) => [[m.ini - (i ? Al * .3 : Al * .1), P[i].tono], [m.fin + Al * .3, P[i].tono]])];
    let c = e[e.length - 1][1];
    for (let i = 1; i < e.length; i++) if (y < e[i][0]) { const t = suave(e[i - 1][0], Math.max(e[i][0], e[i - 1][0] + 1), y); c = e[i][1].map((v, k) => Math.round(mix(e[i - 1][1][k], v, t))); break; }
    if (y > fin) c = AZUL; // detrás de la tabla, el fondo vuelve al azul para el pie
    tono = c; const s = `rgb(${c})`; if (s !== tonoAntes) { raiz.style.setProperty('--fondo', tonoAntes = s); avisar(); }
  };
  function cuadro(t) {
    pedido = 0; const dt = Math.min(60, t - previo); previo = t; const real = scrollY;
    if (document.hidden) return;
    // en computador la escena persigue al scroll con un poco de peso
    ys = quieto || chico || Math.abs(real - ys) > Al * 3 ? real : ys + (real - ys) * (1 - Math.exp(-dt / 95)); if (Math.abs(real - ys) < .3) ys = real;
    const y = ys, vel = Math.max(-1, Math.min(1, (real - ys) / Al * 2.2));
    fondo(real);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (real > fin + 4) { ys = real; P.forEach(o => usar(o, false)); if (activo >= 0) activar(-1); return; }
    if (ent < 1 && real > Al * .3) { ent = 1; raiz.classList.add('salto'); }
    if (ent < 1 && raiz.classList.contains('salto')) { reloj += dt; ent = Math.min(1, reloj / 1500); }
    for (const i of [0, 1]) suaveR[i] += (raton[i] - suaveR[i]) * (1 - Math.exp(-dt / 160));
    const viaje = suave(.03, .92, y / Math.max(1, chico ? M.p[0].medio : M.p[0].ini)), enUso = new Set();
    // proyectos: llegan flotando, se quedan quietos mientras se leen y salen en una curva suave
    let cerca = 0, dist = 99; const cola = [];
    M.p.forEach((m, i) => {
      const o = chico ? (m.medio - y) / Al : y < m.ini ? (m.ini - y) / Al : y > m.fin ? (m.fin - y) / Al : 0, a = Math.abs(o);
      const lejos = Math.abs((m.ini + m.fin) / 2 - y); if (lejos < dist || !i) { dist = lejos; cerca = i; }
      if (a > 1.35 || (!i && viaje < 1)) return;
      const q = Math.sign(o) * (chico ? a : Math.pow(a, 1.35)), s = suave(.04, .75, a), dy = q * Al * (chico ? 1 : 1.04), avance = m.fin > m.ini ? Math.min(1, Math.max(0, (y - m.ini) / (m.fin - m.ini))) - .5 : 0;
      const c = quieto ? { x: m.x, y: m.y + m.ini - y, w: m.w, h: m.h, r: m.r, d: 1, s: 0, gx: 0, gy: 0, luz: .5 }
        : { x: m.x + (chico ? 0 : A * .07 * s * s), y: (chico ? m.y + m.ini - y : m.y + dy), w: m.w * mix(1, .84, s), h: m.h * mix(1, .84, s), r: m.r * mix(1, 2, s), d: mix(14, 30, s), s: .1 * s,
          gx: -suaveR[1] * .05 + q * .16 - vel * .1, gy: suaveR[0] * .09 - s * .42 + (chico ? 0 : avance * -.16), luz: .85 * (1 - s * .6) };
      if (quieto) c.y = m.y + (chico || y < m.ini ? m.ini - y : y > m.fin ? m.fin - y : 0);
      cola.push([i, c]); if (a < .9) enUso.add(i);
    });
    if (viaje < 1) {
      const a = M.portada, b = M.p[0], v = quieto ? 0 : viaje, by = chico ? b.y + b.ini - y : b.y, e = frena(ent), g = M.tilde;
      const p = k => mix(g[k], a[k], e);
      const c = { x: mix(p('x'), b.x, v), y: mix(p('y') - y, by, v), w: mix(p('w'), b.w, v), h: mix(p('h'), b.h, v), r: mix(p('r'), b.r, v), d: mix(mix(1, 46, e), 14, v), filo: mix(6, 3.2, v), s: p('s') * (1 - suave(.4, 1, v)),
        gx: (-suaveR[1] * .05 - vel * .08) * e, gy: mix(-.2 * e, chico ? 0 : .08, v) + suaveR[0] * .1 * e + (quieto ? 0 : Math.sin(v * Math.PI) * .55 + Math.sin(ent * Math.PI) * .7), b: 1 - suave(.12, .6, ent), luz: .85 * suave(.35, .95, v) };
      if (quieto) { pintar(P[CICLO[0]], c); if (y > 0 && !cola.some(q => q[0] === 0)) pintar(P[0], { x: b.x, y: b.y + b.ini - y, w: b.w, h: b.h, r: b.r, d: 1, s: 0, gx: 0, gy: 0, luz: .5 }); }
      else {
        cicloT += dt / 3900 * (ent >= 1); const n = Math.floor(cicloT), f = cicloT - n, A1 = CICLO[n % CICLO.length], B1 = CICLO[(n + 1) % CICLO.length], cambio = suave(.22, .5, v);
        enUso.add(A1); if (f > .5) enUso.add(B1); if (y > 0) enUso.add(0);
        cambio > 0 ? pintar(P[A1], c, P[0], cambio) : pintar(P[A1], c, P[B1], suave(.74, 1, f));
      }
    }
    P.forEach((o, i) => usar(o, enUso.has(i)));
    cola.forEach(([i, c]) => pintar(P[i], c));
    const nuevo = real > Al * .5 ? cerca : -1; if (nuevo !== activo) activar(nuevo);
    if (!quieto) pedir();
  }
  addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', medir); document.addEventListener('visibilitychange', pedir);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); raiz.classList.remove('gl'); });
  document.fonts.ready.then(medir); new ResizeObserver(medir).observe(document.body); medir();
})();
