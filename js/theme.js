// Applies the saved or system day/night theme before the page paints. Load it in <head>, not deferred.
(function () {
  var KEY = 'theme';
  function apply(night) {
    document.documentElement.classList.toggle('night', night);
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  var forced = null;
  try {
    var q = new URLSearchParams(window.location.search).get('theme');
    if (q === 'night') forced = true;
    if (q === 'day') forced = false;
  } catch (e) {}
  var night = forced !== null
    ? forced
    : (saved === 'night' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches));
  apply(night);
  window.__setTheme = function (night, persist) {
    apply(night);
    if (persist !== false) {
      try { localStorage.setItem(KEY, night ? 'night' : 'day'); } catch (e) {}
    }
    document.dispatchEvent(new CustomEvent('themechange', { detail: { night: night } }));
  };
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
      try { if (localStorage.getItem(KEY)) return; } catch (err) {}
      window.__setTheme(e.matches, false);
    });
  } catch (e) {}
})();
