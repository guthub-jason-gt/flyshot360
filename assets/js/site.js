/* Zánganos vs. Zancudos: site behaviour. No dependencies. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, body = doc.body;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* Opened straight from a folder (file://)? Folder links need index.html added. */
  if (location.protocol === 'file:') {
    $$('a[href]').forEach(function (a) {
      var h = a.getAttribute('href');
      if (!h || /^(https?:|mailto:|tel:|#)/.test(h)) return;
      var parts = h.split('#'), p = parts[0];
      if (p === '' ) return;
      if (/\/$/.test(p)) p += 'index.html';
      else if (p === '.' || p === '..' || /\/\.\.?$/.test(p)) p += '/index.html';
      a.setAttribute('href', p + (parts[1] ? '#' + parts[1] : ''));
    });
  }

  /* Header: solid once the page has moved; dock (phone button) after the first screen. */
  var header = $('.site-header'), dock = $('.dock');
  var lastY = 0, ctaOnScreen = 0;
  var onScroll = function () {
    var y = window.pageYOffset || root.scrollTop;
    if (header) header.classList.toggle('is-solid', y > 24 || header.hasAttribute('data-solid'));
    if (dock) {
      dock.classList.toggle('is-up', y > window.innerHeight * 0.55);
      if (ctaOnScreen > 0 || (y > lastY + 4 && y > 200)) dock.classList.add('is-hidden');
      else if (y < lastY - 4) dock.classList.remove('is-hidden');
    }
    lastY = y;
  };
  if (dock && 'IntersectionObserver' in window) {
    var seen = [];
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        var i = seen.indexOf(en.target);
        if (en.isIntersecting && i < 0) seen.push(en.target);
        if (!en.isIntersecting && i >= 0) seen.splice(i, 1);
      });
      ctaOnScreen = seen.length;
      if (ctaOnScreen > 0) dock.classList.add('is-hidden');
    }, { threshold: 0.2 });
    $$('.hero__actions, .phero__actions, .cta__actions, .composer, .article-cta').forEach(function (el) { cio.observe(el); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Phone menu */
  var burger = $('.burger'), drawer = $('.drawer');
  if (burger && drawer) {
    var setOpen = function (open) {
      root.classList.toggle('nav-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', burger.getAttribute(open ? 'data-close' : 'data-open'));
    };
    burger.addEventListener('click', function () { setOpen(!root.classList.contains('nav-open')); });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  }

  /* Reveal on scroll */
  var revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

  /* Hero film: the still shows first; the film loads after the page and fades in. */
  var hv = $('.hero__media video');
  if (hv) {
    var conn = navigator.connection || {};
    var lite = reduce || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
    if (!lite) {
      /* An upright window gets the tall film, any other shape the wide one. If the window changes shape
         (a phone turned on its side, a browser window dragged narrower), the film changes with it. */
      var upright = window.matchMedia('(max-aspect-ratio: 4/5)'), showing = '';
      var startFilm = function () {
        var base = hv.getAttribute(upright.matches ? 'data-tall' : 'data-wide');
        if (!base || base === showing) return;
        showing = base;
        hv.classList.remove('is-playing');
        var can = hv.canPlayType('video/webm; codecs="vp9"');
        /* the build's version stamp goes on the address, so a browser never plays a stale copy of the film */
        var stamp = hv.getAttribute('data-v') ? '?v=' + hv.getAttribute('data-v') : '';
        hv.src = base + (can ? '.webm' : '.mp4') + stamp;
        hv.muted = true;
        hv.addEventListener('playing', function () { hv.classList.add('is-playing'); }, { once: true });
        hv.addEventListener('error', function () { if (/\.webm(\?|$)/.test(hv.src)) { hv.src = base + '.mp4' + stamp; hv.play().catch(function () {}); } }, { once: true });
        var p = hv.play();
        if (p && p.catch) p.catch(function () {});
      };
      if (doc.readyState === 'complete') setTimeout(startFilm, 300);
      else window.addEventListener('load', function () { setTimeout(startFilm, 300); });
      var reshape = function () { if (showing) startFilm(); };
      if (upright.addEventListener) upright.addEventListener('change', reshape);
      else if (upright.addListener) upright.addListener(reshape);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            if (!hv.src) return;
            if (en.isIntersecting) { var p = hv.play(); if (p && p.catch) p.catch(function () {}); } else hv.pause();
          });
        }, { threshold: 0.05 }).observe(hv);
      }
    }
  }

  /* Flight plan. On its own it loops; inside a "story" section it follows the step being read. */
  $$('.plan').forEach(function (plan) {
    var path = $('.p-path', plan), swath = $('.p-swath', plan), drone = $('.p-drone', plan);
    if (!path || !drone) return;
    var len = path.getTotalLength();
    var setProgress = function (k) {
      var d = len * k;
      path.style.strokeDasharray = d + ' ' + (len + 10);
      if (swath) swath.style.strokeDasharray = d + ' ' + (len + 10);
      var pt = path.getPointAtLength(d), p2 = path.getPointAtLength(Math.min(len, d + 2));
      var ang = Math.atan2(p2.y - pt.y, p2.x - pt.x) * 180 / Math.PI;
      drone.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ') rotate(' + (k >= 1 ? 0 : ang + 90).toFixed(1) + ')');
    };
    var ease = function (k) { return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; };
    var story = plan.closest('.story');
    var raf = 0;
    var fly = function (dur, loop) {
      cancelAnimationFrame(raf);
      var start = null;
      var frame = function (t) {
        if (start === null) start = t;
        var el = t - start, k = Math.min(1, el / dur);
        setProgress(k < 1 ? ease(k) : 1);
        if (k < 1) raf = requestAnimationFrame(frame);
        else if (loop) { if (el > dur + 2600) start = null; raf = requestAnimationFrame(frame); }
      };
      raf = requestAnimationFrame(frame);
    };
    if (!story) {
      if (reduce || !('IntersectionObserver' in window)) { setProgress(1); return; }
      setProgress(0);
      new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) fly(11000, true); else cancelAnimationFrame(raf); });
      }, { threshold: 0.25 }).observe(plan);
      return;
    }
    var steps = $$('.story__steps .step', story), stageEl = $('.story__stage', story), stage = -1;
    var setStage = function (n) {
      if (n === stage) return;
      stage = n;
      plan.setAttribute('data-stage', String(n));
      cancelAnimationFrame(raf);
      if (n < 2) setProgress(0);
      else if (n === 2 && !reduce) fly(8500, false);
      else setProgress(1);
    };
    var ticking = false;
    var update = function () {
      ticking = false;
      var wide = window.innerWidth >= 960, vh = window.innerHeight;
      var sb = stageEl.getBoundingClientRect().bottom;
      var ref = wide ? vh * 0.52 : sb + (vh - sb) * 0.3;
      var active = 0;
      steps.forEach(function (st, i) { if (st.getBoundingClientRect().top <= ref) active = i; });
      steps.forEach(function (st, i) { st.classList.toggle('is-active', i === active); });
      setStage(parseInt(steps[active].getAttribute('data-stage'), 10) || 0);
    };
    var onMove = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll', onMove, { passive: true });
    window.addEventListener('resize', onMove);
    update();
  });

  /* Area map: the shapes and the name chips light each other up */
  $$('.area').forEach(function (area) {
    var readout = $('.area__readout strong', area), idle = readout ? readout.textContent : '';
    var on = function (slug) {
      $$('.muni', area).forEach(function (m) { m.classList.toggle('is-on', m.getAttribute('data-slug') === slug); });
      $$('.munis li', area).forEach(function (li) { li.classList.toggle('is-on', li.getAttribute('data-slug') === slug); });
      var m = slug && $('.muni[data-slug="' + slug + '"]', area);
      if (readout) readout.textContent = m ? m.getAttribute('data-name') : idle;
    };
    $$('.muni, .munis li', area).forEach(function (el) {
      var slug = el.getAttribute('data-slug');
      el.addEventListener('mouseenter', function () { on(slug); });
      el.addEventListener('focus', function () { on(slug); });
      el.addEventListener('click', function () { on(slug); });
    });
    area.addEventListener('mouseleave', function () { on(null); });
  });

  /* Message builder: writes the WhatsApp message. Nothing is stored or sent by this site. */
  var composer = $('.composer');
  if (composer) {
    var number = (composer.getAttribute('data-wa') || '').replace(/\D/g, '');
    var btn = $('[data-send]', composer);
    if (!number) { if (btn) { btn.setAttribute('aria-disabled', 'true'); btn.classList.add('is-disabled'); } }
    composer.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!number) return;
      var val = function (n) { var f = composer.elements[n]; return f && f.value ? String(f.value).trim() : ''; };
      var lines = [composer.getAttribute('data-greeting') || ''];
      $$('[data-line]', composer).forEach(function (f) {
        var v = String(f.value || '').trim();
        if (v) lines.push(f.getAttribute('data-line') + ': ' + v);
      });
      var msg = val('message');
      if (msg) lines.push('', msg);
      window.open('https://wa.me/' + number + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  }

  /* Year in the footer */
  $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
})();
