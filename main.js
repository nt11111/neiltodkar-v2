// Neil Todkar, v2
// One requestAnimationFrame loop drives every scroll effect from the real
// scroll position. Lenis (optional) only smooths the scrolling itself, so the
// page keeps working if it fails to load. Phones and reduced-motion visitors
// get a static layout with the same content.
(() => {
  'use strict';

  const doc = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqSmall = window.matchMedia('(max-width: 760px)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduce = mqReduce.matches;

  if (reduce) doc.classList.add('no-motion');
  let staticMode = false;
  const setMode = () => {
    staticMode = mqReduce.matches || mqSmall.matches;
    doc.classList.toggle('static-work', staticMode);
  };
  setMode();

  // Colors come from CSS so the contrast switch recolors the canvases too
  let ink = '#d7e2ea', paper = '#0c0c0c', accent = '#ff3b3b';
  const readColors = () => {
    const cs = getComputedStyle(doc);
    ink = cs.getPropertyValue('--fg').trim() || ink;
    paper = cs.getPropertyValue('--bg').trim() || paper;
    accent = cs.getPropertyValue('--accent').trim() || accent;
  };
  readColors();

  // ------------------------------------------------------------------
  // Missing images become labeled placeholders
  // ------------------------------------------------------------------
  const markMissing = (img) => {
    if (img.dataset.missing) return;
    img.dataset.missing = '1';
    const ph = document.createElement('div');
    ph.className = 'img-missing';
    if (img.alt) { ph.setAttribute('role', 'img'); ph.setAttribute('aria-label', img.alt); }
    ph.textContent = img.alt ? `Image missing: ${img.alt}` : '';
    img.replaceWith(ph);
  };
  $$('img').forEach((img) => {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) markMissing(img);
    else img.addEventListener('error', () => markMissing(img), { once: true });
  });

  // ------------------------------------------------------------------
  // Text building
  // ------------------------------------------------------------------
  let ci = 0;
  $$('[data-split]').forEach((word) => {
    const text = word.textContent.trim();
    word.setAttribute('aria-label', text);
    word.textContent = '';
    for (const c of text) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', ci++);
      s.textContent = c;
      word.appendChild(s);
    }
  });

  // About paragraphs light up word by word
  const proseWords = [];
  $$('.prose p').forEach((p) => {
    const words = [];
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span');
            w.className = 'w';
            w.textContent = part;
            words.push(w);
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    walk(p);
    proseWords.push({ p, words });
  });

  // Contact words: each letter is four stacked slices
  $$('[data-slices]').forEach((word) => {
    const text = word.textContent.trim();
    word.textContent = '';
    [...text].forEach((c, i) => {
      const ch = document.createElement('span');
      ch.className = 'cta__ch';
      ch.style.setProperty('--c', i);
      for (let k = 0; k < 4; k++) {
        const sl = document.createElement('span');
        sl.className = 'sl';
        sl.style.setProperty('--k', k);
        sl.textContent = c;
        ch.appendChild(sl);
      }
      word.appendChild(ch);
    });
  });

  // Separators: triangles, binary bars and hatched stripes
  const seps = $$('.sep');
  const buildSep = (sep) => {
    sep.textContent = '';
    const bits = document.createElement('span');
    bits.className = 'sep__bits';
    sep.appendChild(bits);
    const width = sep.clientWidth || 800;
    let used = 0, n = 0;
    while (used < width - 60) {
      if (n % 4 === 1) {
        const st = document.createElement('span');
        st.className = 'sep__stripes';
        bits.appendChild(st);
        used += 160;
      } else {
        const code = document.createElement('span');
        code.className = 'sep__code';
        const len = 7 + ((n * 5) % 9);
        for (let i = 0; i < len; i++) {
          const b = document.createElement('i');
          if (i === 7) b.className = 'gap';
          else if (Math.random() < 0.45) b.className = 'o';
          code.appendChild(b);
        }
        bits.appendChild(code);
        used += len * 4 + 14;
      }
      n++;
    }
  };
  seps.forEach(buildSep);
  const liveSeps = new Set();
  if (!reduce && 'IntersectionObserver' in window) {
    const sio = new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? liveSeps.add(e.target) : liveSeps.delete(e.target))));
    seps.forEach((s) => sio.observe(s));
    setInterval(() => {
      liveSeps.forEach((s) => {
        const bars = s.querySelectorAll('.sep__code i:not(.gap)');
        for (let k = 0; k < 3 && bars.length; k++) bars[(Math.random() * bars.length) | 0].classList.toggle('o');
      });
    }, 110);
  }

  // ------------------------------------------------------------------
  // Hero title fills the frame
  // ------------------------------------------------------------------
  const title = $('.hero__title');
  const fitTitle = () => {
    if (!title) return;
    const wide = !mqSmall.matches;
    const avail = title.clientWidth * (wide ? 0.95 : 0.88);
    title.style.fontSize = '100px';
    const words = $$('.word', title);
    const star = $('.star', title);
    const gap = parseFloat(getComputedStyle(title).columnGap) || 0;
    const need = wide
      ? words.reduce((s, w) => s + w.scrollWidth, 0) + (star ? star.offsetWidth : 0) + gap * 2
      : Math.max(...words.map((w) => w.scrollWidth));
    if (need > 0) title.style.fontSize = `${(100 * avail) / need}px`;
  };
  fitTitle();

  // ------------------------------------------------------------------
  // Smooth scrolling (optional)
  // ------------------------------------------------------------------
  let lenis = null;
  if (window.Lenis && !reduce) {
    try {
      lenis = new window.Lenis({ lerp: 0.09, wheelMultiplier: 0.95 });
    } catch (err) {
      console.warn('[site] smooth scroll disabled:', err);
      lenis = null;
    }
  }
  if (!lenis) doc.classList.add('no-smooth');

  const scrollToY = (y) => {
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  };
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id === '#top' ? null : $(id);
      if (id !== '#top' && !target) return;
      e.preventDefault();
      let y = 0;
      if (target) {
        y = target.getBoundingClientRect().top + scrollY;
        // land just past the closed door so the work stage is visible
        if (target.id === 'work' && !staticMode) y += innerHeight * 0.95;
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
      scrollToY(y);
      history.replaceState(null, '', id);
    });
  });

  // Header links follow the section in view
  const menuLinks = $$('.head__menu a');
  if ('IntersectionObserver' in window) {
    const mio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const link = menuLinks.find((l) => l.getAttribute('href') === `#${e.target.id}`);
        if (link) link.classList.toggle('is-active', e.isIntersecting);
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    menuLinks.forEach((l) => { const s = $(l.getAttribute('href')); if (s) mio.observe(s); });
  }

  // Contrast switch
  const contrast = $('.head__contrast');
  if (contrast) {
    const sync = () => contrast.setAttribute('aria-pressed', String(doc.classList.contains('light')));
    sync();
    contrast.addEventListener('click', () => {
      doc.classList.toggle('light');
      try { localStorage.setItem('nt-contrast', doc.classList.contains('light') ? 'light' : 'dark'); } catch (_) { /* storage blocked */ }
      sync();
      requestAnimationFrame(() => { readColors(); dirty = true; });
    });
  }

  // Award tiles wipe in when the grid arrives
  const awards = $('.awards');
  const tiles = $$('.award');
  tiles.forEach((t, i) => t.style.setProperty('--d', `${i * 80}ms`));
  if (awards && 'IntersectionObserver' in window) {
    const aio = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { tiles.forEach((t) => t.classList.add('in')); aio.disconnect(); }
    }, { threshold: 0.08 });
    aio.observe(awards);
  } else tiles.forEach((t) => t.classList.add('in'));

  // ------------------------------------------------------------------
  // Canvas helpers
  // ------------------------------------------------------------------
  const makeCanvas = (el) => {
    const ctx = el && el.getContext ? el.getContext('2d') : null;
    if (el && !ctx) el.remove();
    return ctx ? { el, ctx, w: 0, h: 0, dpr: 1 } : null;
  };
  const sizeCanvas = (c) => {
    if (!c) return;
    c.dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.w = c.el.clientWidth; c.h = c.el.clientHeight;
    c.el.width = Math.round(c.w * c.dpr); c.el.height = Math.round(c.h * c.dpr);
  };
  const inView = (el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > -50 && r.top < innerHeight + 50;
  };

  // ------------------------------------------------------------------
  // Hero: a sheet of ink lines folding slowly, pushed aside by the cursor
  // ------------------------------------------------------------------
  const wavesBox = $('.hero__waves');
  const waves = makeCanvas($('.hero__canvas'));
  const mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 };
  if (wavesBox && finePointer && !reduce) {
    wavesBox.addEventListener('pointermove', (e) => {
      const r = wavesBox.getBoundingClientRect();
      mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top;
      if (mouse.x < -1000) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    });
    wavesBox.addEventListener('pointerleave', () => { mouse.tx = -1e4; mouse.ty = -1e4; });
  }
  const drawWaves = (t) => {
    const { ctx, w, h, dpr } = waves;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    mouse.x += (mouse.tx - mouse.x) * 0.12; mouse.y += (mouse.ty - mouse.y) * 0.12;
    const time = t * 0.00022;
    const A = Math.min(110, w * 0.06);
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.5; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x0 = -A; x0 < w + A; x0 += 9) {
      for (let y = -12, first = true; y <= h + 12; y += 12, first = false) {
        const fold = Math.sin(x0 * 0.0042 + time * 1.4) * Math.cos(y * 0.0036 - time) + 0.45 * Math.sin(y * 0.009 + x0 * 0.0016 + time * 1.8);
        let x = x0 + A * fold;
        const dx = x - mouse.x, dy = y - mouse.y;
        x += Math.sign(dx || 1) * 70 * Math.exp(-(dx * dx + dy * dy) / 26000);
        if (first) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  // ------------------------------------------------------------------
  // About: a grid room around the column; the walls flow as you scroll
  // ------------------------------------------------------------------
  const about = $('.about');
  const col = $('.col');
  const room = makeCanvas($('.room'));
  const drawRoom = () => {
    const { ctx, w, h, dpr } = room;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const ar = about.getBoundingClientRect();
    const cr = col.getBoundingClientRect();
    const fade = clamp((h - ar.top) / (h * 0.6)) * clamp(ar.bottom / (h * 0.7));
    if (fade <= 0) return;
    const cx = w / 2, cy = h / 2;
    const L = cr.left, R = cr.right;
    const half = cx - L;
    ctx.globalAlpha = fade * 0.35;
    ctx.strokeStyle = ink; ctx.lineWidth = 1;
    ctx.beginPath();
    // depth lines on both walls, coming toward you as you scroll
    const flow = (scrollY * 0.0011) % 1;
    const N = 9;
    for (let j = 0; j < N; j++) {
      const u = (N - j - flow) / N; // 1 at the column, toward 0 at the viewer
      if (u <= 0.06) continue;
      const d = 1 / u;
      const xl = cx - half * d, xr = cx + half * d;
      if (xl < -2) continue;
      const top = cy - cy * d * 1.6, bot = cy + cy * d * 1.6;
      ctx.moveTo(xl, top); ctx.lineTo(xl, bot);
      ctx.moveTo(xr, top); ctx.lineTo(xr, bot);
    }
    // rows of the wall grid, converging on the vanishing point
    const gap = 90;
    const off = (-ar.top * 0.6) % gap;
    for (let y = -gap * 6 - off; y < h + gap * 6; y += gap) {
      const k = cx / half;
      const yEdge = cy + (y - cy) * k;
      ctx.moveTo(L, y); ctx.lineTo(0, yEdge);
      ctx.moveTo(R, y); ctx.lineTo(w, yEdge);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  // ------------------------------------------------------------------
  // Work: the wall with a pill-shaped door, letters on a drum, cards on a ring
  // ------------------------------------------------------------------
  const work = $('.work');
  const stage = $('.stage');
  const wall = $('.wall');
  const stageTitle = $('.stage__title');
  const cards = $$('.card');
  const letters = makeCanvas($('.stage__letters'));
  const W = { intro: 0, per: 0, travel: 0, outro: 0, total: 0, maxScale: 10, pillW: 200, pillH: 600 };
  const rnd = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
  const cardY = cards.map((_, i) => (rnd(i, 1) - 0.5) * 0.5);
  const cardSize = cards.map((_, i) => 0.88 + rnd(i, 2) * 0.18);

  const layoutWork = () => {
    if (!work) return;
    if (staticMode) { work.style.height = ''; if (wall) wall.style.clipPath = ''; return; }
    const vh = innerHeight, vw = stage.clientWidth || innerWidth;
    W.intro = vh * 1.2; W.per = vh * 0.6; W.travel = vh * 1.5; W.outro = vh * 1.2;
    W.total = W.intro + Math.max(0, cards.length - 1) * W.per + W.travel + W.outro * 0.6;
    work.style.height = `${W.total + vh}px`;
    // pill-shaped hole in the middle of the wall
    W.pillH = Math.min(vh * 0.77, 690);
    W.pillW = Math.max(120, Math.min(W.pillH * 0.3, vw * 0.16));
    const r = W.pillW / 2, x0 = (vw - W.pillW) / 2, y0 = (vh - W.pillH) / 2;
    const hole = `M ${x0} ${y0 + r} A ${r} ${r} 0 0 1 ${x0 + W.pillW} ${y0 + r} L ${x0 + W.pillW} ${y0 + W.pillH - r} A ${r} ${r} 0 0 1 ${x0} ${y0 + W.pillH - r} Z`;
    if (wall) wall.style.clipPath = `path(evenodd, "M -2 -2 L ${vw + 2} -2 L ${vw + 2} ${vh + 2} L -2 ${vh + 2} Z ${hole}")`;
    W.maxScale = Math.max(vw / W.pillW, vh / W.pillH) * 1.3;
    if (stageTitle) stageTitle.style.fontSize = `${Math.min(W.pillH / 4.1, W.pillW * 1.05)}px`;
  };

  // keyboard users: focusing a card scrolls the stage to it
  cards.forEach((card, i) => {
    card.addEventListener('focusin', () => {
      if (staticMode || !work) return;
      // wait for the browser's own focus scroll to finish, then park the card mid-stage
      setTimeout(() => {
        const at = work.getBoundingClientRect().top + scrollY + W.intro * 0.85 + i * W.per + W.travel / 2;
        if (Math.abs(scrollY - at) > 4) { if (lenis) lenis.scrollTo(at, { immediate: true, force: true }); else window.scrollTo(0, at); }
      }, 80);
    });
  });

  const drawLetters = (s, open) => {
    const { ctx, w, h, dpr } = letters;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w * dpr, h * dpr);
    const alpha = clamp((open - 0.04) * 6);
    if (alpha <= 0) return;
    const rowH = h / 4;
    const fs = rowH * 1.1;
    ctx.font = `800 ${fs}px Archivo, "Arial Narrow", sans-serif`;
    if ('fontStretch' in ctx) ctx.fontStretch = 'ultra-condensed';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = accent; ctx.globalAlpha = alpha * 0.4;
    const e = 1 - Math.pow(1 - clamp((open - 0.05) / 0.75), 3);
    const R = lerp(W.pillW * 0.5, w * 0.6, e);
    const cx = w / 2;
    'WORK'.split('').forEach((L, row) => {
      const lw = ctx.measureText(L).width;
      const step = (lw * 1.18) / R;
      const n = Math.max(3, Math.floor((Math.PI * 2) / step));
      const st = (Math.PI * 2) / n;
      const rot = s * 0.00055 * (row % 2 ? -1 : 1) + row * 0.41;
      const yRow = rowH * (row + 0.5);
      for (let j = 0; j < n; j++) {
        let th = j * st + rot;
        th = Math.atan2(Math.sin(th), Math.cos(th));
        const c = Math.cos(th);
        if (c < 0.04) continue;
        const x = cx + R * Math.sin(th);
        const y = yRow + Math.sin(th * 2 + row) * rowH * 0.05;
        ctx.setTransform(c * dpr, 0, 0, dpr, x * dpr, y * dpr);
        ctx.fillText(L, 0, 0);
      }
    });
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };

  const updateWork = () => {
    const r = work.getBoundingClientRect();
    if (r.bottom < -10 || r.top > innerHeight + 10) return;
    const s = clamp(-r.top, 0, W.total);
    const open = Math.min(clamp(s / W.intro), clamp((W.total - s) / W.outro));
    const k = Math.pow(open, 3);
    if (wall) {
      wall.style.transform = `scale(${1 + (W.maxScale - 1) * k})`;
      wall.style.visibility = k > 0.995 ? 'hidden' : 'visible';
    }
    if (stageTitle) stageTitle.style.opacity = String(clamp(1 - open * 7));
    if (letters) drawLetters(s, open);
    const vw = stage.clientWidth, vh = innerHeight;
    const ring = vw * 0.72;
    cards.forEach((card, i) => {
      const center = W.intro * 0.85 + i * W.per + W.travel / 2;
      const p = (s - center) / (W.travel / 2);
      if (p < -1.05 || p > 1.05) { card.style.opacity = '0'; card.style.transform = 'translate(-50%, -50%) translate3d(200vw, 0, 0)'; return; }
      const a = -p * 0.82; // right side first, then sweep left
      const x = Math.sin(a) * ring;
      const z = -(1 - Math.cos(a)) * ring * 1.25;
      const y = cardY[i] * vh;
      card.style.opacity = '1';
      card.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${(a * 30).toFixed(2)}deg) scale(${cardSize[i].toFixed(3)})`;
    });
  };

  // ------------------------------------------------------------------
  // My way: the statement stands up and the rays turn
  // ------------------------------------------------------------------
  const way = $('.way');
  const wayText = $('.way__text');
  const wayRays = $('.way__rays');
  const updateWay = () => {
    const r = way.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    const enter = clamp(1 - r.top / innerHeight);
    if (wayText) wayText.style.setProperty('--tilt', `${(1 - Math.min(1, enter * 0.6 + p * 0.8)) * 62}deg`);
    if (wayRays) wayRays.style.setProperty('--rot', `${(enter + p) * 18}deg`);
  };

  // ------------------------------------------------------------------
  // Contact: a grid that bulges around the button, the disc and its words
  // ------------------------------------------------------------------
  const cta = $('.cta');
  const ctaBtn = $('.cta__button');
  const grid = makeCanvas($('.cta__grid'));
  const lens = { x: 0, y: 0, tx: 0, ty: 0, r: 0, tr: 0 };
  let ctaOpen = false;
  const centerLens = () => { if (grid) { lens.tx = grid.w / 2; lens.ty = grid.h / 2; } };
  if (cta && finePointer && !reduce) {
    cta.addEventListener('pointermove', (e) => {
      const r = cta.getBoundingClientRect();
      lens.tx = lerp(r.width / 2, e.clientX - r.left, 0.35);
      lens.ty = lerp(r.height / 2, e.clientY - r.top, 0.35);
    });
    cta.addEventListener('pointerleave', centerLens);
  }
  const drawGrid = () => {
    const { ctx, w, h, dpr } = grid;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    lens.x += (lens.tx - lens.x) * 0.1; lens.y += (lens.ty - lens.y) * 0.1;
    lens.tr = (ctaOpen ? 0.42 : 0.3) * Math.min(w, h) * 1.25;
    lens.r += (lens.tr - lens.r) * 0.08;
    const amt = ctaOpen ? 0.55 : 0.32;
    const warp = (x, y) => {
      const dx = x - lens.x, dy = y - lens.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d >= lens.r) return [x, y];
      const f = 1 + amt * Math.pow(1 - d / lens.r, 2);
      return [lens.x + dx * f, lens.y + dy * f];
    };
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.22; ctx.lineWidth = 1;
    ctx.beginPath();
    const cw = w / 12, ch = h / 8;
    for (let gx = 0; gx <= w + 1; gx += cw) {
      for (let y = 0, first = true; y <= h; y += 14, first = false) { const [px, py] = warp(gx, y); if (first) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    }
    for (let gy = 0; gy <= h + 1; gy += ch) {
      for (let x = 0, first = true; x <= w; x += 14, first = false) { const [px, py] = warp(x, gy); if (first) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  const ctaWords = $$('.cta__word');
  let wordTimer = 0, wordIdx = 0;
  const showWord = (i) => ctaWords.forEach((w, j) => w.classList.toggle('on', j === i));
  const openCta = (on) => {
    if (on === ctaOpen) return;
    ctaOpen = on;
    clearInterval(wordTimer);
    if (on) {
      wordIdx = 0; showWord(0);
      if (!reduce) wordTimer = setInterval(() => { wordIdx = (wordIdx + 1) % ctaWords.length; showWord(wordIdx); }, 1100);
    } else showWord(-1);
  };
  if (ctaBtn) {
    ctaBtn.addEventListener('pointerenter', () => openCta(true));
    ctaBtn.addEventListener('pointerleave', () => openCta(false));
    ctaBtn.addEventListener('focus', () => openCta(true));
    ctaBtn.addEventListener('blur', () => openCta(false));
  }

  // ------------------------------------------------------------------
  // Sizing and the main loop
  // ------------------------------------------------------------------
  let dirty = true;
  const resize = () => {
    setMode();
    [waves, room, letters, grid].forEach(sizeCanvas);
    centerLens(); lens.x = lens.tx; lens.y = lens.ty;
    layoutWork();
    fitTitle();
    dirty = true;
  };
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); });
  mqSmall.addEventListener && mqSmall.addEventListener('change', resize);
  resize();

  const updateProse = () => {
    const vh = innerHeight;
    proseWords.forEach(({ p, words }) => {
      const r = p.getBoundingClientRect();
      const t = clamp((vh * 0.98 - r.top) / (r.height + vh * 0.15));
      const n = Math.round(t * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    });
  };

  const frame = (t) => {
    if (lenis) lenis.raf(t);
    if (waves && inView(wavesBox) && (!reduce || dirty)) drawWaves(reduce ? 0 : t);
    if (!staticMode) {
      if (room && about && inView(about)) drawRoom();
      if (work && letters) updateWork();
      if (way) updateWay();
      updateProse();
    } else if (dirty) {
      proseWords.forEach(({ words }) => words.forEach((w) => w.classList.add('on')));
    }
    if (grid && cta && inView(cta)) drawGrid();
    dirty = false;
    requestAnimationFrame(frame);
  };

  // ------------------------------------------------------------------
  // Intro, then go
  // ------------------------------------------------------------------
  const startPage = () => { resize(); doc.classList.add('is-ready'); };
  const intro = $('.intro');
  const runIntro = () => {
    if (!intro || reduce || doc.classList.contains('intro-seen')) { if (intro) intro.remove(); startPage(); return; }
    if (lenis) lenis.stop();
    const count = $('.intro__count', intro);
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1100);
      count.textContent = String(Math.round((1 - Math.pow(1 - p, 3)) * 100)).padStart(3, '0');
      if (p < 1) { requestAnimationFrame(step); return; }
      intro.classList.add('is-done');
      try { sessionStorage.setItem('nt-intro-seen', '1'); } catch (_) { /* storage blocked */ }
      if (lenis) lenis.start();
      setTimeout(startPage, 200);
      setTimeout(() => intro.remove(), 1100);
    };
    requestAnimationFrame(step);
  };
  const fontsReady = document.fonts && document.fonts.ready
    ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))])
    : Promise.resolve();
  fontsReady.then(() => { runIntro(); requestAnimationFrame(frame); });
  window.addEventListener('load', () => { fitTitle(); seps.forEach(buildSep); layoutWork(); });
})();
