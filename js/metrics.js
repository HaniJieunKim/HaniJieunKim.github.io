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
    var W = 460, H = 260, L = 44, R = 12, T = 18, B = 30;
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
    years.forEach(function (d, i) {
      var cx = L + band * (i + 0.5), x0 = cx - bw / 2, y0 = y(d.n), y1 = y(0), r = Math.min(4, (y1 - y0) / 2);
      // Column: 4px rounded top, square at the baseline
      el('path', { class: 'bar' + (d.partial ? ' partial' : ''),
        d: 'M' + x0 + ',' + y1 + 'V' + (y0 + r) + 'Q' + x0 + ',' + y0 + ' ' + (x0 + r) + ',' + y0 +
           'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + y0 + ' ' + (x0 + bw) + ',' + (y0 + r) + 'V' + y1 + 'Z' }, svg);
      el('text', { x: cx, y: H - 10, class: 'tick', 'text-anchor': 'middle' }, svg).textContent = "'" + String(d.year).slice(2);
      if (i === years.length - 1) {
        el('text', { x: cx, y: y0 - 6, class: 'value', 'text-anchor': 'middle' }, svg).textContent = fmt(d.n);
      }
      var hit = el('rect', { x: L + band * i, y: T, width: band, height: H - T - B, class: 'hit' }, svg);
      hit.addEventListener('pointermove', function (e) {
        showTip(e, '<b>' + d.year + '</b><br>' + fmt(d.n) + ' citations' + (d.partial ? '<br><span>year to ' + data.asOf.label + '</span>' : ''));
      });
      hit.addEventListener('pointerleave', hideTip);
    });
    el('line', { x1: L, x2: W - R, y1: y(0), y2: y(0), class: 'axis' }, svg);
  })();

  // ---- Chart 2: h-index against career length, with Hirsch's benchmark lines
  (function () {
    var box = holder.querySelector('#chart-hindex');
    var W = 460, H = 260, L = 36, R = 96, T = 18, B = 36;
    var xmax = 12, ymax = 30;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'h-index ' + data.hSinceStart + ' after ' + careerYears + ' years, an m-quotient of ' + m.toFixed(1) + ', compared with Hirsch benchmark lines for m equal to 1, 2 and 3' });
    box.appendChild(svg);
    var x = function (v) { return L + (W - L - R) * v / xmax; };
    var y = function (v) { return T + (H - T - B) * (1 - v / ymax); };
    for (var g = 0; g <= ymax; g += 10) {
      el('line', { x1: L, x2: W - R, y1: y(g), y2: y(g), class: 'grid' }, svg);
      el('text', { x: L - 8, y: y(g) + 4, class: 'tick', 'text-anchor': 'end' }, svg).textContent = g;
    }
    for (var t = 0; t <= xmax; t += 2) {
      el('text', { x: x(t), y: H - 18, class: 'tick', 'text-anchor': 'middle' }, svg).textContent = t;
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
    el('line', { x1: px, x2: px, y1: py, y2: y(0), class: 'drop' }, svg);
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

  // ---- Table view (same numbers, for screen readers and anyone who prefers a table)
  var tb = holder.querySelector('#metrics-table tbody');
  years.forEach(function (d) {
    var tr = document.createElement('tr');
    tr.innerHTML = '<td>' + d.year + (d.partial ? ' (to ' + data.asOf.label + ')' : '') + '</td><td>' + fmt(d.n) + '</td>';
    tb.appendChild(tr);
  });
})();
