// Home hero: a single-cell neighbourhood graph around the profile photo.
// Clusters of cells (coloured by "cell type") are joined by k-nearest-neighbour edges,
// neighbouring clusters are bridged like a trajectory, and each cluster reaches in to the photo.
// Cells drift gently; the pointer pushes them aside and lights up the neighbourhood it touches.
(function () {
  var canvas = document.getElementById('hero-embedding');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var box = canvas.parentElement;
  var photo = box.querySelector('.profile-photo');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NAMES = ['coral', 'blue', 'green', 'amber', 'violet', 'teal', 'pink'];
  var K = 4;            // neighbours per cell
  var colours = [], muted = '#888';
  var cells = [], edges = [], spokes = [];
  var size = 0, dpr = 1, centre = 0, photoR = 0;
  var pointer = { x: -1e4, y: -1e4 };

  function readColours() {
    var css = getComputedStyle(document.documentElement);
    colours = NAMES.map(function (n) { return css.getPropertyValue('--c-' + n).trim(); });
    muted = css.getPropertyValue('--muted').trim();
  }

  function randn() {
    return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  }

  function d2(a, b) {
    var dx = a.hx - b.hx, dy = a.hy - b.hy;
    return dx * dx + dy * dy;
  }

  function seed() {
    cells = []; edges = []; spokes = [];
    var clusters = NAMES.length;
    var turn = Math.random() * Math.PI * 2;
    var ringMin = photoR * 1.18, ringMax = size / 2 * 0.94;
    var groups = [];

    for (var c = 0; c < clusters; c++) {
      var ang = turn + (c / clusters) * Math.PI * 2 + randn() * 0.18;
      var dist = ringMin + (ringMax - ringMin) * (0.4 + Math.random() * 0.25);
      var cx = centre + Math.cos(ang) * dist;
      var cy = centre + Math.sin(ang) * dist;
      var spread = size * (0.075 + Math.random() * 0.03);
      var n = 20 + Math.floor(Math.random() * 10);
      var group = [];
      for (var i = 0; i < n; i++) {
        // Elongate each cluster along the ring, like a population mid-transition
        var t = randn() * 1.2, u = randn() * 1.1;
        var hx = cx + (-Math.sin(ang) * t + Math.cos(ang) * u * 0.6) * spread;
        var hy = cy + (Math.cos(ang) * t + Math.sin(ang) * u * 0.6) * spread;
        var cell = { hx: hx, hy: hy, x: hx, y: hy, vx: 0, vy: 0, c: c, glow: 0,
                     r: size * (0.0045 + Math.random() * 0.0055), phase: Math.random() * 6.28 };
        group.push(cell);
        cells.push(cell);
      }
      groups.push(group);
    }

    // kNN edges inside each cluster
    var seen = {};
    function addEdge(a, b, kind) {
      var ia = cells.indexOf(a), ib = cells.indexOf(b);
      var key = ia < ib ? ia + '-' + ib : ib + '-' + ia;
      if (seen[key]) return;
      seen[key] = true;
      edges.push({ a: a, b: b, kind: kind });
    }
    groups.forEach(function (group) {
      group.forEach(function (cell) {
        group.filter(function (o) { return o !== cell; })
          .sort(function (p, q) { return d2(cell, p) - d2(cell, q); })
          .slice(0, K)
          .forEach(function (o) { addEdge(cell, o, 'within'); });
      });
    });

    // Bridges between neighbouring clusters (the closest pairs), so the graph is one connected ring
    for (var g = 0; g < groups.length; g++) {
      var A = groups[g], B = groups[(g + 1) % groups.length];
      var pairs = [];
      A.forEach(function (a) { B.forEach(function (b) { pairs.push([d2(a, b), a, b]); }); });
      pairs.sort(function (p, q) { return p[0] - q[0]; });
      for (var j = 0; j < 3; j++) addEdge(pairs[j * 4][1], pairs[j * 4][2], 'between');
    }

    // A few long-range links across the ring, so it reads as a network rather than a loop
    for (var L = 0; L < 4; L++) {
      var ga = groups[Math.floor(Math.random() * groups.length)];
      var gb = groups[(groups.indexOf(ga) + 2 + Math.floor(Math.random() * 3)) % groups.length];
      addEdge(ga[Math.floor(Math.random() * ga.length)], gb[Math.floor(Math.random() * gb.length)], 'long');
    }

    // Stray cells between clusters, each linked to its nearest cell
    for (var k = 0; k < 26; k++) {
      var a2 = Math.random() * Math.PI * 2;
      var dd = ringMin + Math.random() * (ringMax - ringMin);
      var x = centre + Math.cos(a2) * dd, y = centre + Math.sin(a2) * dd;
      var stray = { hx: x, hy: y, x: x, y: y, vx: 0, vy: 0, c: -1, glow: 0, r: size * 0.0045, phase: Math.random() * 6.28 };
      var nearest = cells.reduce(function (best, o) { return d2(stray, o) < d2(stray, best) ? o : best; }, cells[0]);
      cells.push(stray);
      addEdge(stray, nearest, 'stray');
    }

    // Spokes: the cell in each cluster closest to the photo connects to its rim
    groups.forEach(function (group) {
      var inner = group.reduce(function (best, o) {
        return Math.hypot(o.hx - centre, o.hy - centre) < Math.hypot(best.hx - centre, best.hy - centre) ? o : best;
      }, group[0]);
      spokes.push(inner);
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = canvas.clientWidth;
    centre = size / 2;
    photoR = photo ? photo.getBoundingClientRect().width / 2 : size * 0.28;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  function colourOf(cell) {
    return cell.c < 0 ? muted : colours[cell.c];
  }

  function step(t) {
    var reach = size * 0.13;
    for (var i = 0; i < cells.length; i++) {
      var p = cells[i];
      var wob = size * 0.008;
      var tx = p.hx + Math.cos(t * 0.00045 + p.phase) * wob;
      var ty = p.hy + Math.sin(t * 0.0005 + p.phase * 1.3) * wob;
      p.vx += (tx - p.x) * 0.012;
      p.vy += (ty - p.y) * 0.012;
      var dx = p.x - pointer.x, dy = p.y - pointer.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var target = 0;
      if (dist < reach && dist > 0.1) {
        var f = (1 - dist / reach) * 0.7;
        p.vx += dx / dist * f;
        p.vy += dy / dist * f;
        target = 1 - dist / reach;
      }
      p.glow += (target - p.glow) * 0.12;
      p.vx *= 0.86;
      p.vy *= 0.86;
      p.x += p.vx;
      p.y += p.vy;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, size, size);
    ctx.lineCap = 'round';

    // Spokes to the photo rim
    ctx.setLineDash([2, 4]);
    spokes.forEach(function (p) {
      var ang = Math.atan2(p.y - centre, p.x - centre);
      var rx = centre + Math.cos(ang) * (photoR + 2), ry = centre + Math.sin(ang) * (photoR + 2);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(rx, ry);
      ctx.strokeStyle = colourOf(p);
      ctx.globalAlpha = 0.35 + p.glow * 0.5;
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Edges
    edges.forEach(function (e) {
      var glow = Math.max(e.a.glow, e.b.glow);
      ctx.beginPath();
      ctx.moveTo(e.a.x, e.a.y);
      ctx.lineTo(e.b.x, e.b.y);
      if (e.kind === 'between' || e.kind === 'long') {
        var g = ctx.createLinearGradient(e.a.x, e.a.y, e.b.x, e.b.y);
        g.addColorStop(0, colourOf(e.a));
        g.addColorStop(1, colourOf(e.b));
        ctx.strokeStyle = g;
        ctx.globalAlpha = (e.kind === 'long' ? 0.22 : 0.5) + glow * 0.4;
        ctx.lineWidth = (e.kind === 'long' ? 0.8 : 1.3) + glow;
      } else {
        ctx.strokeStyle = e.kind === 'stray' ? muted : colourOf(e.a);
        ctx.globalAlpha = (e.kind === 'stray' ? 0.3 : 0.55) + glow * 0.4;
        ctx.lineWidth = 0.9 + glow * 1.2;
      }
      ctx.stroke();
    });

    // Cells
    cells.forEach(function (p) {
      if (p.glow > 0.02 && p.c >= 0) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (2.2 + p.glow * 1.5), 0, Math.PI * 2);
        ctx.fillStyle = colourOf(p);
        ctx.globalAlpha = 0.18 * p.glow;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 + p.glow * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = colourOf(p);
      ctx.globalAlpha = p.c < 0 ? 0.45 : 0.92;
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function loop(t) {
    step(t);
    draw();
    requestAnimationFrame(loop);
  }

  // Listen on the whole hero so the graph reacts even beyond the photo column
  var hero = box.closest('.profile') || box;
  hero.addEventListener('pointermove', function (e) {
    var rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
  });
  hero.addEventListener('pointerleave', function () { pointer.x = pointer.y = -1e4; });
  document.addEventListener('themechange', function () { readColours(); if (reduceMotion) draw(); });
  window.addEventListener('resize', function () { resize(); if (reduceMotion) draw(); });

  readColours();
  resize();
  if (reduceMotion) draw();
  else requestAnimationFrame(loop);
})();
