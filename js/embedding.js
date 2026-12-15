// Home hero: a small single-cell "embedding" around the profile photo.
// Clusters of cells in the site's palette drift gently and move aside from the pointer.
(function () {
  var canvas = document.getElementById('hero-embedding');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var box = canvas.parentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NAMES = ['coral', 'blue', 'green', 'amber', 'violet', 'teal', 'pink'];
  var colours = [];
  var cells = [];
  var size = 0, dpr = 1;
  var pointer = { x: -1e4, y: -1e4 };

  function readColours() {
    var css = getComputedStyle(document.documentElement);
    colours = NAMES.map(function (n) { return css.getPropertyValue('--c-' + n).trim(); });
  }

  // Gaussian-ish random number
  function randn() {
    return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  }

  function seed() {
    cells = [];
    var r = size / 2;
    var clusters = 7;
    var turn = Math.random() * Math.PI * 2;
    for (var c = 0; c < clusters; c++) {
      // Clusters sit in a loose ring around the photo, like cell types around a trajectory
      var ang = turn + (c / clusters) * Math.PI * 2 + randn() * 0.25;
      var dist = r * (0.72 + Math.random() * 0.14);
      var cx = r + Math.cos(ang) * dist;
      var cy = r + Math.sin(ang) * dist;
      var spread = r * (0.12 + Math.random() * 0.08);
      var n = 34 + Math.floor(Math.random() * 26);
      for (var i = 0; i < n; i++) {
        var hx = cx + randn() * spread * 1.4;
        var hy = cy + randn() * spread;
        cells.push({
          hx: hx, hy: hy, x: hx, y: hy, vx: 0, vy: 0,
          r: size * (0.006 + Math.random() * 0.007),
          c: c % colours.length,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    // A sprinkle of unassigned cells in between
    for (var k = 0; k < 40; k++) {
      var a = Math.random() * Math.PI * 2;
      var d = r * (0.62 + Math.random() * 0.36);
      var x = r + Math.cos(a) * d, y = r + Math.sin(a) * d;
      cells.push({ hx: x, hy: y, x: x, y: y, vx: 0, vy: 0, r: size * 0.004, c: -1, phase: Math.random() * 6.28 });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = box.clientWidth;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  function draw(t) {
    ctx.clearRect(0, 0, size, size);
    var muted = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim();
    for (var i = 0; i < cells.length; i++) {
      var p = cells[i];
      if (!reduceMotion) {
        // Wander around home, pulled back by a spring, pushed by the pointer
        var wob = size * 0.012;
        var tx = p.hx + Math.cos(t * 0.0004 + p.phase) * wob;
        var ty = p.hy + Math.sin(t * 0.0005 + p.phase * 1.3) * wob;
        p.vx += (tx - p.x) * 0.01;
        p.vy += (ty - p.y) * 0.01;
        var dx = p.x - pointer.x, dy = p.y - pointer.y;
        var d2 = dx * dx + dy * dy, reach = size * 0.16;
        if (d2 < reach * reach && d2 > 0.01) {
          var f = (1 - Math.sqrt(d2) / reach) * 0.9;
          p.vx += dx / Math.sqrt(d2) * f;
          p.vy += dy / Math.sqrt(d2) * f;
        }
        p.vx *= 0.86;
        p.vy *= 0.86;
        p.x += p.vx;
        p.y += p.vy;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.c < 0 ? muted : colours[p.c];
      ctx.globalAlpha = p.c < 0 ? 0.35 : 0.85;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(t) {
    draw(t);
    requestAnimationFrame(loop);
  }

  box.addEventListener('pointermove', function (e) {
    var rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
  });
  box.addEventListener('pointerleave', function () { pointer.x = pointer.y = -1e4; });
  document.addEventListener('themechange', function () { readColours(); if (reduceMotion) draw(0); });
  window.addEventListener('resize', function () { resize(); if (reduceMotion) draw(0); });

  readColours();
  resize();
  if (reduceMotion) draw(0);
  else requestAnimationFrame(loop);
})();
