/* Site upgrades for Controllers, Assemble, Dec 2026.
   1. Lenis smooth scroll on every page (assets/vendor/lenis).
   2. Homepage walkthrough: the mock cost report builds itself as you scroll (GSAP ScrollTrigger).
   3. Homepage hero background: Vanta.js NET, desktop only, loaded after the page.
   4. Phase matrix: highlights the column under the pointer.
   5. Template and email sign-up forms send through Web3Forms without leaving the page.
   With reduced motion, nothing moves and everything shows in its final state. */
(function () {
  var D = document, W = window;
  var calm = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var me = D.currentScript && D.currentScript.src;
  var base = me ? me.replace(/enhance\.js(\?.*)?$/, '') : 'assets/';
  var G = W.gsap, ST = W.ScrollTrigger;
  if (G && ST) G.registerPlugin(ST);

  /* ---------- 1. Lenis ---------- */
  var lenis = null;
  if (!calm && W.Lenis) {
    lenis = new W.Lenis({ lerp: 0.1, anchors: { offset: -84 }, autoRaf: !G });
    if (G) {
      if (ST) lenis.on('scroll', ST.update);
      G.ticker.add(function (t) { lenis.raf(t * 1000); });
      G.ticker.lagSmoothing(0);
    }
    W.__lenis = lenis;
  }

  /* ---------- 2. Walkthrough ---------- */
  var how = D.querySelector('.how');
  if (how && G && ST && !calm) {
    var mm = G.matchMedia();
    mm.add('(min-width: 961px)', function () {
      how.classList.add('live');
      var steps = how.querySelectorAll('.how-step');
      steps.forEach(function (s, i) {
        ST.create({
          trigger: s, start: 'top 60%', end: 'bottom 60%',
          onToggle: function (self) { if (self.isActive) { steps.forEach(function (o) { o.classList.remove('is-on'); }); s.classList.add('is-on'); } }
        });
      });
      steps[0].classList.add('is-on');

      var q = function (sel) { return how.querySelectorAll(sel); };
      var kpi = {};
      q('[data-to]').forEach(function (b) { kpi[b.getAttribute('data-k')] = b; });
      function counter(k) {
        var b = kpi[k]; if (!b) return null;
        var to = parseFloat(b.getAttribute('data-to')), o = { v: 0 };
        var fmt = function (v) { var n = Math.round(v); return (n < 0 ? '−' : '') + '$' + Math.abs(n) + 'k'; };
        b.textContent = fmt(0);
        return { o: o, to: to, up: function () { b.textContent = fmt(o.v); } };
      }
      var tl = G.timeline({ defaults: { ease: 'power2.out' } });
      tl.set(q('.cr-bud,.cr-act,.cr-fc'), { scaleX: 0, transformOrigin: '0 50%' })
        .set(q('.cr-flag'), { scale: 0 })
        .set(q('.cr-row .vr, .cr-note'), { autoAlpha: 0 });
      [['bud', '.cr-bud'], ['act', '.cr-act'], ['eac', '.cr-fc']].forEach(function (p, i) {
        var c = counter(p[0]);
        tl.addLabel('s' + (i + 1));
        tl.to(q(p[1]), { scaleX: 1, duration: 1, stagger: 0.12 }, 's' + (i + 1));
        if (c) tl.to(c.o, { v: c.to, duration: 1.2, onUpdate: c.up, ease: 'none' }, 's' + (i + 1));
        tl.to({}, { duration: 0.6 });
      });
      var cv = counter('var');
      tl.addLabel('s4')
        .to(q('.cr-flag'), { scale: 1, duration: 0.5, stagger: 0.15, ease: 'back.out(3)' }, 's4')
        .to(q('.cr-row .vr'), { autoAlpha: 1, duration: 0.5, stagger: 0.08 }, 's4')
        .to(q('.cr-note'), { autoAlpha: 1, duration: 0.6 }, 's4+=0.5');
      if (cv) tl.to(cv.o, { v: cv.to, duration: 1, onUpdate: cv.up, ease: 'none' }, 's4');
      tl.to({}, { duration: 0.4 });

      var st = ST.create({
        trigger: how.querySelector('.how-steps'), start: 'top 60%', end: 'bottom 75%',
        scrub: 0.6, animation: tl
      });
      return function () {
        how.classList.remove('live');
        steps.forEach(function (o) { o.classList.remove('is-on'); });
        st.kill(); tl.progress(1).kill();
        G.set(q('.cr-bud,.cr-act,.cr-fc,.cr-flag,.cr-row .vr,.cr-note'), { clearProps: 'all' });
        Object.keys(kpi).forEach(function (k) { var b = kpi[k], v = parseFloat(b.getAttribute('data-to')); b.textContent = (v < 0 ? '−' : '') + '$' + Math.abs(v) + 'k'; });
      };
    });
  }

  /* ---------- 3. Vanta hero background ---------- */
  var hero = D.querySelector('.hero[data-vanta]');
  function webgl() { try { var c = D.createElement('canvas'); return !!(W.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } }
  function load(src, cb) { var s = D.createElement('script'); s.src = src; s.async = true; s.onload = cb; D.head.appendChild(s); }
  if (hero && !calm && webgl() && !(navigator.connection && navigator.connection.saveData)) {
    var fx = null, box = null;
    var start = function () {
      if (fx || W.innerWidth < 961) return;
      box = box || hero.insertBefore(Object.assign(D.createElement('div'), { className: 'vanta-bg' }), hero.firstChild);
      box.setAttribute('aria-hidden', 'true');
      var go = function () {
        if (fx || W.innerWidth < 961 || !W.VANTA) return;
        fx = W.VANTA.NET({
          el: box, THREE: W.THREE, mouseControls: true, touchControls: false, gyroControls: false,
          minHeight: 200, minWidth: 200, scale: 1, scaleMobile: 1,
          color: 0x3e6e9e, backgroundColor: 0x0f2a44, points: 8, maxDistance: 21, spacing: 18, showDots: true
        });
        requestAnimationFrame(function () { box.classList.add('on'); });
      };
      if (W.VANTA && W.THREE) go();
      else load(base + 'vendor/three-0.134.0.min.js', function () { load(base + 'vendor/vanta.net-0.5.24.min.js', go); });
    };
    var stop = function () { if (fx) { fx.destroy(); fx = null; box.classList.remove('on'); } };
    var kick = function () { (W.requestIdleCallback || setTimeout)(start, 600); };
    if (D.readyState === 'complete') kick(); else W.addEventListener('load', kick);
    var rt; W.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (W.innerWidth < 961) stop(); else start(); }, 250); });
  }

  /* ---------- 4. Phase matrix ---------- */
  var pm = D.querySelector('.pm');
  if (pm) {
    var cols = function (i) { return pm.querySelectorAll('tr > :nth-child(' + (i + 1) + ')'); };
    var cur = -1;
    var mark = function (i) {
      if (i === cur) return;
      if (cur > 0) cols(cur).forEach(function (c) { c.classList.remove('col-on'); });
      cur = i;
      if (i > 0) cols(i).forEach(function (c) { c.classList.add('col-on'); });
    };
    pm.addEventListener('mouseover', function (e) { var c = e.target.closest('td,th'); if (c) mark(c.cellIndex); });
    pm.addEventListener('mouseleave', function () { mark(-1); });
    if (G && ST && !calm) {
      G.from(pm.querySelectorAll('tbody td'), {
        autoAlpha: 0, y: 8, duration: 0.5, ease: 'power2.out',
        stagger: { each: 0.025, grid: 'auto', from: 'start', axis: 'x' },
        scrollTrigger: { trigger: pm, start: 'top 80%', once: true }
      });
    }
  }

  /* ---------- 5. Forms that stay on the page ---------- */
  D.querySelectorAll('form[data-inline]').forEach(function (f) {
    var box = f.closest('[data-form-box]') || f.parentElement;
    f.addEventListener('submit', function (e) {
      if (!W.fetch || !W.FormData) return;
      e.preventDefault();
      var btn = f.querySelector('button[type=submit]'); if (btn) btn.disabled = true;
      box.classList.remove('err');
      var data = {}; new FormData(f).forEach(function (v, k) { if (k !== 'redirect') data[k] = v; });
      var ok = function () {
        box.classList.add('sent');
        var dl = box.querySelector('a[data-autodl]'); if (dl) dl.click();
      };
      fetch(f.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (j) {
          if (j && j.success) ok();
          else if (f.hasAttribute('data-soft')) ok();
          else { box.classList.add('err'); if (btn) btn.disabled = false; }
        })
        .catch(function () { if (f.hasAttribute('data-soft')) ok(); else { box.classList.add('err'); if (btn) btn.disabled = false; } });
    });
  });
})();
