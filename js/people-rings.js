// People: a small neighbourhood ring around each portrait, echoing the graph around the Home photo.
// Each person's ring is drawn in their own colour (the --c set on their card), and the layout is
// seeded from their name, so it stays the same on every visit.
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var D = 100;          // photo diameter in SVG units (the SVG scales with the avatar)
  var PAD = 22;         // room for the ring outside the photo
  var S = D + PAD * 2;
  var C = S / 2;

  function rng(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5;
      var t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function el(name, attrs) {
    var node = document.createElementNS(NS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    return node;
  }

  function ring(seed) {
    var rand = rng(seed);
    var svg = el('svg', { viewBox: '0 0 ' + S + ' ' + S, class: 'person-ring', 'aria-hidden': 'true' });
    var edges = el('g', { class: 'ring-edges' });
    var dots = el('g', { class: 'ring-dots' });
    var n = 30, turn = rand() * Math.PI * 2, pts = [];

    for (var i = 0; i < n; i++) {
      var a = turn + (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.12;
      var r = D / 2 + 7 + rand() * 11;
      pts.push({ x: C + Math.cos(a) * r, y: C + Math.sin(a) * r, s: 1.3 + rand() * 1.9 });
    }
    pts.forEach(function (p, i) {
      var q = pts[(i + 1) % n];
      edges.appendChild(el('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y }));
      if (rand() < 0.45) {
        var q2 = pts[(i + 2) % n];
        edges.appendChild(el('line', { x1: p.x, y1: p.y, x2: q2.x, y2: q2.y }));
      }
      if (i % 7 === 3) {
        // A dashed spoke to the photo rim, like the Home graph
        var a2 = Math.atan2(p.y - C, p.x - C);
        edges.appendChild(el('line', { class: 'spoke', x1: p.x, y1: p.y,
          x2: C + Math.cos(a2) * (D / 2 + 1), y2: C + Math.sin(a2) * (D / 2 + 1) }));
      }
      dots.appendChild(el('circle', { cx: p.x, cy: p.y, r: p.s }));
    });
    svg.appendChild(edges);
    svg.appendChild(dots);
    return svg;
  }

  document.querySelectorAll('.person').forEach(function (person) {
    var name = (person.querySelector('.person-name') || person).textContent.trim();
    var img = person.querySelector('.person-photo');
    var avatar = document.createElement('span');
    avatar.className = 'person-avatar';
    if (img) {
      img.parentNode.insertBefore(avatar, img);
      avatar.appendChild(img);
    } else {
      var blank = document.createElement('span');
      blank.className = 'person-blank';
      avatar.appendChild(blank);
      person.insertBefore(avatar, person.firstChild);
    }
    avatar.appendChild(ring(name));
  });
})();
