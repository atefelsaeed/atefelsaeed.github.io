/* Page behavior: mobile menu, scroll reveal, scroll progress. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var T = window.SITE || {};

  /* Old links like /#reposphere pointed at case studies that now have their own pages. */
  var wanted = location.hash.slice(1);
  if (wanted && T.cases && T.cases[wanted] && !document.getElementById(wanted)) { location.replace(T.cases[wanted]); return; }

  /* Mobile menu */
  var menuBtn = document.getElementById('menuBtn'), navLinks = document.getElementById('navLinks');
  menuBtn.addEventListener('click', function () {
    var open = navLinks.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  navLinks.addEventListener('click', function (e) { if (e.target.tagName === 'A') { navLinks.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); } });

  /* Reveal on scroll: only items below the first screen get an entrance; everything shows within 3s regardless. */
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var bars = document.querySelectorAll('.grow');
  function showBars() { bars.forEach(function (b) { b.style.width = b.style.getPropertyValue('--w'); }); }
  if (!reduce && 'IntersectionObserver' in window) {
    var vh = window.innerHeight;
    items.forEach(function (el) { if (el.getBoundingClientRect().top > vh) el.classList.add('pending'); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var el = en.target, delay = (el.parentElement && Array.prototype.indexOf.call(el.parentElement.children, el) % 3) * 80;
          setTimeout(function () { el.classList.add('shown'); el.classList.remove('pending'); }, delay);
          if (el.querySelector('.grow')) setTimeout(showBars, 200);
          io.unobserve(el);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
    // Bars outside a reveal block have nothing to trigger them, so they start right away.
    if (bars.length && !bars[0].closest('.reveal')) setTimeout(showBars, 200);
    setTimeout(function () { items.forEach(function (el) { el.classList.remove('pending'); }); showBars(); }, 3000);
  } else { showBars(); }

  /* Scroll progress, back to top, active nav link */
  var prog = document.getElementById('progress'), toTop = document.getElementById('toTop');
  var navAs = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  // Only in-page links (#about) are tracked; on other pages the nav keeps the server-rendered state.
  var secs = navAs.map(function (a) { var h = a.getAttribute('href'); return h.charAt(0) === '#' ? document.querySelector(h) : null; });
  var track = secs.some(Boolean);
  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    prog.style.transform = 'scaleX(' + (h > 0 ? window.scrollY / h : 0) + ')';
    toTop.classList.toggle('on', window.scrollY > 600);
    var cur = 0;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < 120) cur = i; });
    if (track) navAs.forEach(function (a, i) { a.classList.toggle('active', i === cur); });
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
})();
