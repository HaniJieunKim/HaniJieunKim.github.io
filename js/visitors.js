// Contact: visitors by country, from data/visitors.json (refreshed daily by .github/workflows/visitors.yml).
// One stacked bar, top six countries plus "Other", with a legend that names every segment.
(function () {
  var box = document.getElementById('visitors');
  if (!box) return;
  var TOP = 6;
  var fmtDate = function (s) {
    var d = new Date(s + 'T00:00:00');
    return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  fetch('data/visitors.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) { if (data) render(data); })
    .catch(function () {});

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function render(data) {
    var list = (data.countries || []).slice().sort(function (a, b) { return b.count - a.count; });
    var total = list.reduce(function (s, c) { return s + c.count; }, 0);
    var body = box.querySelector('.visitors-body');
    body.textContent = '';
    box.hidden = false;

    var sub = el('p', 'visitors-sub');
    if (!total) {
      sub.textContent = 'No visits counted yet. Counting started ' + fmtDate(data.since) + '.';
      body.appendChild(sub);
      return;
    }
    sub.textContent = total.toLocaleString('en-AU') + ' visitors from ' + list.length +
      (list.length === 1 ? ' country' : ' countries') + ' since ' + fmtDate(data.since) +
      ' · updated ' + fmtDate(data.updated);
    body.appendChild(sub);
    if (data.sample) {
      var tag = el('p', 'visitors-sample', 'Sample data for the preview, not real visits');
      body.insertBefore(tag, sub);
    }

    var rows = list.slice(0, TOP).map(function (c, i) { return { name: c.name, count: c.count, slot: i + 1 }; });
    var rest = list.slice(TOP);
    if (rest.length) {
      rows.push({
        name: 'Other (' + rest.length + ')',
        count: rest.reduce(function (s, c) { return s + c.count; }, 0),
        slot: 0,
        title: rest.map(function (c) { return c.name + ' ' + c.count; }).join(', ')
      });
    }

    var bar = el('div', 'visitors-bar');
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', 'Visitors by country: ' + rows.map(function (r) {
      return r.name + ' ' + r.count;
    }).join(', '));
    var legend = el('ul', 'visitors-legend');

    rows.forEach(function (r, i) {
      var pct = r.count / total * 100;
      var label = r.name + ': ' + r.count.toLocaleString('en-AU') + ' (' + pct.toFixed(pct < 10 ? 1 : 0) + '%)';
      var seg = el('span', 'visitors-seg v' + r.slot);
      seg.style.flexGrow = r.count;
      seg.title = r.title ? label + ' · ' + r.title : label;
      bar.appendChild(seg);

      var li = el('li', 'v' + r.slot);
      li.tabIndex = 0;
      li.title = r.title || '';
      li.appendChild(el('span', 'visitors-swatch'));
      li.appendChild(el('span', 'visitors-name', r.name));
      li.appendChild(el('span', 'visitors-count', r.count.toLocaleString('en-AU')));
      li.appendChild(el('span', 'visitors-pct', pct.toFixed(pct < 10 ? 1 : 0) + '%'));
      legend.appendChild(li);

      // Hovering a segment or its legend row highlights both
      function on() { box.classList.add('focusing'); seg.classList.add('on'); li.classList.add('on'); }
      function off() { box.classList.remove('focusing'); seg.classList.remove('on'); li.classList.remove('on'); }
      [seg, li].forEach(function (n) {
        n.addEventListener('pointerenter', on);
        n.addEventListener('pointerleave', off);
      });
      li.addEventListener('focus', on);
      li.addEventListener('blur', off);
    });

    body.appendChild(bar);
    body.appendChild(legend);
  }
})();
