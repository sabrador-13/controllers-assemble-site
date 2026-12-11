/* Motion for Controllers, Assemble.
   1. Sections, cards and screenshots ease in as they scroll into view.
   2. Headline numbers count up.
   3. Animated mock dashboards: <div class="mdash" data-mdash="PRESET"></div>
      (add class "mini" for the small homepage version). Every figure in them is mock data.
   Plain JS, no dependencies. With reduced motion everything shows in its final state.
   The page head sets html.mo before first paint; without it nothing is hidden. */
(function () {
  window.__mo = 1;
  var D = document, H = D.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var NS = 'http://www.w3.org/2000/svg';
  var C = { navy: '#0F2A44', steel: '#3E6E9E', soft: '#9DB8D6', mist: '#EEF1F4', line: '#E1E6EC', amber: '#F2A541', ink: '#4A5868', grey: '#B8C4D1' };
  var uid = 0;

  function ease(t) { return 1 - Math.pow(1 - t, 4); }
  function tw(dur, delay, fn) {
    if (calm) { fn(1); return; }
    var s = null;
    fn(0);
    requestAnimationFrame(function f(now) {
      if (s === null) s = now + delay;
      var t = Math.min(1, Math.max(0, (now - s) / dur));
      fn(ease(t));
      if (t < 1) requestAnimationFrame(f);
    });
  }
  function el(tag, a, p, txt) {
    var n = D.createElementNS(NS, tag);
    for (var k in a) n.setAttribute(k, a[k]);
    if (txt != null) n.textContent = txt;
    if (p) p.appendChild(n);
    return n;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function money(v, d) { return v.toFixed(d == null ? 1 : d); }
  function when(node, fn, th) {
    if (calm || !hasIO) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } });
    }, { threshold: th || 0.3 });
    io.observe(node);
  }
  // Clip rectangle that wipes left to right; returns a setter for 0..1
  function wipe(s, W, Hh) {
    var id = 'mw' + (++uid);
    var cp = el('clipPath', { id: id }, el('defs', {}, s));
    var r = el('rect', { x: 0, y: 0, width: 0, height: Hh }, cp);
    return { id: 'url(#' + id + ')', set: function (k) { r.setAttribute('width', W * k); } };
  }

  /* ---------- counters ---------- */
  function count(node, delay) {
    var to = parseFloat(node.getAttribute('data-count'));
    var dec = +(node.getAttribute('data-dec') || 0);
    var pre = node.getAttribute('data-prefix') || '', suf = node.getAttribute('data-suffix') || '';
    var from = parseFloat(node.getAttribute('data-from') || 0);
    var minus = '−';
    tw(1400, delay || 0, function (k) {
      var v = lerp(from, to, k);
      var txt = Math.abs(v).toFixed(dec);
      node.textContent = (v < 0 ? minus : '') + pre + txt + suf;
    });
  }

  /* ---------- chart renderers: build hidden, return play() ---------- */
  var R = {};

  // Horizontal before/after bars
  R.compare = function (s, W, Hh, p, mini) {
    var lx = mini ? 58 : 92, rx = W - 4, n = p.rows.length, gap = Hh / n, bh = mini ? 22 : 30, plays = [];
    p.rows.forEach(function (r, i) {
      var cy = gap * i + gap / 2;
      el('text', { x: 0, y: cy + 4, 'class': 'lb' }, s, r.label);
      el('rect', { x: lx, y: cy - bh / 2, width: rx - lx, height: bh, rx: 6, fill: C.mist }, s);
      var w = Math.max((rx - lx) * r.v / r.max, 6);
      var b = el('rect', { x: lx, y: cy - bh / 2, width: 0, height: bh, rx: 6, fill: r.c || C.steel }, s);
      var inside = w > (rx - lx) * 0.55;
      var t = el('text', { y: cy + 4.5, 'class': 'val', 'text-anchor': inside ? 'end' : 'start', fill: inside ? '#fff' : C.navy, opacity: 0 }, s, r.text);
      plays.push(function () {
        tw(1000, 250 + i * 650, function (k) {
          b.setAttribute('width', w * k);
          t.setAttribute('x', inside ? lx + w * k - 10 : lx + w * k + 8);
          t.setAttribute('opacity', k > 0.6 ? (k - 0.6) / 0.4 : 0);
        });
      });
    });
    return function () { plays.forEach(function (f) { f(); }); };
  };

  // Half-circle gauge that fills to the "before" value, pauses, then climbs to "after"
  R.gauge = function (s, W, Hh, p, mini) {
    var cx = W / 2, cy = Hh - (mini ? 6 : 18), r = Math.min(W / 2 - 12, cy - 8), sw = mini ? 12 : 18;
    function pt(v, rr) { var a = Math.PI * (1 - (v - p.min) / (100 - p.min)); return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)]; }
    function arc(v1, rr) { var a = pt(p.min, rr), b = pt(Math.max(v1, p.min + 0.01), rr); return 'M' + a + ' A' + rr + ' ' + rr + ' 0 0 1 ' + b; }
    el('path', { d: arc(100, r), fill: 'none', stroke: C.mist, 'stroke-width': sw, 'stroke-linecap': 'round' }, s);
    var f = el('path', { d: arc(p.min, r), fill: 'none', stroke: C.steel, 'stroke-width': sw, 'stroke-linecap': 'round' }, s);
    var t1 = pt(p.from, r - sw / 2 - 3), t2 = pt(p.from, r + sw / 2 + 3);
    var tick = el('line', { x1: t1[0], y1: t1[1], x2: t2[0], y2: t2[1], stroke: C.navy, 'stroke-width': 2, opacity: 0 }, s);
    var big = el('text', { x: cx, y: cy - (mini ? 10 : 34), 'class': mini ? 'big' : 'big xl', 'text-anchor': 'middle' }, s, p.min + '%');
    var tlab = null;
    if (!mini) {
      el('text', { x: cx - r, y: cy + 18, 'class': 'ax', 'text-anchor': 'middle' }, s, p.min + '%');
      el('text', { x: cx + r, y: cy + 18, 'class': 'ax', 'text-anchor': 'middle' }, s, '100%');
      tlab = el('text', { x: cx, y: cy - 6, 'class': 'ax', 'text-anchor': 'middle', opacity: 0 }, s, 'up from ' + p.from + '%');
    }
    return function () {
      tw(900, 200, function (k) {
        var v = lerp(p.min, p.from, k);
        f.setAttribute('d', arc(v, r)); big.textContent = Math.round(v) + '%';
        if (k === 1) { tick.setAttribute('opacity', 1); if (tlab) tlab.setAttribute('opacity', 1); }
      });
      tw(1100, 1500, function (k) {
        if (k === 0) return;
        var v = lerp(p.from, p.to, k);
        f.setAttribute('d', arc(v, r)); big.textContent = Math.round(v) + (k === 1 ? p.suffix : '%');
      });
    };
  };

  // Rows of dots (or small documents); flagged ones turn amber
  R.dots = function (s, W, Hh, p, mini) {
    var lx = mini ? 58 : 92, n = p.rows.length, gap = Hh / n, plays = [];
    var max = 0; p.rows.forEach(function (r) { max = Math.max(max, r.n); });
    var step = Math.min((W - lx - (p.endText ? 44 : 4)) / max, mini ? 22 : 40);
    p.rows.forEach(function (r, i) {
      var cy = gap * i + gap / 2, items = [];
      el('text', { x: 0, y: cy + 4, 'class': 'lb' }, s, r.label);
      for (var j = 0; j < r.n; j++) {
        var x = lx + step * j + step / 2, flag = (r.flag || []).indexOf(j) > -1, g;
        if (p.shape === 'doc') {
          var dw = step * 0.62, dh = dw * 1.3;
          g = el('g', { transform: 'translate(' + x + ' ' + cy + ') scale(0)' }, s);
          el('rect', { x: -dw / 2, y: -dh / 2, width: dw, height: dh, rx: 2.5, fill: '#fff', stroke: C.steel, 'stroke-width': 1.5 }, g);
          for (var q = 0; q < 3; q++) el('line', { x1: -dw / 2 + 4, x2: dw / 2 - 4, y1: dh * (q * 0.22 - 0.22), y2: dh * (q * 0.22 - 0.22), stroke: C.soft, 'stroke-width': 1.5 }, g);
        } else {
          g = el('circle', { cx: x, cy: cy, r: 0, fill: C.steel }, s);
        }
        items.push({ g: g, x: x, flag: flag });
      }
      var et = p.endText ? el('text', { x: lx + step * r.n + 10, y: cy + 4.5, 'class': 'val', opacity: 0 }, s, r.text) : null;
      plays.push(function () {
        var rr = Math.min(step * 0.36, mini ? 8 : 12);
        items.forEach(function (it, j) {
          tw(450, 150 + i * 900 + j * 55, function (k) {
            if (p.shape === 'doc') it.g.setAttribute('transform', 'translate(' + it.x + ' ' + cy + ') scale(' + k + ')');
            else it.g.setAttribute('r', rr * k);
          });
          if (it.flag) tw(300, 150 + i * 900 + r.n * 55 + 250, function (k) { if (k > 0.5) it.g.setAttribute('fill', C.amber); });
        });
        if (et) tw(400, 150 + i * 900 + r.n * 55 + 200, function (k) { et.setAttribute('opacity', k); });
      });
    });
    if (!mini && p.dotLegend) {
      var lg = el('g', {}, s);
      el('circle', { cx: W - 120, cy: 8, r: 5, fill: C.steel }, lg); el('text', { x: W - 111, y: 12, 'class': 'ax' }, lg, 'on time');
      el('circle', { cx: W - 58, cy: 8, r: 5, fill: C.amber }, lg); el('text', { x: W - 49, y: 12, 'class': 'ax' }, lg, 'slipped');
    }
    return function () { plays.forEach(function (f) { f(); }); };
  };

  // Lines over months: plan (dashed) and actual (solid), drawn left to right
  R.lines = function (s, W, Hh, p, mini) {
    var pl = mini ? 4 : 44, pr = mini ? 92 : 110, pt = mini ? 8 : 14, pb = mini ? 6 : 26;
    var all = p.plan.concat(p.actual), lo = p.lo != null ? p.lo : 0, hi = Math.max.apply(null, all) * 1.06;
    var n = p.plan.length;
    function X(i) { return pl + (W - pl - pr) * i / (n - 1); }
    function Y(v) { return pt + (Hh - pt - pb) * (1 - (v - lo) / (hi - lo)); }
    function path(arr) { return arr.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join(' '); }
    if (!mini) {
      [0, 0.5, 1].forEach(function (f) {
        var v = lo + (hi / 1.06 - lo) * f;
        var y = Y(v);
        el('line', { x1: pl, x2: W - pr, y1: y, y2: y, stroke: C.line }, s);
        el('text', { x: pl - 8, y: y + 4, 'class': 'ax', 'text-anchor': 'end' }, s, p.unit[0] + money(v, p.dec || 0) + p.unit[1]);
      });
      'JFMAMJJASOND'.split('').forEach(function (m, i) { if (i < n) el('text', { x: X(i), y: Hh - 8, 'class': 'ax', 'text-anchor': 'middle' }, s, m); });
    } else {
      el('line', { x1: pl, x2: W - pr, y1: Hh - pb, y2: Hh - pb, stroke: C.line }, s);
    }
    var w = wipe(s, W, Hh);
    var g = el('g', { 'clip-path': w.id }, s);
    el('path', { d: path(p.plan), fill: 'none', stroke: C.soft, 'stroke-width': mini ? 2 : 2.5, 'stroke-dasharray': '5 5' }, g);
    var na = p.actual.length;
    el('path', { d: path(p.actual), fill: 'none', stroke: C.steel, 'stroke-width': mini ? 2.5 : 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
    var ex = X(na - 1), ey = Y(p.actual[na - 1]);
    var dot = el('circle', { cx: ex, cy: ey, r: 0, fill: C.steel, stroke: '#fff', 'stroke-width': 2 }, s);
    var lab = el('text', { x: ex + 10, y: ey + 4, 'class': 'val', opacity: 0 }, s, p.endText);
    if (!mini) {
      var lg = el('g', {}, s);
      el('line', { x1: pl, x2: pl + 22, y1: 0 + 6, y2: 6, stroke: C.steel, 'stroke-width': 3 }, lg); el('text', { x: pl + 28, y: 10, 'class': 'ax' }, lg, p.names[1]);
      el('line', { x1: pl + 100, x2: pl + 122, y1: 6, y2: 6, stroke: C.soft, 'stroke-width': 2.5, 'stroke-dasharray': '5 5' }, lg); el('text', { x: pl + 128, y: 10, 'class': 'ax' }, lg, p.names[0]);
    }
    return function () {
      tw(1800, 200, w.set);
      tw(400, 1900, function (k) { dot.setAttribute('r', 5 * k); lab.setAttribute('opacity', k); });
    };
  };

  // Monthly budget vs actual bars, forecast months faded, overruns flagged
  R.bva = function (s, W, Hh, p) {
    var pl = 4, pr = 4, pt = 16, pb = 22, n = p.budget.length;
    var hi = Math.max.apply(null, p.budget.concat(p.actual, p.forecast)) * 1.12;
    var slot = (W - pl - pr) / n, bw = slot * 0.3;
    function Y(v) { return pt + (Hh - pt - pb) * (1 - v / hi); }
    el('line', { x1: pl, x2: W - pr, y1: Hh - pb, y2: Hh - pb, stroke: C.line }, s);
    var bars = [];
    for (var i = 0; i < n; i++) {
      var x = pl + slot * i + slot / 2;
      var bud = el('rect', { x: x - bw - 1, width: bw, y: Hh - pb, height: 0, rx: 2, fill: C.mist, stroke: C.soft, 'stroke-width': 1 }, s);
      var isAct = i < p.actual.length, v = isAct ? p.actual[i] : p.forecast[i - p.actual.length];
      var act = el('rect', { x: x + 1, width: bw, y: Hh - pb, height: 0, rx: 2, fill: C.steel, opacity: isAct ? 1 : 0.35 }, s);
      el('text', { x: x, y: Hh - 6, 'class': 'ax', 'text-anchor': 'middle' }, s, 'JFMAMJJASOND'[i]);
      var flag = null;
      if (isAct && v > p.budget[i] * 1.04) {
        flag = el('circle', { cx: x + 1 + bw / 2, cy: Y(v) - 9, r: 0, fill: C.amber }, s);
      }
      bars.push({ bud: bud, act: act, b: p.budget[i], v: v, flag: flag });
    }
    var note = p.flagNote ? el('text', { x: W - pr, y: 10, 'class': 'ax', 'text-anchor': 'end', opacity: 0 }, s, p.flagNote) : null;
    return function () {
      bars.forEach(function (o, i) {
        tw(800, 150 + i * 70, function (k) {
          var yb = Y(o.b * k), ya = Y(o.v * k);
          o.bud.setAttribute('y', Math.min(yb, Hh - pb)); o.bud.setAttribute('height', Hh - pb - yb);
          o.act.setAttribute('y', ya); o.act.setAttribute('height', Hh - pb - ya);
        });
        if (o.flag) tw(400, 150 + n * 70 + 500 + i * 30, function (k) { o.flag.setAttribute('r', 4.5 * k); });
      });
      if (note) tw(500, 150 + n * 70 + 700, function (k) { note.setAttribute('opacity', k); });
    };
  };

  // Variance waterfall: start total, drivers up or down, end total
  R.waterfall = function (s, W, Hh, p) {
    var pl = 4, pr = 4, pt = 20, pb = 34, n = p.steps.length, run = 0, lo = p.lo, hi = 0, bars = [];
    p.steps.forEach(function (st) { if (st.total) run = st.v; else run += st.v; hi = Math.max(hi, run); });
    hi *= 1.04; run = 0;
    var slot = (W - pl - pr) / n, bw = slot * 0.56;
    function Y(v) { return pt + (Hh - pt - pb) * (1 - (v - lo) / (hi - lo)); }
    el('line', { x1: pl, x2: W - pr, y1: Hh - pb, y2: Hh - pb, stroke: C.line }, s);
    p.steps.forEach(function (st, i) {
      var x = pl + slot * i + slot / 2, a, b, fill;
      if (st.total) { a = lo; b = st.v; run = st.v; fill = C.navy; }
      else { a = run; b = run + st.v; run = b; fill = st.v > 0 ? C.amber : C.steel; }
      var top = Math.max(a, b), bot = Math.min(a, b);
      var r = el('rect', { x: x - bw / 2, width: bw, y: Y(bot), height: 0, rx: 2, fill: fill }, s);
      var lab = (st.total ? '' : (st.v > 0 ? '+' : '−')) + p.unit + Math.abs(st.v) + 'k';
      var t = el('text', { x: x, y: Y(top) - 6, 'class': 'val', 'text-anchor': 'middle', opacity: 0 }, s, lab);
      var words = st.label.split(' ');
      words.forEach(function (wd, j) { el('text', { x: x, y: Hh - pb + 15 + j * 12, 'class': 'ax', 'text-anchor': 'middle' }, s, wd); });
      bars.push({ r: r, t: t, top: top, bot: bot, grow: st.total || st.v > 0 ? 'up' : 'down' });
    });
    return function () {
      bars.forEach(function (o, i) {
        tw(600, 150 + i * 320, function (k) {
          var h = (Y(o.bot) - Y(o.top)) * k;
          if (o.grow === 'up') { o.r.setAttribute('y', Y(o.bot) - h); }
          else { o.r.setAttribute('y', Y(o.top)); }
          o.r.setAttribute('height', h);
          o.t.setAttribute('opacity', k > 0.7 ? (k - 0.7) / 0.3 : 0);
        });
      });
    };
  };

  // Checklist that ticks off in order, with a progress bar
  R.checklist = function (s, W, Hh, p) {
    var n = p.items.length, top = 34, row = (Hh - top) / n, items = [];
    el('rect', { x: 0, y: 6, width: W, height: 8, rx: 4, fill: C.mist }, s);
    var bar = el('rect', { x: 0, y: 6, width: 0, height: 8, rx: 4, fill: C.steel }, s);
    var pct = el('text', { x: W, y: 30, 'class': 'ax', 'text-anchor': 'end' }, s, '0% done');
    p.items.forEach(function (txt, i) {
      var cy = top + row * i + row / 2;
      var c = el('circle', { cx: 12, cy: cy, r: 10, fill: '#fff', stroke: C.grey, 'stroke-width': 1.5 }, s);
      var ck = el('path', { d: 'M6.5 ' + cy + ' l3.8 3.8 l7.2 -7.6', fill: 'none', stroke: '#fff', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': 18, 'stroke-dashoffset': 18 }, s);
      var t = el('text', { x: 34, y: cy + 4.5, 'class': 'lb' }, s, txt);
      var d = el('text', { x: W, y: cy + 4.5, 'class': 'ax', 'text-anchor': 'end', opacity: 0 }, s, p.when[i]);
      items.push({ c: c, ck: ck, t: t, d: d });
    });
    return function () {
      items.forEach(function (o, i) {
        tw(420, 300 + i * 520, function (k) {
          if (k > 0) { o.c.setAttribute('fill', C.steel); o.c.setAttribute('stroke', C.steel); }
          o.ck.setAttribute('stroke-dashoffset', 18 * (1 - k));
          o.d.setAttribute('opacity', k);
          if (k === 1) o.t.setAttribute('class', 'lb done');
        });
      });
      tw(520 * n, 300, function (k) { bar.setAttribute('width', W * k); pct.textContent = Math.round(100 * k) + '% done'; });
    };
  };

  /* ---------- presets (all figures are mock data) ---------- */
  var BUD = [0.90, 0.95, 1.00, 1.00, 1.05, 1.00, 1.00, 1.05, 1.00, 1.00, 1.00, 1.05];
  var ACT = [0.82, 0.93, 0.95, 1.10, 0.97, 0.90, 1.11, 0.93, 0.89];
  function cum(a) { var t = 0; return a.map(function (v) { return t += v; }); }
  var P = {
    portfolio: { type: 'bva', title: 'Portfolio cost view', h: 170,
      kpis: [['Budget', 12.0, '$', 'M', 1], ['Spent to date', 8.6, '$', 'M', 1], ['Forecast at completion', 11.8, '$', 'M', 1], ['Variance', -1.7, '', '%', 1]],
      budget: BUD, actual: ACT, forecast: [1.00, 1.05, 1.15], flagNote: '2 overruns flagged, owners assigned',
      legend: [['Budget', 'bud'], ['Actual', 'act'], ['Forecast', 'fc'], ['Flag', 'flag']] },
    cycle: { type: 'compare', title: 'Working days from month-end to invoice', h: 120,
      rows: [{ label: 'Before', v: 15, max: 15, text: '~15 days', c: C.grey }, { label: 'After', v: 4, max: 15, text: '3–5 days' }] },
    setup: { type: 'compare', title: 'Time to set up a new project', h: 120,
      rows: [{ label: 'Before', v: 960, max: 960, text: '~2 working days', c: C.grey }, { label: 'After', v: 20, max: 960, text: 'under 20 minutes' }] },
    realization: { type: 'gauge', title: 'Billed-to-billable realization', h: 190, min: 50, from: 82, to: 95, suffix: '%+', caption: '' },
    milestones: { type: 'dots', title: 'Milestone projects that slipped, out of 10', h: 120, dotLegend: 1,
      rows: [{ label: 'Before', n: 10, flag: [1, 4, 8] }, { label: 'After', n: 10, flag: [6] }] },
    invoices: { type: 'dots', shape: 'doc', title: 'Invoices to one client in a month', h: 130, endText: 1,
      rows: [{ label: 'Before', n: 10, text: '10' }, { label: 'After', n: 4, text: '4' }] },
    productcost: { type: 'lines', title: 'Monthly spend vs target', h: 190, unit: ['$', 'M'], dec: 2, names: ['Target', 'Actual'], lo: 0.6,
      plan: [0.71, 0.71, 0.71, 0.71, 0.71, 0.71, 0.71, 0.71, 0.71, 0.71, 0.71, 0.71],
      actual: [0.66, 0.75, 0.73, 0.68, 0.74, 0.70, 0.67, 0.71, 0.66, 0.70, 0.69, 0.66], endText: '\u22122% for the year' },
    forecast: { type: 'lines', title: 'Forecast vs actual revenue', h: 190, unit: ['$', 'M'], dec: 1, names: ['Forecast', 'Actual'], lo: 1.2,
      plan: [1.6, 1.7, 1.8, 1.75, 1.9, 2.0, 2.05, 2.1, 2.0, 2.2, 2.25, 2.3],
      actual: [1.52, 1.66, 1.83, 1.71, 1.88, 1.97, 2.03, 2.12, 1.98, 2.18, 2.24, 2.27], endText: '98% accurate' },
    billing: { type: 'lines', title: 'Billed vs plan, cumulative', h: 190, unit: ['$', 'M'], dec: 1, names: ['Plan', 'Billed'],
      plan: cum([0.45, 0.48, 0.5, 0.5, 0.52, 0.5, 0.5, 0.52, 0.5, 0.5, 0.5, 0.53]),
      actual: cum([0.40, 0.47, 0.51, 0.49, 0.53, 0.50, 0.49, 0.52, 0.50, 0.51]), endText: 'On plan, 2 months to go' },
    budget: { type: 'lines', title: 'Budget vs actual spend, cumulative', h: 190, unit: ['$', 'M'], dec: 1, names: ['Budget', 'Actual'],
      plan: cum(BUD), actual: cum(ACT), endText: '$8.6M of $12.0M' },
    waterfall: { type: 'waterfall', title: 'Why spend moved this month', h: 200, unit: '$', lo: 380,
      steps: [{ label: 'Budget', v: 420, total: 1 }, { label: 'Scope change', v: 26 }, { label: 'Rate updates', v: -12 }, { label: 'Overtime', v: 15 }, { label: 'Subcontract savings', v: -8 }, { label: 'Actual', v: 441, total: 1 }] },
    close: { type: 'checklist', title: 'Month-end close', h: 200,
      items: ['Timesheets locked', 'Hours matched to client portal', 'Change orders loaded', 'Draft invoices checked', 'Review pack sent'],
      when: ['Day 1', 'Day 2', 'Day 2', 'Day 3', 'Day 5'] },
    training: { type: 'checklist', title: 'Your team taking over the process', h: 200,
      items: ['Walkthrough of the process', 'Your team runs it with us', 'Your team runs it, we review', 'SOP and trackers handed over', 'Your team runs it alone'],
      when: ['Week 1', 'Week 2', 'Week 4', 'Week 5', 'Week 6'] }
  };

  function build(box) {
    var p = P[box.getAttribute('data-mdash')]; if (!p) return;
    var mini = box.classList.contains('mini');
    if (!mini) box.classList.add('mdash-card');
    var cw = box.clientWidth - (mini ? 0 : 40);
    var W = cw > 200 ? Math.min(Math.round(cw), mini ? 420 : 760) : (mini ? 300 : 640), Hh = mini ? 92 : p.h;
    var card = box;
    if (!mini) {
      card.classList.add('mdash-card');
      var head = D.createElement('div'); head.className = 'mdash-head';
      head.innerHTML = '<b></b><span class="mdash-tag">Mock data</span>';
      head.firstChild.textContent = box.getAttribute('data-title') || p.title;
      card.appendChild(head);
      if (p.kpis) {
        var k = D.createElement('div'); k.className = 'mdash-kpis';
        p.kpis.forEach(function (q) {
          var d = D.createElement('div'), b = D.createElement('b'), sp = D.createElement('span');
          sp.textContent = q[0];
          b.setAttribute('data-count', q[1]); b.setAttribute('data-prefix', q[2]); b.setAttribute('data-suffix', q[3]); b.setAttribute('data-dec', q[4]);
          b.textContent = (q[1] < 0 ? '−' : '') + q[2] + Math.abs(q[1]).toFixed(q[4]) + q[3];
          d.appendChild(sp); d.appendChild(b); k.appendChild(d);
        });
        card.appendChild(k);
      }
      if (p.legend) {
        var lg = D.createElement('div'); lg.className = 'mdash-legend';
        p.legend.forEach(function (q) { var i = D.createElement('i'); i.className = 'lg-' + q[1]; lg.appendChild(i); lg.appendChild(D.createTextNode(q[0])); });
        card.appendChild(lg);
      }
    }
    var s = el('svg', { viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': (box.getAttribute('data-title') || p.title) + '. Illustration with mock figures.' }, card);
    var play = R[p.type](s, W, Hh, p, mini);
    when(card, function () {
      play();
      card.querySelectorAll('[data-count]').forEach(function (b, i) { count(b, 200 + i * 120); });
    }, mini ? 0.5 : 0.3);
  }
  D.querySelectorAll('.mdash[data-mdash]').forEach(build);

  /* ---------- headline counters outside dashboards ---------- */
  D.querySelectorAll('.stat b[data-count], .cs-metric b[data-count]').forEach(function (b, i) {
    when(b, function () { count(b, 350 + i * 120); }, 0.5);
  });

  /* ---------- header depth on scroll ---------- */
  var hd = D.querySelector('header');
  if (hd) {
    var on = false;
    var chk = function () { var v = window.scrollY > 8; if (v !== on) { on = v; hd.classList.toggle('scrolled', v); } };
    window.addEventListener('scroll', chk, { passive: true }); chk();
  }

  /* ---------- scroll reveals ---------- */
  if (!H.classList.contains('mo') || calm || !hasIO) { H.classList.remove('mo'); return; }
  var heroBits = D.querySelectorAll('.hero .wrap > :not(.hero-grid), .hero-copy > *, .hero-dash');
  var rest = D.querySelectorAll('main section:not(.hero) .eyebrow, main section:not(.hero) h2, main section:not(.hero) .lead, main .card, .industries .chip, main figure.fig, .about li, .note');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var n = e.target; io.unobserve(n); show(n);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  function show(n) {
    n.classList.add('in');
    var d = parseFloat(n.style.transitionDelay) || 0;
    setTimeout(function () { n.classList.remove('rv', 'in'); n.style.transitionDelay = ''; }, d * 1000 + 950);
  }
  heroBits.forEach(function (n, i) {
    n.classList.add('rv'); n.style.transitionDelay = (0.05 + i * 0.09).toFixed(2) + 's';
    requestAnimationFrame(function () { requestAnimationFrame(function () { show(n); }); });
  });
  rest.forEach(function (n) {
    if (n.closest('.hero') || n.closest('.rv')) return;
    n.classList.add('rv');
    var par = n.parentElement;
    if (par && (par.classList.contains('grid') || par.classList.contains('industries'))) {
      var i = Array.prototype.indexOf.call(par.children, n);
      n.style.transitionDelay = ((i % 6) * 0.06).toFixed(2) + 's';
    }
    io.observe(n);
  });
  H.classList.add('mo-ready');
})();
