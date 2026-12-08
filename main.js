// Neil Todkar, v2
// Smooth scroll (Lenis) + scroll scenes (GSAP ScrollTrigger) on top of a page
// that already works without them. Every effect degrades to static content.
(() => {
  'use strict';

  const doc = document.documentElement;
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqDesktop = window.matchMedia('(min-width: 701px)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduce = mqReduce.matches;
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;
  const hasGsap = !!(gsap && ST);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  if (reduce) doc.classList.add('no-motion');
  if (!hasGsap) doc.classList.add('no-gsap');
  doc.classList.toggle('static-work', !(hasGsap && !reduce && mqDesktop.matches));

  // ------------------------------------------------------------------
  // Images: swap any file that fails to load for a labeled placeholder
  // ------------------------------------------------------------------
  const markMissing = (img) => {
    if (img.dataset.missing || img.closest('.peek')) return;
    img.dataset.missing = '1';
    const ph = document.createElement('div');
    ph.className = 'img-missing';
    ph.setAttribute('role', 'img');
    ph.setAttribute('aria-label', img.alt || 'Image unavailable');
    ph.textContent = img.alt ? `Image missing: ${img.alt}` : 'Image missing';
    img.replaceWith(ph);
  };
  $$('img').forEach((img) => {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) markMissing(img);
    else img.addEventListener('error', () => markMissing(img), { once: true });
  });

  // ------------------------------------------------------------------
  // Text splitting
  // ------------------------------------------------------------------
  let charIndex = 0;
  $$('[data-split]').forEach((word) => {
    const text = word.textContent.trim();
    word.setAttribute('aria-label', text);
    word.textContent = '';
    for (const c of text) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', charIndex++);
      s.textContent = c;
      word.appendChild(s);
    }
  });

  // About statement: wrap each word so it can light up with scroll
  const statement = $('[data-words]');
  if (statement) {
    const wrapWords = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span');
            w.className = 'w';
            w.textContent = part;
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          wrapWords(child);
        }
      });
    };
    wrapWords(statement);
  }

  // Echo letters: each letter gets three outlined ghosts that stack above it
  $$('[data-echo]').forEach((word) => {
    const text = word.textContent.trim();
    word.textContent = '';
    word.setAttribute('aria-hidden', 'true');
    for (const c of text) {
      const el = document.createElement('span');
      el.className = 'el';
      el.textContent = c;
      for (let k = 1; k <= 3; k++) {
        const g = document.createElement('span');
        g.className = 'ghost';
        g.style.setProperty('--k', k);
        g.textContent = c;
        el.appendChild(g);
      }
      word.appendChild(el);
    }
  });

  // ------------------------------------------------------------------
  // Hero title: size so the line (or each word on mobile) fills the width
  // ------------------------------------------------------------------
  const title = $('.hero__title');
  const fitTitle = () => {
    if (!title) return;
    const avail = title.clientWidth * (mqDesktop.matches ? 0.96 : 0.9);
    title.style.fontSize = '100px';
    const words = $$('.word', title);
    const star = $('.star', title);
    const gap = parseFloat(getComputedStyle(title).columnGap) || 0;
    let need;
    if (mqDesktop.matches) {
      need = words.reduce((s, w) => s + w.scrollWidth, 0) + (star ? star.offsetWidth : 0) + gap * 2;
    } else {
      need = Math.max(...words.map((w) => w.scrollWidth));
    }
    if (need > 0) title.style.fontSize = `${(100 * avail) / need}px`;
  };
  fitTitle();

  // ------------------------------------------------------------------
  // Smooth scrolling
  // ------------------------------------------------------------------
  let lenis = null;
  if (hasGsap) gsap.registerPlugin(ST);
  if (window.Lenis && hasGsap && !reduce) {
    try {
      lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
      lenis.on('scroll', ST.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } catch (err) {
      console.warn('[site] smooth scroll disabled:', err);
      lenis = null;
    }
  }

  const navOffset = () => { const n = $('.nav'); return n ? n.offsetHeight + 20 : 0; };
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const toTop = id === '#top';
      const target = toTop ? null : $(id);
      if (!toTop && !target) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(toTop ? 0 : target, { offset: toTop ? 0 : -navOffset(), duration: 1.4 });
      } else if (toTop) {
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      } else {
        window.scrollTo({ top: target.getBoundingClientRect().top + scrollY - navOffset(), behavior: reduce ? 'auto' : 'smooth' });
      }
      if (target) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
      history.replaceState(null, '', id);
    });
  });

  // Scroll percentage in the nav
  const progressEl = $('.js-progress');
  const setProgress = () => {
    if (!progressEl) return;
    const max = doc.scrollHeight - innerHeight;
    const p = max > 0 ? Math.round((scrollY / max) * 100) : 0;
    progressEl.textContent = String(Math.min(100, Math.max(0, p))).padStart(3, '0');
  };
  if (lenis) lenis.on('scroll', setProgress);
  else window.addEventListener('scroll', setProgress, { passive: true });
  setProgress();

  // ------------------------------------------------------------------
  // Intro wipe, then start the hero animation
  // ------------------------------------------------------------------
  const start = () => { fitTitle(); doc.classList.add('is-ready'); if (hasGsap) ST.refresh(); };
  const intro = $('.intro');
  const runIntro = () => {
    if (!intro || reduce || doc.classList.contains('intro-seen')) { if (intro) intro.remove(); start(); return; }
    if (lenis) lenis.stop();
    const count = $('.intro__count', intro);
    const t0 = performance.now();
    const DUR = 1100;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / DUR);
      const eased = 1 - Math.pow(1 - p, 3);
      count.textContent = String(Math.round(eased * 100)).padStart(3, '0');
      if (p < 1) { requestAnimationFrame(step); return; }
      intro.classList.add('is-done');
      try { sessionStorage.setItem('nt-intro-seen', '1'); } catch (_) { /* storage blocked */ }
      if (lenis) lenis.start();
      setTimeout(start, 250);
      setTimeout(() => intro.remove(), 1200);
    };
    requestAnimationFrame(step);
  };
  const fontsReady = document.fonts && document.fonts.ready
    ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))])
    : Promise.resolve();
  fontsReady.then(runIntro);

  // ------------------------------------------------------------------
  // Reveals (plain IntersectionObserver, works without GSAP)
  // ------------------------------------------------------------------
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
  $$('.reveal').forEach((el) => io.observe(el));
  // Tiles start fully clipped, which hides them from the observer, so watch the grid instead
  const tiles = $$('.tile');
  tiles.forEach((el, i) => el.style.setProperty('--d', `${i * 70}ms`));
  const grid = $('.tiles');
  if (grid) {
    const tio = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { tiles.forEach((t) => t.classList.add('in')); tio.disconnect(); }
    }, { threshold: 0.05 });
    tio.observe(grid);
  }

  // ------------------------------------------------------------------
  // Hero field: vertical lines bent by a slow wave, bulging around the cursor
  // ------------------------------------------------------------------
  const canvas = $('.hero__field');
  const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  if (canvas && !ctx) canvas.remove();
  let resizeTimer;
  let resizeField = () => {};
  if (ctx) {
    const frame = canvas.parentElement;
    let w = 0, h = 0, dpr = 1, raf = 0, running = false, scrollAmp = 0;
    const m = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 };
    const SPACING = 9, STEP = 10;

    const draw = (t) => {
      ctx.clearRect(0, 0, w, h);
      m.x += (m.tx - m.x) * 0.1; m.y += (m.ty - m.y) * 0.1;
      const time = reduce ? 0 : t * 0.00025;
      const R = Math.max(140, Math.min(w, h) * 0.38);
      const amp = 26 + scrollAmp * 90;
      const hot = [];
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(236, 235, 232, 0.16)';
      ctx.beginPath();
      for (let x0 = -40; x0 < w + 40; x0 += SPACING) {
        const pts = [];
        let heat = 0;
        for (let y = -STEP; y <= h + STEP; y += STEP) {
          // two layered waves make soft folds in the sheet of lines
          const fold = Math.sin(x0 * 0.006 + time * 1.3) * Math.cos(y * 0.004 - time);
          let x = x0 + amp * fold + 10 * Math.sin(y * 0.02 + x0 * 0.03 + time * 2);
          const dx = x - m.x, dy = y - m.y;
          const k = Math.exp(-(dx * dx + dy * dy) / (2 * R * R * 0.18));
          x += Math.sign(dx || 1) * k * 46;
          heat = Math.max(heat, k);
          pts.push(x, y);
        }
        if (heat > 0.18) { hot.push({ pts, heat }); continue; }
        ctx.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      }
      ctx.stroke();
      for (const line of hot) {
        ctx.strokeStyle = `rgba(244, 12, 63, ${0.25 + line.heat * 0.7})`;
        ctx.beginPath();
        ctx.moveTo(line.pts[0], line.pts[1]);
        for (let i = 2; i < line.pts.length; i += 2) ctx.lineTo(line.pts[i], line.pts[i + 1]);
        ctx.stroke();
      }
    };

    resizeField = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = frame.clientWidth; h = frame.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    };

    const loop = (t) => { draw(t); raf = requestAnimationFrame(loop); };
    const play = () => { if (!running && !reduce) { running = true; raf = requestAnimationFrame(loop); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    resizeField();
    if (!reduce) {
      frame.addEventListener('pointermove', (e) => {
        const r = frame.getBoundingClientRect();
        m.tx = e.clientX - r.left; m.ty = e.clientY - r.top;
      });
      frame.addEventListener('pointerleave', () => { m.tx = -1e4; m.ty = -1e4; });
      new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop())).observe(frame);
      if (hasGsap) {
        ST.create({ trigger: '.hero', start: 'top top', end: 'bottom top', onUpdate: (s) => { scrollAmp = s.progress; } });
      }
    }
  }
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { resizeField(); fitTitle(); }, 120);
  });

  // ------------------------------------------------------------------
  // Scroll scenes
  // ------------------------------------------------------------------
  if (hasGsap) {
    const mm = gsap.matchMedia();

    // Any screen size, motion allowed
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // About statement lights up word by word
      const words = $$('.about__statement .w');
      if (words.length) {
        ST.create({
          trigger: '.about__statement', start: 'top 80%', end: 'bottom 40%',
          onUpdate: (s) => {
            const n = Math.round(s.progress * words.length);
            words.forEach((w, i) => w.classList.toggle('on', i < n));
          },
          onLeave: () => words.forEach((w) => w.classList.add('on')),
        });
      }

      // Echo letters converge as the contact section arrives
      const big = $('.contact__big');
      if (big) {
        gsap.fromTo(big, { '--spread': 1.1 }, {
          '--spread': 0, ease: 'none',
          // created before the pinned scenes above it, so measure after them
          scrollTrigger: { trigger: '.contact', start: 'top 85%', end: 'center 60%', scrub: true, refreshPriority: -1 },
        });
      }

      // Client marquee: drifts on its own, speeds up and flips with scroll velocity
      const track = $('.marquee__track');
      let x = 0, dir = -1;
      const tick = () => {
        if (!track) return;
        const v = lenis ? lenis.velocity : 0;
        if (Math.abs(v) > 0.5) dir = v > 0 ? -1 : 1;
        x += dir * (0.6 + Math.min(Math.abs(v) * 0.35, 18));
        const half = track.scrollWidth / 2;
        if (half > 0) { if (x <= -half) x += half; if (x > 0) x -= half; }
        track.style.transform = `translate3d(${x}px,0,0)`;
      };
      gsap.ticker.add(tick);
      return () => { gsap.ticker.remove(tick); if (track) track.style.transform = ''; };
    });

    // Desktop scenes
    mm.add('(min-width: 701px) and (prefers-reduced-motion: no-preference)', () => {
      doc.classList.remove('static-work');

      // Hero: the two words drift apart and the title lifts away as you leave
      const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.hero__title .word:first-of-type', { xPercent: -14, ease: 'none', scrollTrigger: heroST });
      gsap.to('.hero__title .word:last-of-type', { xPercent: 10, ease: 'none', scrollTrigger: { ...heroST } });
      gsap.to('.hero__title', { yPercent: -30, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center top', end: 'bottom top', scrub: true } });

      // Tunnel walls slide toward you while the about column passes
      const walls = $$('.tunnel__wall');
      if (walls.length) {
        gsap.fromTo(walls, { '--shift': '0px' }, { '--shift': '1400px', ease: 'none', scrollTrigger: { trigger: '.about', start: 'top bottom', end: 'bottom top', scrub: true } });
      }

      // Portal: the arch grows until it swallows the screen
      const arch = $('.portal__arch');
      if (arch) {
        const cover = () => Math.max(innerWidth / arch.offsetWidth, innerHeight / arch.offsetHeight) * 2.6;
        gsap.timeline({ scrollTrigger: { trigger: '.portal', start: 'top top', end: '+=140%', pin: true, scrub: 0.6, invalidateOnRefresh: true } })
          .to(arch, { scale: cover, ease: 'power2.in', duration: 1 }, 0)
          .to('.portal__arch span', { opacity: 0, scale: 1.6, stagger: 0.05, ease: 'power1.in', duration: 0.45 }, 0.1);
      }

      // Scene: letter columns slide at different speeds; cards rise through depth
      const scene = $('.scene');
      if (scene) {
        const cards = $$('.card', scene);
        cards.forEach((c) => c.style.setProperty('--x', c.dataset.x || 10));
        const tl = gsap.timeline({
          scrollTrigger: { trigger: scene, start: 'top top', end: () => `+=${cards.length * 70}%`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
        });
        $$('.col', scene).forEach((col) => {
          const s = parseFloat(col.dataset.speed) || 0.5;
          tl.fromTo(col, { yPercent: s > 0 ? -45 : 0, rotateX: 18 }, { yPercent: s > 0 ? 0 : -45, rotateX: -18, ease: 'none', duration: 1 }, 0);
        });
        const DUR = 0.5;
        const spacing = (1 - DUR) / Math.max(1, cards.length - 1);
        cards.forEach((c, i) => {
          const depth = parseFloat(c.dataset.depth) || 1;
          tl.fromTo(c,
            { y: 0, scale: 0.75 * depth, rotate: i % 2 ? 3 : -3 },
            { y: () => -(innerHeight + c.offsetHeight * 1.3) * (0.8 + depth * 0.2), scale: 1.05 * depth, rotate: i % 2 ? -2 : 2, ease: 'none', duration: DUR },
            i * spacing);
        });
      }

      // Nav: highlight the section in view
      $$('.nav__links a').forEach((a) => {
        const sec = $(a.getAttribute('href'));
        if (!sec) return;
        ST.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-active', s.isActive) });
      });

      return () => doc.classList.add('static-work');
    });
  }

  // ------------------------------------------------------------------
  // Magnetic nav links
  // ------------------------------------------------------------------
  if (finePointer && !reduce) {
    $$('[data-magnet]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.35}px, ${(e.clientY - (r.top + r.height / 2)) * 0.5}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  // ------------------------------------------------------------------
  // Work index: preview image trails the cursor on hover
  // ------------------------------------------------------------------
  const peek = $('.peek');
  const list = $('.work__list');
  if (peek && list && finePointer && !reduce) {
    const img = $('img', peek);
    const pos = { x: 0, y: 0, tx: 0, ty: 0 };
    const last = { x: -1, y: -1 };
    let active = false, raf = 0, pending = false;

    $$('[data-img]', list).forEach((row) => { const p = new Image(); p.src = row.dataset.img; });
    img.addEventListener('error', () => peek.classList.remove('on'));

    const tick = () => {
      pos.x += (pos.tx - pos.x) * 0.16;
      pos.y += (pos.ty - pos.y) * 0.16;
      const tilt = Math.max(-8, Math.min(8, (pos.tx - pos.x) * 0.08));
      peek.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(0, -50%) rotate(${tilt}deg)`;
      if (active || Math.abs(pos.tx - pos.x) > 0.5) raf = requestAnimationFrame(tick);
    };
    const show = (row) => {
      const src = row && row.dataset.img;
      if (!src) { peek.classList.remove('on'); return; }
      if (img.getAttribute('src') !== src) img.src = src;
      peek.classList.add('on');
      if (!active) { active = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
    };
    list.addEventListener('pointermove', (e) => {
      last.x = e.clientX; last.y = e.clientY;
      pos.tx = e.clientX + 32; pos.ty = e.clientY;
      if (!active) { pos.x = pos.tx; pos.y = pos.ty; }
    });
    $$('.row', list).forEach((row) => row.addEventListener('pointerenter', () => show(row)));
    list.addEventListener('pointerleave', () => { peek.classList.remove('on'); active = false; });

    // When the page scrolls under a still cursor, re-check what is beneath it
    const recheck = () => {
      if (!active || pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        const el = document.elementFromPoint(last.x, last.y);
        const row = el && el.closest('.work__list .row');
        if (!row) { peek.classList.remove('on'); active = false; return; }
        show(row);
      });
    };
    if (lenis) lenis.on('scroll', recheck);
    else window.addEventListener('scroll', recheck, { passive: true });
  }

  // Let layout-dependent triggers settle once images arrive
  window.addEventListener('load', () => { fitTitle(); if (hasGsap) ST.refresh(); });
})();
