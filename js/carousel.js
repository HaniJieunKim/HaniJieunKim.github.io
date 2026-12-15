// Selected publications: a list on desktop, a one-at-a-time carousel on phones (≤768px).
(function () {
  var papers = document.querySelectorAll('.paper-item');
  var dots = document.querySelector('.carousel-indicators');
  var wrapper = document.querySelector('.papers-carousel-wrapper');
  if (!papers.length) return;
  var current = 0;
  var isMobile = function () { return window.innerWidth <= 768; };

  // Clicking anywhere on a paper opens its first link (the title)
  papers.forEach(function (paper) {
    paper.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      var link = paper.querySelector('a');
      if (link && link.href) window.location.href = link.href;
    });
  });

  function show(index) {
    current = index;
    papers.forEach(function (paper, i) { paper.classList.toggle('active', !isMobile() || i === index); });
    if (dots) dots.querySelectorAll('.carousel-indicator').forEach(function (dot, i) {
      dot.classList.toggle('active', i === index);
    });
  }

  function step(direction) {
    if (!isMobile()) return;
    show((current + direction + papers.length) % papers.length);
  }

  if (dots) {
    papers.forEach(function (paper, index) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'carousel-indicator';
      dot.setAttribute('aria-label', 'Go to paper ' + (index + 1));
      dot.addEventListener('click', function () { show(index); });
      dots.appendChild(dot);
    });
  }

  var prev = document.querySelector('.carousel-prev');
  var next = document.querySelector('.carousel-next');
  if (prev) prev.addEventListener('click', function () { step(-1); });
  if (next) next.addEventListener('click', function () { step(1); });

  // Swipe between papers on touch screens
  var touchStartX = 0;
  if (wrapper) {
    wrapper.addEventListener('touchstart', function (e) { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
    wrapper.addEventListener('touchend', function (e) {
      var diff = touchStartX - e.changedTouches[0].screenX;
      if (Math.abs(diff) > 50) step(diff > 0 ? 1 : -1);
    }, { passive: true });
  }

  window.addEventListener('resize', function () { show(current); });
  show(0);
})();
