/* =========================================================
   Japa Portugal — interações
   ========================================================= */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t);
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (A, B, t) => ({ x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), a: lerp(A.a, B.a, t) });
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ---------------------------------------------------------
     Som ambiente (gerado no browser: murmúrio de sala + fūrin)
     --------------------------------------------------------- */
  const Ambient = (() => {
    let ctx, master, on = false, timer;
    function init() {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      const len = ctx.sampleRate * 4;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
      const g = ctx.createGain(); g.gain.value = 0.32;
      src.connect(lp).connect(g).connect(master); src.start();
    }
    function chime() {
      if (!on) return;
      const t = ctx.currentTime;
      const base = [1568, 1760, 2093, 2349][Math.floor(Math.random() * 4)];
      [1, 2.76, 5.4].forEach((m, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = base * m;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.045 / (i + 1), t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4 / (i + 1));
        o.connect(g).connect(master); o.start(t); o.stop(t + 3.6);
      });
      timer = setTimeout(chime, 5000 + Math.random() * 9000);
    }
    function ramp(v, s) { const n = ctx.currentTime; master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(master.gain.value, n); master.gain.linearRampToValueAtTime(v, n + s); }
    function ui() { $$('.sound-toggle').forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); }
    function start() { try { if (!ctx) init(); ctx.resume(); on = true; ramp(0.7, 2.2); clearTimeout(timer); timer = setTimeout(chime, 1400); } catch (e) { on = false; } ui(); }
    function stop() { if (!ctx) return; on = false; ramp(0, 0.6); clearTimeout(timer); ui(); }
    return { start, stop, toggle() { on ? stop() : start(); } };
  })();
  $$('.sound-toggle').forEach(b => b.addEventListener('click', () => Ambient.toggle()));

  /* ---------------------------------------------------------
     Títulos: revelação palavra a palavra
     --------------------------------------------------------- */
  function split(el) {
    let i = 0;
    const walk = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--d', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  }
  $$('[data-split]').forEach(split);
  const heroH1 = $('#heroTitle h1');

  /* ---------------------------------------------------------
     Noren (cortina de entrada)
     --------------------------------------------------------- */
  const noren = $('#noren');
  let entered = !noren;
  if (!noren) requestAnimationFrame(() => heroH1 && heroH1.classList.add('in'));
  function enter(sound) {
    if (entered) return;
    entered = true;
    if (sound) Ambient.start();
    noren.classList.add('open');
    root.classList.remove('locked');
    try { sessionStorage.setItem('japa-entrou', '1'); } catch (e) {}
    setTimeout(() => heroH1 && heroH1.classList.add('in'), 450);
    setTimeout(() => noren.remove(), 1800);
  }
  let seen = false;
  try { seen = sessionStorage.getItem('japa-entrou') === '1'; } catch (e) {}
  if (noren && seen) {
    // quem já entrou nesta sessão não volta a ver a cortina
    noren.remove(); entered = true;
    requestAnimationFrame(() => heroH1 && heroH1.classList.add('in'));
  } else if (noren) {
    root.classList.add('locked');
    window.scrollTo(0, 0);
    $('#enter').addEventListener('click', () => enter(false));
    $('#enterSound').addEventListener('click', () => enter(true));
    window.addEventListener('wheel', () => enter(false), { passive: true, once: true });
    let ty = 0;
    window.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
    window.addEventListener('touchmove', e => { if (Math.abs(e.touches[0].clientY - ty) > 30) enter(false); }, { passive: true });
    window.addEventListener('keydown', e => {
      if (entered) return;
      if (['ArrowDown', 'PageDown', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); enter(false); }
    });
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', () => enter(false)));
  }

  /* ---------------------------------------------------------
     Cena do salmão
     --------------------------------------------------------- */
  const scene = $('#scene');
  const ritual = $('#ritual');
  let renderScene = () => {};
  let portrait = false;
  let fitView = () => {};

  if (scene && ritual) {
    const defs = $('defs', scene);

    // escamas / pintas no dorso
    const spots = $('#spots');
    for (let i = 0; i < 110; i++) {
      const x = 290 + rnd() * 680, y = 286 + rnd() * 84;
      mk('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (1 + rnd() * 2.4).toFixed(1) }, spots);
    }
    // gordura marmorizada no lombo
    const stripes = $('#stripes');
    for (let x = 322; x < 985; x += 23) {
      mk('path', {
        d: `M${x} 262 C ${x + 32} 318, ${x + 32} 372, ${x - 4} 414 S ${x + 4} 466, ${x + 26} 490`,
        'stroke-width': (2 + rnd() * 1.8).toFixed(1),
        opacity: (0.5 + rnd() * 0.35).toFixed(2)
      }, stripes);
    }
    // veios da tábua
    const grain = $('#grain');
    for (let i = 0; i < 18; i++) {
      const y = 214 + i * 21 + rnd() * 8;
      mk('path', { d: `M100 ${y.toFixed(1)} C 400 ${(y + rnd() * 14 - 7).toFixed(1)}, 800 ${(y + rnd() * 14 - 7).toFixed(1)}, 1100 ${(y + rnd() * 10 - 5).toFixed(1)}` }, grain);
    }

    // pó a flutuar na luz do candeeiro
    const dust = $('#dust');
    if (dust && !reduce) for (let i = 0; i < 22; i++) {
      const b = document.createElement('b');
      b.style.cssText = `left:${(rnd() * 100).toFixed(1)}%;--s:${(1.5 + rnd() * 2.5).toFixed(1)}px;--t:${(14 + rnd() * 16).toFixed(1)}s;--dl:${(-rnd() * 30).toFixed(1)}s;--x:${(rnd() * 120 - 60).toFixed(0)}px;--o:${(0.25 + rnd() * 0.5).toFixed(2)}`;
      dust.appendChild(b);
    }

    // fatias do lombo
    const N = 10, X0 = 318, W = 64;
    const slicesG = $('#slices');
    const slices = [];
    for (let j = 0; j < N; j++) {
      const x = j === 0 ? 292 : X0 + W * j;
      const w = j === 0 ? X0 + W - 292 : (j === N - 1 ? 975 - x : W);
      const cp = mk('clipPath', { id: 'cps' + j }, defs);
      mk('rect', { x, y: 200, width: w, height: 330 }, cp);
      const g = mk('g', {}, slicesG);
      const inner = mk('g', { 'clip-path': `url(#cps${j})` }, g);
      mk('use', { href: '#filletArt' }, inner);
      slices.push({ g, cx: x + w / 2 });
    }

    const head = $('#head'), skin = $('#skin'), tail = $('#tail'), knife = $('#knife');
    const cut = $('#cutface'), garnish = $('#garnish'), fx = $('#fxLine');
    const dim = $('#dim'), heroT = $('#heroTitle'), hint = $('#hint');
    const caps = $$('.cap'), railI = $$('.rail i'), railFill = $('.rail-fill');
    const S0 = 0.60, S1 = 0.86, L = (S1 - S0) / 9;
    const OFF = { x: 1180, y: -280, a: -58 };
    const cam = { x: 610, w: 1000 };

    renderScene = (p) => {
      // abertura das fatias
      const fin = easeIO(seg(p, 0.86, 0.97));
      const opens = [];
      for (let k = 0; k < 9; k++) opens.push(smooth(seg(p, S0 + L * k + L * 0.62, S0 + L * (k + 1) + L * 0.5)));
      const offs = []; let acc = 0;
      for (let j = 0; j < N; j++) { if (j > 0) acc += opens[j - 1] * 10 + fin * 5; offs.push(acc); }
      const mid = acc / 2;
      for (let j = 0; j < N; j++) {
        const s = slices[j];
        const o = offs[j] - mid, r = (j - 4.5) * 1.5 * fin;
        s.g.setAttribute('transform', `translate(${o.toFixed(2)} ${(-12 * fin).toFixed(2)}) rotate(${r.toFixed(2)} ${s.cx} 470)`);
      }

      // faca
      const bx = k => X0 + W * (k + 1) + offs[k] - mid + opens[k] * 6;
      const top = k => ({ x: bx(k) + 74, y: 286, a: -40 });
      const bot = k => ({ x: bx(k), y: 482, a: -40 });
      let K;
      if (p < 0.10) K = OFF;
      else if (p < 0.18) K = mix(OFF, { x: 324, y: 232, a: -84 }, easeIO(seg(p, 0.10, 0.18)));
      else if (p < 0.28) K = mix({ x: 324, y: 232, a: -84 }, { x: 330, y: 484, a: -84 }, easeIO(seg(p, 0.18, 0.28)));
      else if (p < 0.36) K = mix({ x: 330, y: 484, a: -84 }, { x: 952, y: 340, a: -3 }, easeIO(seg(p, 0.28, 0.36)));
      else if (p < 0.56) K = mix({ x: 952, y: 340, a: -3 }, { x: 300, y: 352, a: -1 }, easeIO(seg(p, 0.36, 0.56)));
      else if (p < S0) K = mix({ x: 300, y: 352, a: -1 }, top(0), easeIO(seg(p, 0.56, S0)));
      else if (p < S1) {
        const t = (p - S0) / L, k = Math.min(8, Math.floor(t)), f = clamp(t - k);
        K = f < 0.35 ? mix(k === 0 ? top(0) : bot(k - 1), top(k), easeIO(f / 0.35))
                     : mix(top(k), bot(k), easeIO((f - 0.35) / 0.65));
      }
      else if (p < 0.94) K = mix(bot(8), OFF, easeIO(seg(p, S1, 0.94)));
      else K = OFF;
      if (portrait) {
        const zoom = p > 0.11 && p < 0.88;
        const tw = zoom ? 660 : 1000;
        const tx = zoom ? clamp(K.x + (p < 0.36 ? 90 : p < 0.56 ? -40 : 30), 380, 830) : 610;
        cam.x += (tx - cam.x) * 0.07; cam.w += (tw - cam.w) * 0.07;
        const ch = cam.w * 0.62;
        scene.setAttribute('viewBox', `${(cam.x - cam.w / 2).toFixed(1)} ${(395 - ch / 2).toFixed(1)} ${cam.w.toFixed(1)} ${ch.toFixed(1)}`);
      }
      knife.setAttribute('transform', `translate(${K.x.toFixed(1)} ${K.y.toFixed(1)}) rotate(${K.a.toFixed(2)})`);

      // brilho do corte: a linha acompanha a lâmina enquanto corta
      let fo = 0, l = null;
      if (p > 0.18 && p < 0.30) { l = [326, 290, K.x - 2, Math.min(K.y, 470)]; fo = seg(p, 0.18, 0.2) * (1 - seg(p, 0.27, 0.30)); }
      else if (p > 0.36 && p < 0.57) { l = [960, 346, K.x, 348]; fo = seg(p, 0.36, 0.38) * (1 - seg(p, 0.53, 0.57)); }
      else if (p >= S0 && p < S1) {
        const t = (p - S0) / L, k = Math.min(8, Math.floor(t)), f = t - k;
        if (f > 0.35) { const b = bx(k); l = [b + 4, 300, K.x, Math.min(K.y, 470)]; fo = Math.sin(seg(f, 0.35, 1) * Math.PI); }
      }
      if (l) { fx.setAttribute('x1', l[0]); fx.setAttribute('y1', l[1]); fx.setAttribute('x2', l[2].toFixed(1)); fx.setAttribute('y2', l[3].toFixed(1)); }
      fx.setAttribute('opacity', (0.75 * fo).toFixed(3));

      // cabeça
      const h = easeIO(seg(p, 0.25, 0.34));
      head.setAttribute('transform', `translate(${(-46 * h - mid - 14 * fin).toFixed(2)} ${(6 * h).toFixed(2)}) rotate(${(-7 * h).toFixed(2)} 300 420)`);
      head.style.opacity = (1 - 0.45 * fin).toFixed(3);
      cut.style.opacity = h.toFixed(3);

      // pele a sair, da cauda para a cabeça
      const lift = easeIO(seg(p, 0.38, 0.58));
      skin.setAttribute('transform', `translate(${(-20 * lift).toFixed(2)} ${(-300 * lift * lift).toFixed(2)}) rotate(${(-11 * lift).toFixed(2)} 320 300)`);
      skin.style.opacity = (1 - seg(p, 0.47, 0.58)).toFixed(3);

      tail.setAttribute('transform', `translate(${(mid + 14 * fin).toFixed(2)} 0)`);
      tail.style.opacity = (1 - 0.45 * fin).toFixed(3);
      garnish.style.opacity = fin.toFixed(3);
      garnish.setAttribute('transform', `translate(0 ${(14 * (1 - fin)).toFixed(2)})`);

      // camadas de texto
      dim.style.opacity = (0.74 * (1 - seg(p, 0, 0.08))).toFixed(3);
      heroT.style.opacity = (1 - seg(p, 0, 0.065)).toFixed(3);
      heroT.style.transform = `translateY(${(-50 * seg(p, 0, 0.08)).toFixed(1)}px)`;
      hint.style.opacity = (1 - seg(p, 0, 0.04)).toFixed(3);
      caps.forEach(c => c.classList.toggle('on', p >= +c.dataset.from && p < +c.dataset.to));
      railFill.style.transform = `scaleY(${p.toFixed(4)})`;
      railI.forEach((r, i) => r.classList.toggle('on', p >= [0.10, 0.31, 0.59, 0.87][i]));
    };

    fitView = () => {
      const ratio = innerWidth / innerHeight;
      portrait = ratio < 0.8;
      if (portrait) return;
      scene.setAttribute('viewBox', ratio < 0.8 ? '110 150 1000 470' : ratio < 1.25 ? '60 120 1080 520' : '0 0 1200 640');
    };
    fitView();

  }

  /* ---------------------------------------------------------
     Loop de animação (scroll suave → cena, parallax, header)
     --------------------------------------------------------- */
  const header = $('#header'), fab = $('#fab');
  const par = $$('[data-speed]');
  let cur = 0, last = -1;

  function progress() {
    if (!ritual) return 0;
    if (reduce) return 1;
    const r = ritual.getBoundingClientRect();
    return clamp(-r.top / (r.height - innerHeight));
  }
  function parallax() {
    const vh = innerHeight;
    for (const el of par) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const c = r.top + r.height / 2 - vh / 2;
      el.style.transform = `translate3d(0, ${(-c * parseFloat(el.dataset.speed)).toFixed(1)}px, 0)`;
    }
  }
  const navLinks = $$('#nav a:not(.btn)');
  const spySecs = navLinks.map(a => $(a.getAttribute('href')));
  let lastY = scrollY;
  function chrome() {
    const y = scrollY;
    const end = ritual ? ritual.offsetTop + ritual.offsetHeight - innerHeight * 0.6 : 40;
    header.classList.toggle('solid', y > end);
    fab.classList.toggle('show', y > end);
    if (Math.abs(y - lastY) > 6) {
      header.classList.toggle('hide', y > lastY && y > end + 200 && !root.classList.contains('menu-open'));
      lastY = y;
    }
    const mid = y + innerHeight * 0.4;
    let active = -1;
    spySecs.forEach((s, i) => { if (s && s.offsetTop <= mid && s.offsetTop + s.offsetHeight > mid) active = i; });
    navLinks.forEach((a, i) => { if (i === active) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  function tick() {
    const target = progress();
    cur += (target - cur) * (reduce ? 1 : 0.13);
    if (Math.abs(target - cur) < 0.0004) cur = target;
    if (cur !== last || portrait) {
      renderScene(cur);
      last = cur;
    }
    if (!reduce) parallax();
    chrome();
    requestAnimationFrame(tick);
  }
  renderScene(0);
  requestAnimationFrame(tick);
  window.addEventListener('resize', fitView);

  /* ---------------------------------------------------------
     Menu móvel
     --------------------------------------------------------- */
  const burger = $('#burger');
  burger.addEventListener('click', () => {
    const open = !root.classList.contains('menu-open');
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
  });
  $$('#nav a').forEach(a => a.addEventListener('click', () => { root.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }));

  /* ---------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  $$('.reveal, [data-split]').forEach(el => { if (el !== heroH1) io.observe(el); });

  /* ---------------------------------------------------------
     Carta (separadores)
     --------------------------------------------------------- */
  const tabs = $$('.tab');
  const mediaK = $('.media-k');
  const kanji = { frio: '冷', quente: '熱', doce: '甘' };
  function selectTab(t, focus) {
    tabs.forEach(x => {
      const on = x === t;
      x.setAttribute('aria-selected', String(on));
      x.tabIndex = on ? 0 : -1;
      $('#' + x.getAttribute('aria-controls')).hidden = !on;
    });
    $$('.menu-media img').forEach(img => img.classList.toggle('on', img.dataset.tab === t.dataset.tab));
    if (mediaK) mediaK.textContent = kanji[t.dataset.tab];
    if (focus) t.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') selectTab(tabs[(i + 1) % tabs.length], true);
      if (e.key === 'ArrowLeft') selectTab(tabs[(i - 1 + tabs.length) % tabs.length], true);
    });
  });

  /* ---------------------------------------------------------
     Galeria: arrastar com o rato
     --------------------------------------------------------- */
  const gal = $('#gallery');
  if (gal) {
    let down = false, sx = 0, sl = 0, moved = false;
    gal.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = false; sx = e.clientX; sl = gal.scrollLeft;
    });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 4) { moved = true; gal.classList.add('dragging'); }
      gal.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', () => { down = false; gal.classList.remove('dragging'); });
    gal.addEventListener('click', e => { if (moved) e.preventDefault(); }, true);
  }

  /* ---------------------------------------------------------
     Horário: aberto agora? (hora de Lisboa)
     --------------------------------------------------------- */
  const HOURS = [null, null, [[720, 900], [1140, 1350]], [[720, 900], [1140, 1350]], [[720, 900], [1140, 1350]], [[720, 900], [1140, 1350]], [[720, 900], [1140, 1350]]];
  const DAYS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
  const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  function lisbonNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      const g = t => parts.find(x => x.type === t).value;
      return { d: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(g('weekday')), m: (+g('hour') % 24) * 60 + +g('minute') };
    } catch (e) {
      const n = new Date(); return { d: (n.getDay() + 6) % 7, m: n.getHours() * 60 + n.getMinutes() };
    }
  }
  function updateStatus() {
    const el = $('#status'); if (!el) return;
    const { d, m } = lisbonNow();
    const today = HOURS[d];
    let text, open = false;
    const slot = today && today.find(([a, b]) => m >= a && m < b);
    if (slot) { open = true; text = `Aberto agora · fecha às ${hhmm(slot[1])}`; }
    else {
      const later = today && today.find(([a]) => m < a);
      if (later) text = `Fechado agora · abre hoje às ${hhmm(later[0])}`;
      else for (let i = 1; i <= 7; i++) {
        const dd = (d + i) % 7;
        if (HOURS[dd]) { text = `Fechado agora · abre ${i === 1 ? 'amanhã' : DAYS[dd]} às ${hhmm(HOURS[dd][0][0])}`; break; }
      }
    }
    el.classList.toggle('open', open);
    el.classList.toggle('closed', !open);
    $('span', el).textContent = text;
    $$('#hours li').forEach((li, i) => li.classList.toggle('today', i === d));
    const pill = $('#openPill');
    if (pill) {
      pill.classList.add('ready');
      pill.classList.toggle('open', open); pill.classList.toggle('closed', !open);
      $('span', pill).textContent = open ? 'Aberto agora' : 'Fechado agora';
      pill.title = text;
    }
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* ---------------------------------------------------------
     Reserva → WhatsApp
     --------------------------------------------------------- */
  const form = $('#resForm');
  if (form) {
    const pax = $('#fPax'), time = $('#fTime'), date = $('#fDate'), warn = $('#formWarn');
    for (let i = 1; i <= 12; i++) pax.add(new Option(i === 1 ? '1 pessoa' : `${i} pessoas`, String(i), i === 2, i === 2));
    pax.add(new Option('Mais de 12', '12+'));
    const slots = [];
    for (let m = 720; m <= 840; m += 30) slots.push(m);
    for (let m = 1140; m <= 1290; m += 30) slots.push(m);
    const og1 = document.createElement('optgroup'); og1.label = 'Almoço';
    const og2 = document.createElement('optgroup'); og2.label = 'Jantar';
    slots.forEach(m => (m < 1000 ? og1 : og2).appendChild(new Option(hhmm(m), hhmm(m), m === 1200, m === 1200)));
    time.append(og1, og2);

    const pad = n => String(n).padStart(2, '0');
    const now = new Date();
    const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    date.min = iso(now);
    // próximo dia aberto como sugestão
    const sug = new Date(now);
    while ([1, 2].includes(sug.getDay())) sug.setDate(sug.getDate() + 1);
    date.value = iso(sug);

    const showWarn = msg => { warn.textContent = msg || ''; warn.hidden = !msg; };
    function checkDate() {
      if (!date.value) return true;
      const wd = new Date(date.value + 'T12:00:00').getDay();
      if (wd === 1 || wd === 2) { showWarn('Às segundas e terças o restaurante costuma estar fechado. Pode enviar na mesma, ou escolher outro dia.'); return false; }
      showWarn(''); return true;
    }
    const help = $('#dateHelp');
    const longDate = v => { try { return new Intl.DateTimeFormat('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(v + 'T12:00:00')); } catch (e) { return ''; } };
    const syncHelp = () => { help.textContent = date.value ? longDate(date.value) : ''; };
    syncHelp();
    date.addEventListener('change', () => { checkDate(); syncHelp(); });
    const toast = $('#toast'); let tt;
    const say = m => { toast.textContent = m; toast.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('show'), 4200); };

    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('.field', form).forEach(f => f.classList.remove('invalid'));
      ['fName', 'fDate', 'fTime'].forEach(id => {
        const el = $('#' + id);
        if (!el.value.trim()) { ok = false; el.closest('.field').classList.add('invalid'); }
      });
      if (!ok) { showWarn('Preencha o nome, a data e a hora.'); $('.field.invalid input, .field.invalid select', form).focus(); return; }
      checkDate();
      const [y, mo, da] = date.value.split('-');
      const note = $('#fNote').value.trim();
      const msg = [
        'Olá Japa Portugal! 🍣 Gostaria de reservar mesa:',
        `• Nome: ${$('#fName').value.trim()}`,
        `• Pessoas: ${pax.value}`,
        `• Data: ${da}/${mo}/${y}`,
        `• Hora: ${time.value}`,
        `• Mesa: ${$('#fMode').value}`,
        note ? `• Notas: ${note}` : null,
        'Obrigado!'
      ].filter(Boolean).join('\n');
      window.open(`https://wa.me/351964022105?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      say('Pedido pronto no WhatsApp. É só carregar em enviar.');
    });
  }

  /* ---------------------------------------------------------
     Microinterações (só com rato)
     --------------------------------------------------------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    $$('.dish, .rcard, .res-alt a, .res-form').forEach(el => {
      el.classList.add('spotlight');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
    $$('.btn-primary').forEach(b => {
      b.classList.add('magnet');
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        b.style.transform = `translate(${dx * 0.18}px, ${dy * 0.3}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
})();
