/* Pointer animations for Controllers, Assemble.
   Cards tilt slightly toward the pointer with a soft light that follows it;
   dashboard screenshots zoom gently and pan toward the pointer.
   Plain JS, no dependencies. Off for touch screens and for visitors who
   prefer reduced motion. Hairline figures load only where a page has one. */
(function () {
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (fine && !calm) {
    document.documentElement.classList.add('pfx');
    var bind = function (el, max) {
      var raf = 0, x = 0.5, y = 0.5;
      var paint = function () {
        raf = 0;
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        el.style.setProperty('--rx', ((0.5 - y) * max).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((x - 0.5) * max).toFixed(2) + 'deg');
      };
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        x = (e.clientX - r.left) / r.width; y = (e.clientY - r.top) / r.height;
        el.classList.add('is-live');
        if (!raf) raf = requestAnimationFrame(paint);
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-live'); x = 0.5; y = 0.5;
        if (!raf) raf = requestAnimationFrame(paint);
      });
    };
    document.querySelectorAll('.card').forEach(function (el) { bind(el, 5); });
    document.querySelectorAll('figure.fig').forEach(function (el) { bind(el, 3); });
  }

  var spots = document.querySelectorAll('[data-hairline]');
  if (spots.length) {
    var here = document.currentScript && document.currentScript.src;
    var url = new URL('vendor/hairline/hairline.js', here || location.href).href;
    import(url).then(function (h) {
      spots.forEach(function (el) {
        var make = h[el.getAttribute('data-hairline')];
        if (make) make(el, { intensity: 0.6, theme: 'dark', play: !calm, label: el.getAttribute('aria-label') || undefined });
      });
    }).catch(function () {});
  }
})();
