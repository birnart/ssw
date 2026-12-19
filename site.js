/* site.js: gemeinsame Funktionen für alle Seiten (Menü, Kopfzeile, Karussell, Einblenden, Video) */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Kopfzeile: kleiner werden beim Scrollen */
  var header = document.querySelector('.site-header');
  function setHeaderVar() {
    document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
  }
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 10); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', setHeaderVar);
  header.addEventListener('transitionend', setHeaderVar);
  onScroll();
  setHeaderVar();

  /* Schnellnavigation: aktuellen Abschnitt hervorheben */
  var subnav = document.querySelector('.subnav');
  if (subnav && 'IntersectionObserver' in window) {
    var links = subnav.querySelectorAll('a[href^="#"]');
    var map = {};
    links.forEach(function (a) {
      var t = document.getElementById(a.getAttribute('href').slice(1));
      if (t) map[t.id] = a;
    });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('active'); });
        var a = map[en.target.id];
        if (!a) return;
        a.classList.add('active');
        var box = subnav.querySelector('.subnav-inner');
        box.scrollTo({ left: a.offsetLeft - box.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { spy.observe(document.getElementById(id)); });
  }

  /* Mobiles Menü */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('hauptmenue');
  if (toggle && nav) {
    function setMenu(open) {
      document.body.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', open);
      toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    }
    toggle.addEventListener('click', function () {
      setMenu(!document.body.classList.contains('nav-open'));
    });
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    document.addEventListener('click', function (e) {
      if (!header.contains(e.target)) setMenu(false);
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) setMenu(false); });
  }

  /* Bild-Karussell: Pfeile, Balken, Wischen, Tastatur; pausiert bei Maus darüber und im Hintergrund */
  var root = document.getElementById('carousel');
  if (root) {
    var slides = root.querySelectorAll('.slide');
    var dotsBox = root.querySelector('.carousel-dots');
    var current = 0, timer = null;

    /* weitere Bilder erst nach dem Laden der Seite holen */
    window.addEventListener('load', function () {
      slides.forEach(function (s) {
        if (s.dataset.bg) s.style.backgroundImage = 'url(' + s.dataset.bg + ')';
      });
    });

    slides.forEach(function (_, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Bild ' + (i + 1) + ' anzeigen');
      b.addEventListener('click', function () { show(i); restart(); });
      dotsBox.appendChild(b);
    });
    var dots = dotsBox.querySelectorAll('button');

    function show(i) {
      slides[current].classList.remove('active');
      dots[current].classList.remove('active');
      dots[current].removeAttribute('aria-current');
      current = (i + slides.length) % slides.length;
      var s = slides[current];
      if (s.dataset.bg && !s.style.backgroundImage) s.style.backgroundImage = 'url(' + s.dataset.bg + ')';
      s.classList.add('active');
      dots[current].classList.add('active');
      dots[current].setAttribute('aria-current', 'true');
    }
    function stop() { clearInterval(timer); timer = null; }
    function restart() {
      stop();
      if (!reduce) timer = setInterval(function () { show(current + 1); }, 6000);
    }

    root.querySelector('.prev').addEventListener('click', function () { show(current - 1); restart(); });
    root.querySelector('.next').addEventListener('click', function () { show(current + 1); restart(); });
    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', restart);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', restart);
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(current - 1); restart(); }
      if (e.key === 'ArrowRight') { show(current + 1); restart(); }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else restart();
    });

    var startX = null, startY = null;
    root.addEventListener('touchstart', function (e) {
      startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      var dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        show(current + (dx < 0 ? 1 : -1));
        restart();
      }
      startX = null;
    }, { passive: true });

    dots[0].classList.add('active');
    dots[0].setAttribute('aria-current', 'true');
    restart();
  }

  /* Abschnitte sanft einblenden */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('visible'); });
  }

  /* YouTube-Video erst beim Antippen laden */
  document.querySelectorAll('.video[data-youtube]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + btn.dataset.youtube + '?autoplay=1&rel=0';
      f.title = 'YouTube Video';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      var box = document.createElement('div');
      box.className = 'video playing';
      box.appendChild(f);
      btn.replaceWith(box);
    }, { once: true });
  });
})();
