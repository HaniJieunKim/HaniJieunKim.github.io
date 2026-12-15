// Background: clusters of "cells" joined to their nearest neighbours, like a single-cell embedding.
// Loaded on every page; it adds its own <canvas> behind the content.
(function () {
  const canvas = document.createElement('canvas');
  if (!canvas.getContext) return;
  canvas.id = 'network-bg';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = function () { return window.innerWidth <= 768; };

  // One colour per cluster, like cell types on a UMAP
  const PALETTE = {
    day: ['47,111,222', '224,96,126', '233,162,59', '58,166,138', '138,99,210'],
    night: ['126,170,255', '255,140,168', '255,196,110', '104,214,180', '186,156,255']
  };
  const NEUTRAL = { day: '120,132,150', night: '150,165,190' };

  let width = 0, height = 0, dpr = 1;
  let layers = [];
  let mouse = { x: -9999, y: -9999 };

  function makeLayer(opts) {
    return {
      nodes: [], worldW: 0, worldH: 0, camX: 0, camY: 0,
      camVX: opts.camVX, camVY: opts.camVY, linkDist: opts.linkDist,
      alpha: opts.alpha, count: opts.count, clusters: opts.clusters, cellSize: opts.linkDist
    };
  }

  function scatterNodes(layer) {
    const nodes = [];
    const hubsPerCluster = isMobile() ? 3 : 4;
    const perCluster = Math.floor(layer.count / layer.clusters);
    const colourOffset = Math.floor(Math.random() * 5);
    for (let c = 0; c < layer.clusters; c++) {
      const cx = (0.12 + Math.random() * 0.76) * layer.worldW;
      const cy = (0.12 + Math.random() * 0.76) * layer.worldH;
      const spread = Math.min(layer.worldW, layer.worldH) * (0.08 + Math.random() * 0.08);
      for (let i = 0; i < perCluster; i++) {
        const isHub = i < hubsPerCluster;
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.pow(Math.random(), isHub ? 0.45 : 0.7) * spread;
        nodes.push({
          x: cx + Math.cos(ang) * rad,
          y: cy + Math.sin(ang) * rad,
          vx: (Math.random() - 0.5) * (isHub ? 0.1 : 0.18),
          vy: (Math.random() - 0.5) * (isHub ? 0.1 : 0.18),
          r: isHub ? 2.2 + Math.random() * 1.4 : 1.0 + Math.random() * 1.1,
          hub: isHub,
          cluster: c,
          colour: (c + colourOffset) % 5
        });
      }
    }
    layer.nodes = nodes;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const area = width * height;
    const mobile = isMobile();
    const far = mobile ? Math.min(170, Math.max(90, Math.floor(area / 10000))) : Math.min(520, Math.max(300, Math.floor(area / 4800)));
    const mid = mobile ? Math.min(210, Math.max(120, Math.floor(area / 7700))) : Math.min(720, Math.max(420, Math.floor(area / 3400)));
    const near = mobile ? Math.min(140, Math.max(80, Math.floor(area / 11500))) : Math.min(470, Math.max(250, Math.floor(area / 5200)));

    layers = [
      makeLayer({ camVX: 0.05, camVY: 0.03, linkDist: Math.max(110, Math.min(170, Math.sqrt(area) / 11)), alpha: 0.5, count: far, clusters: mobile ? 5 : 8 }),
      makeLayer({ camVX: 0.11, camVY: 0.07, linkDist: Math.max(85, Math.min(135, Math.sqrt(area) / 14)), alpha: 0.95, count: mid, clusters: mobile ? 6 : 10 }),
      makeLayer({ camVX: 0.18, camVY: 0.12, linkDist: Math.max(65, Math.min(105, Math.sqrt(area) / 18)), alpha: 0.8, count: near, clusters: mobile ? 5 : 9 })
    ];

    layers.forEach(function (layer, i) {
      const scale = i === 0 ? 2.8 : i === 1 ? 2.4 : 2.0;
      layer.worldW = width * scale;
      layer.worldH = height * scale;
      layer.camX = (layer.worldW - width) * 0.5;
      layer.camY = (layer.worldH - height) * 0.5;
      layer.cellSize = layer.linkDist;
      scatterNodes(layer);
    });
  }

  function wrap(node, layer) {
    if (node.x < 0) node.x += layer.worldW;
    if (node.x > layer.worldW) node.x -= layer.worldW;
    if (node.y < 0) node.y += layer.worldH;
    if (node.y > layer.worldH) node.y -= layer.worldH;
  }

  function buildGrid(layer) {
    const grid = {};
    const size = layer.cellSize;
    for (let i = 0; i < layer.nodes.length; i++) {
      const n = layer.nodes[i];
      const key = Math.floor(n.x / size) + ',' + Math.floor(n.y / size);
      (grid[key] || (grid[key] = [])).push(i);
    }
    return grid;
  }

  function drawLayer(layer, moving) {
    if (moving) {
      layer.camX += layer.camVX;
      layer.camY += layer.camVY;
      if (layer.camX > layer.worldW - width) layer.camX = 0;
      if (layer.camY > layer.worldH - height) layer.camY = 0;
    }

    const night = document.documentElement.classList.contains('night');
    const pal = night ? PALETTE.night : PALETTE.day;
    const neutral = night ? NEUTRAL.night : NEUTRAL.day;
    const glow = night ? 1.35 : 1;
    const aMul = layer.alpha;
    const nodes = layer.nodes;
    const maxDist = layer.linkDist;
    const mx = mouse.x + layer.camX;
    const my = mouse.y + layer.camY;

    if (moving) {
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        wrap(n, layer);
        const dx = mx - n.x, dy = my - n.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 200 * 200 && d2 > 1) {
          const pull = n.hub ? 0.0007 : 0.0004;
          n.vx += dx * pull;
          n.vy += dy * pull;
        }
        n.vx *= 0.993;
        n.vy *= 0.993;
        const speed = Math.hypot(n.vx, n.vy);
        const max = n.hub ? 0.26 : 0.4;
        if (speed > max) { n.vx = (n.vx / speed) * max; n.vy = (n.vy / speed) * max; }
      }
    }

    const grid = buildGrid(layer);
    const size = layer.cellSize;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      const ax = a.x - layer.camX, ay = a.y - layer.camY;
      if (ax < -maxDist || ax > width + maxDist || ay < -maxDist || ay > height + maxDist) continue;
      const gx = Math.floor(a.x / size), gy = Math.floor(a.y / size);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const bucket = grid[(gx + ox) + ',' + (gy + oy)];
          if (!bucket) continue;
          for (let k = 0; k < bucket.length; k++) {
            const j = bucket[k];
            if (j <= i) continue;
            const b = nodes[j];
            const dx = a.x - b.x, dy = a.y - b.y;
            const dist2 = dx * dx + dy * dy;
            const same = a.cluster === b.cluster;
            const reach = (same ? maxDist : maxDist * 0.38) * ((a.hub || b.hub) ? 1.25 : 1);
            if (dist2 > reach * reach) continue;
            const t = 1 - Math.sqrt(dist2) / reach;
            const rgb = same ? pal[a.colour] : neutral;
            const base = same ? 0.055 : 0.012;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(b.x - layer.camX, b.y - layer.camY);
            ctx.strokeStyle = 'rgba(' + rgb + ',' + ((base + t * (same ? 0.17 : 0.05)) * aMul * glow) + ')';
            ctx.lineWidth = (a.hub || b.hub) ? 1.0 : 0.6;
            ctx.stroke();
          }
        }
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const x = n.x - layer.camX, y = n.y - layer.camY;
      if (x < -8 || x > width + 8 || y < -8 || y > height + 8) continue;
      const rgb = pal[n.colour];
      if (n.hub) {
        ctx.beginPath();
        ctx.arc(x, y, n.r * 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + rgb + ',' + (0.06 * aMul * glow) + ')';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(x, y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + rgb + ',' + ((n.hub ? 0.6 : 0.42) * aMul * glow) + ')';
      ctx.fill();
    }
  }

  function draw(moving) {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < layers.length; i++) drawLayer(layers[i], moving);
  }

  window.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  window.addEventListener('mouseleave', function () { mouse.x = -9999; mouse.y = -9999; });

  resize();
  if (reduceMotion) {
    // Draw a still frame, and redraw only when something changes
    draw(false);
    window.addEventListener('resize', function () { resize(); draw(false); });
    document.addEventListener('themechange', function () { draw(false); });
  } else {
    window.addEventListener('resize', resize);
    (function animate() {
      draw(true);
      requestAnimationFrame(animate);
    })();
  }
})();
