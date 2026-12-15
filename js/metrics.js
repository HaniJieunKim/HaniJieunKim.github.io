// Citation metrics at the bottom of the Publications page.
// Reads the numbers from <script id="metrics-data" type="application/json"> in publications.html,
// so updating them never means touching this file.
(function () {
  var holder = document.getElementById('metrics');
  var src = document.getElementById('metrics-data');
  if (!holder || !src) return;
  var data = JSON.parse(src.textContent);
  var SVGNS = 'http://www.w3.org/2000/svg';
  var tip = document.createElement('div');
  tip.className = 'chart-tip';
  tip.setAttribute('role', 'status');
  document.body.appendChild(tip);

  function el(name, attrs, parent) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function fmt(n) { return n.toLocaleString('en-AU'); }
  function showTip(e, html) {
    tip.innerHTML = html;
    tip.style.opacity = 1;
    var x = e.clientX + 14, y = e.clientY - 12;
    var w = tip.offsetWidth;
    if (x + w > window.innerWidth - 8) x = e.clientX - w - 14;
    tip.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }
  function hideTip() { tip.style.opacity = 0; }

  var startYear = data.careerStart.year;
  var years = data.citationsPerYear.filter(function (d) { return d.year >= startYear; });
  var careerYears = data.asOf.year - startYear + 1;   // counting the start year as year 1
  var m = data.hSinceStart / careerYears;

  // ---- Stat tiles
  var tiles = holder.querySelector('.metric-tiles');
  [
    ['Citations', fmt(data.citations), fmt(data.citationsSince2021) + ' since 2021'],
    ['h-index', data.h, data.hSince2021 + ' since 2021'],
    ['i10-index', data.i10, data.i10Since2021 + ' since 2021'],
    ['m-quotient', m.toFixed(1), 'h ' + data.hSinceStart + ' over ' + careerYears + ' years since ' + data.careerStart.label]
  ].forEach(function (t) {
    var d = document.createElement('div');
    d.className = 'metric-tile';
    d.innerHTML = '<div class="metric-label">' + t[0] + '</div><div class="metric-value">' + t[1] + '</div><div class="metric-sub">' + t[2] + '</div>';
    tiles.appendChild(d);
  });

  // ---- Chart 1: citations per year (columns)
  (function () {
    var box = holder.querySelector('#chart-citations');
    var W = 460, H = 190, L = 40, R = 10, T = 16, B = 24;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'Citations per year from ' + startYear + ' to ' + data.asOf.year + ', rising to ' + years[years.length - 1].n });
    box.appendChild(svg);
    var max = Math.max.apply(null, years.map(function (d) { return d.n; }));
    var top = Math.ceil(max / 100) * 100;
    var y = function (v) { return T + (H - T - B) * (1 - v / top); };
    for (var g = 0; g <= top; g += 100) {
      el('line', { x1: L, x2: W - R, y1: y(g), y2: y(g), class: 'grid' }, svg);
      el('text', { x: L - 8, y: y(g) + 4, class: 'tick', 'text-anchor': 'end' }, svg).textContent = fmt(g);
    }
    var band = (W - L - R) / years.length, bw = Math.min(24, band * 0.6);
    // Each column is a stack: one segment per paper, most cited paper at the bottom
    var stackOrder = (data.papers || []).filter(function (p) { return p.c; })
      .slice().sort(function (a, b) { return b.n - a.n; });
    var segsByPaper = {};
    function focus(t) {
      svg.classList.toggle('focusing', !!t);
      for (var k in segsByPaper) segsByPaper[k].forEach(function (r) { r.classList.toggle('on', k === t); });
    }
    years.forEach(function (d, i) {
      var cx = L + band * (i + 0.5), x0 = cx - bw / 2, y0 = y(d.n), y1 = y(0), r = Math.min(4, (y1 - y0) / 2);
      // Column hit area first, so the empty space above a short column still shows the year total
      var hit = el('rect', { x: L + band * i, y: T, width: band, height: H - T - B, class: 'hit' }, svg);
      hit.addEventListener('pointermove', function (e) {
        showTip(e, '<b>' + d.year + '</b><br>' + fmt(d.n) + ' citations' + (d.partial ? '<br><span>year to ' + data.asOf.label + '</span>' : ''));
      });
      hit.addEventListener('pointerleave', hideTip);
      // Clip the stack to a column shape: 4px rounded top, square at the baseline
      var cid = 'col-clip-' + d.year;
      var cp = el('clipPath', { id: cid }, svg);
      el('path', { d: 'M' + x0 + ',' + y1 + 'V' + (y0 + r) + 'Q' + x0 + ',' + y0 + ' ' + (x0 + r) + ',' + y0 +
           'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + y0 + ' ' + (x0 + bw) + ',' + (y0 + r) + 'V' + y1 + 'Z' }, cp);
      var g = el('g', { 'clip-path': 'url(#' + cid + ')', class: d.partial ? 'partial' : '' }, svg);
      var acc = 0;
      stackOrder.forEach(function (p) {
        var v = p.c[d.year];
        if (!v) return;
        var ya = y(acc + v), yb = y(acc);
        acc += v;
        var seg = el('rect', { x: x0, y: ya, width: bw, height: Math.max(0, yb - ya), class: 'seg' }, g);
        (segsByPaper[p.t] = segsByPaper[p.t] || []).push(seg);
        seg.addEventListener('pointermove', function (e) {
          focus(p.t);
          showTip(e, '<b>' + p.t + '</b> (' + p.y + ')<br>' + fmt(v) + ' of ' + fmt(d.n) + ' citations in ' + d.year +
            (d.partial ? '<br><span>year to ' + data.asOf.label + '</span>' : ''));
        });
        seg.addEventListener('pointerleave', function () { focus(null); hideTip(); });
      });
      el('text', { x: cx, y: H - 6, class: 'tick', 'text-anchor': 'middle' }, svg).textContent = "'" + String(d.year).slice(2);
      if (i === years.length - 1) {
        el('text', { x: cx, y: y0 - 6, class: 'value', 'text-anchor': 'middle' }, svg).textContent = fmt(d.n);
      }
    });
    el('line', { x1: L, x2: W - R, y1: y(0), y2: y(0), class: 'axis' }, svg);
  })();

  // ---- Chart 2: h-index against career length, with Hirsch's benchmark lines
  (function () {
    var box = holder.querySelector('#chart-hindex');
    var W = 460, H = 190, L = 32, R = 96, T = 14, B = 32;
    var xmax = Math.max(12, Math.ceil((careerYears + 2) / 4) * 4), ymax = 40;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'h-index ' + data.hSinceStart + ' after ' + careerYears + ' years, an m-quotient of ' + m.toFixed(1) + ', compared with Hirsch benchmark lines for m equal to 1, 2 and 3' });
    box.appendChild(svg);
    var x = function (v) { return L + (W - L - R) * v / xmax; };
    var y = function (v) { return T + (H - T - B) * (1 - v / ymax); };
    for (var g = 0; g <= ymax; g += 10) {
      el('line', { x1: L, x2: W - R, y1: y(g), y2: y(g), class: 'grid' }, svg);
      el('text', { x: L - 8, y: y(g) + 4, class: 'tick', 'text-anchor': 'end' }, svg).textContent = g;
    }
    for (var t = 0; t <= xmax; t += (xmax > 12 ? 4 : 2)) {
      el('text', { x: x(t), y: H - 16, class: 'tick', 'text-anchor': 'middle' }, svg).textContent = t;
    }
    el('text', { x: (L + W - R) / 2, y: H - 2, class: 'axis-title', 'text-anchor': 'middle' }, svg).textContent = 'Years since first paper';
    el('line', { x1: L, x2: W - R, y1: y(0), y2: y(0), class: 'axis' }, svg);

    data.benchmarks.forEach(function (bm) {
      // line h = m * t, clipped to the plot
      var tEnd = Math.min(xmax, ymax / bm.m);
      el('line', { x1: x(0), y1: y(0), x2: x(tEnd), y2: y(bm.m * tEnd), class: 'ref' }, svg);
      var lx = x(tEnd) + 6, ly = y(bm.m * tEnd) + 4;
      el('text', { x: lx, y: ly, class: 'ref-label' }, svg).textContent = 'm = ' + bm.m + ' · ' + bm.label;
      var hit = el('line', { x1: x(0), y1: y(0), x2: x(tEnd), y2: y(bm.m * tEnd), class: 'hit-line' }, svg);
      hit.addEventListener('pointermove', function (e) {
        showTip(e, '<b>Hirsch benchmark, m = ' + bm.m + '</b><br>“' + bm.label + '”<br><span>h grows by ' + bm.m + ' per year</span>');
      });
      hit.addEventListener('pointerleave', hideTip);
    });

    // Me
    var px = x(careerYears), py = y(data.hSinceStart);
    el('circle', { cx: px, cy: py, r: 6, class: 'me-ring' }, svg);
    el('circle', { cx: px, cy: py, r: 4.5, class: 'me' }, svg);
    var lab = el('text', { x: px - 10, y: py - 12, class: 'value', 'text-anchor': 'end' }, svg);
    lab.textContent = 'Me · h ' + data.hSinceStart + ', m ' + m.toFixed(1);
    var hitMe = el('circle', { cx: px, cy: py, r: 16, class: 'hit' }, svg);
    hitMe.addEventListener('pointermove', function (e) {
      showTip(e, '<b>Hani Jieun Kim</b><br>h-index ' + data.hSinceStart + ' from papers since ' + data.careerStart.label +
        '<br>' + careerYears + ' years (' + startYear + '–' + data.asOf.year + ')<br>m-quotient ' + m.toFixed(2));
    });
    hitMe.addEventListener('pointerleave', hideTip);
  })();

  // ---- Chart 3: one bar per paper, most cited first; the h-core is the bars left of the cut
  var papers = (data.papers || []).slice().sort(function (a, b) { return b.n - a.n; });
  var hCore = 0;
  papers.forEach(function (p, i) { if (p.n >= i + 1) hCore = i + 1; });
  function drawPapers() {
    var box = holder.querySelector('#chart-papers');
    if (!box || !papers.length) return;
    box.innerHTML = '';
    // Size the viewBox to the real width so text stays 11px on phones too
    var W = Math.max(300, Math.round(box.clientWidth || 900)), H = 170, L = 36, R = 8, T = 20, B = 30;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': papers.length + ' papers since ' + startYear + ' sorted by citations; the first ' + hCore + ' each have at least ' + hCore + ' citations, giving an h-index of ' + hCore });
    box.appendChild(svg);
    var top = Math.ceil(papers[0].n / 50) * 50;
    var y = function (v) { return T + (H - T - B) * (1 - v / top); };
    for (var g = 0; g <= top; g += 50) {
      el('line', { x1: L, x2: W - R, y1: y(g), y2: y(g), class: 'grid' }, svg);
      el('text', { x: L - 8, y: y(g) + 4, class: 'tick', 'text-anchor': 'end' }, svg).textContent = g;
    }
    var band = (W - L - R) / papers.length, bw = Math.min(18, band * 0.62);
    var bx = function (i) { return L + band * (i + 0.5); };
    papers.forEach(function (p, i) {
      var cx = bx(i), x0 = cx - bw / 2, y0 = y(p.n), y1 = y(0), r = Math.min(4, bw / 2, (y1 - y0) / 2);
      el('path', { class: 'bar' + (i < hCore ? '' : ' outside'),
        d: 'M' + x0 + ',' + y1 + 'V' + (y0 + r) + 'Q' + x0 + ',' + y0 + ' ' + (x0 + r) + ',' + y0 +
           'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + y0 + ' ' + (x0 + bw) + ',' + (y0 + r) + 'V' + y1 + 'Z' }, svg);
      var rank = i + 1;
      if (rank === 1 || rank % 5 === 0) {
        el('text', { x: cx, y: H - 12, class: 'tick', 'text-anchor': 'middle' }, svg).textContent = rank;
      }
      var hit = el('rect', { x: L + band * i, y: T, width: band, height: H - T - B, class: 'hit' }, svg);
      hit.addEventListener('pointermove', function (e) {
        showTip(e, '<b>' + p.t + '</b> (' + p.y + ')<br>' + fmt(p.n) + ' citations · rank ' + rank +
          '<br><span>' + (i < hCore ? 'counts toward h' : 'below the h cut') + '</span>');
      });
      hit.addEventListener('pointerleave', hideTip);
    });
    el('line', { x1: L, x2: W - R, y1: y(0), y2: y(0), class: 'axis' }, svg);
    el('text', { x: (L + W - R) / 2, y: H - 0, class: 'axis-title', 'text-anchor': 'middle' }, svg).textContent = 'Papers, ranked by citations';
    // The h cut: a dashed divider between rank h and h+1, and the matching citation level
    var cut = L + band * hCore;
    el('line', { x1: cut, x2: cut, y1: T - 8, y2: y(0), class: 'ref' }, svg);
    el('line', { x1: L, x2: W - R, y1: y(hCore), y2: y(hCore), class: 'ref' }, svg);
    // Label right of the cut, or left of it when there is not room (phones)
    var right = cut + 190 < W - R, lx = right ? cut + 8 : cut - 8, anchor = right ? 'start' : 'end';
    var txt = el('text', { x: lx, y: T + 4, class: 'value', 'text-anchor': anchor }, svg);
    txt.textContent = 'h = ' + hCore;
    var sub = el('text', { x: lx, y: T + 19, class: 'ref-label', 'text-anchor': anchor }, svg);
    sub.textContent = hCore + ' papers with ≥ ' + hCore + ' citations';
    el('text', { x: W - R, y: y(hCore) - 6, class: 'ref-label', 'text-anchor': 'end' }, svg).textContent = hCore + ' citations';
  }
  drawPapers();
  var lastW = 0;
  window.addEventListener('resize', function () {
    var w = holder.querySelector('#chart-papers').clientWidth;
    if (Math.abs(w - lastW) > 40) { lastW = w; drawPapers(); }
  });

  // ---- Table view (same numbers, for screen readers and anyone who prefers a table)
  var pb = holder.querySelector('#papers-table tbody');
  if (pb) papers.forEach(function (p, i) {
    var tr = document.createElement('tr');
    tr.innerHTML = '<td>' + (i + 1) + '</td><td>' + p.t + '</td><td>' + p.y + '</td><td>' + fmt(p.n) + '</td>';
    pb.appendChild(tr);
  });
  var tb = holder.querySelector('#metrics-table tbody');
  years.forEach(function (d) {
    var tr = document.createElement('tr');
    tr.innerHTML = '<td>' + d.year + (d.partial ? ' (to ' + data.asOf.label + ')' : '') + '</td><td>' + fmt(d.n) + '</td>';
    tb.appendChild(tr);
  });
})();
