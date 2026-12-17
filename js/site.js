// Shared header, nav and footer for every page.
// To add a tab: create the page (copy any existing one) and add one line to NAV below.
// The third value is the tab's colour, one of: coral, amber, green, teal, blue, violet, pink.
var NAV = [
  ['index.html', 'Home', 'coral'],
  ['research.html', 'Research', 'blue'],
  ['people.html', 'People', 'green'],
  ['publications.html', 'Publications', 'violet'],
  ['news.html', 'News', 'amber'],
  ['contact.html', 'Contact', 'pink']
];

var FOOTER = 'Designed and built with <a href="https://claude.com/claude-code">Claude Code</a> (Claude Opus 5.5). ' +
  'Feel free to use this site as a template: the code is on <a href="https://github.com/HaniJieunKim/HaniKim.github.io">GitHub</a> under the MIT licence. ' +
  'Visits are counted with <a href="https://www.goatcounter.com">GoatCounter</a>, which uses no cookies and collects no personal data. ' +
  'Last updated December 2026.';

(function () {
  // This script is included right after <header id="site-header">, so the nav is drawn before the rest of the page.
  // Replace this file to update the CV linked from the header on every page.
  var CV = 'files/Kim_Hani_Jieun_CV.pdf';
  var header = document.getElementById('site-header');
  if (header) {
    var here = window.location.pathname.split('/').pop() || 'index.html';
    var links = NAV.map(function (item) {
      var current = '';
      if (item[0] === here) {
        current = ' aria-current="page"';
        // The current tab's colour tints headings, links and highlights across the page
        document.documentElement.style.setProperty('--page', 'var(--c-' + item[2] + ')');
      }
      return '<a href="' + item[0] + '"' + current + ' style="--dot: var(--c-' + item[2] + ')">' + item[1] + '</a>';
    }).join('');
    header.innerHTML =
      '<a class="site-title" href="index.html">Hani Jieun Kim</a>' +
      '<nav class="site-nav" aria-label="Site">' + links + '</nav>' +
      '<a class="cv-button" href="' + CV + '" download="Kim_Hani_Jieun_CV.pdf">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"></path></svg><span class="cv-long">Download</span>CV</a>' +
      '<button type="button" id="theme-toggle" class="theme-toggle" aria-pressed="false" aria-label="Switch to night mode" title="Night mode">' +
        '<svg class="theme-toggle-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M21 14.3A8.5 8.5 0 0 1 9.7 3 7 7 0 1 0 21 14.3z"></path></svg>' +
        '<svg class="theme-toggle-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<circle cx="12" cy="12" r="4.2"></circle>' +
          '<path d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"></path></svg>' +
      '</button>';

    // Day / night toggle (theme.js, loaded in <head>, provides window.__setTheme)
    var btn = document.getElementById('theme-toggle');
    var sync = function () {
      var night = document.documentElement.classList.contains('night');
      btn.setAttribute('aria-pressed', night ? 'true' : 'false');
      btn.setAttribute('aria-label', night ? 'Switch to day mode' : 'Switch to night mode');
      btn.setAttribute('title', night ? 'Day mode' : 'Night mode');
    };
    btn.addEventListener('click', function () {
      window.__setTheme(!document.documentElement.classList.contains('night'));
      sync();
    });
    document.addEventListener('themechange', sync);
    sync();
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Footer: shared text, plus an optional page-specific note in data-note
    var footer = document.getElementById('site-footer');
    if (footer) {
      var note = footer.getAttribute('data-note');
      footer.innerHTML = (note ? note + ' ' : '') + FOOTER;
    }

    // Typed greeting (home page only)
    var greetingEl = document.getElementById('typed-greeting');
    if (greetingEl) typeGreeting(greetingEl);
  });

  function typeGreeting(greetingEl) {
    var greeting = 'Hello, nice to meet you. I am';
    var name = 'Hani Jieun Kim';
    var nameEl = document.getElementById('typed-name');
    var cursorEl = document.getElementById('typed-cursor');
    var speed = 45;
    var i = 0;

    function finish() {
      nameEl.innerHTML = '<span class="typed-nick">Hani</span> Jieun Kim';
      cursorEl.classList.add('typed-cursor--done');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          var nick = nameEl.querySelector('.typed-nick');
          if (nick) nick.classList.add('typed-nick--on');
        });
      });
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      greetingEl.textContent = greeting;
      finish();
      return;
    }

    function typeFirst() {
      if (i < greeting.length) {
        greetingEl.textContent += greeting.charAt(i++);
        setTimeout(typeFirst, speed);
      } else {
        i = 0;
        setTimeout(typeName, 350);
      }
    }

    function typeName() {
      if (i < name.length) {
        nameEl.textContent += name.charAt(i++);
        setTimeout(typeName, speed + 15);
      } else {
        finish();
      }
    }

    typeFirst();
  }
})();
