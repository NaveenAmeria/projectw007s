/* Marsa shared UI — sliders, before/after, nav, reveals, counters, lead form */
(function () {
  'use strict';

  var WA = '971504128890';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- sticky header state ---------- */
  var hdr = document.querySelector('[data-hdr]');
  if (hdr) {
    var onScroll = function () { hdr.classList.toggle('is-scrolled', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- mobile nav ---------- */
  var burger = document.querySelector('[data-burger]');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    document.querySelectorAll('[data-nav] a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('nav-open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        document.body.classList.remove('nav-open');
        burger.setAttribute('aria-expanded', 'false');
        burger.focus();
      }
    });
  }

  /* ---------- disclosure blocks ---------- */
  document.querySelectorAll('[data-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.getAttribute('data-toggle'));
      if (!target) return;
      var open = !target.classList.contains('is-open');
      target.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      var lbl = btn.querySelector('.lbl');
      if (lbl) lbl.textContent = open ? (btn.getAttribute('data-less') || 'Show less') : (btn.getAttribute('data-more') || 'View more');
      var pm = btn.querySelector('.pm');
      if (pm) pm.textContent = open ? '\u2212' : '+';
      if (!open && target.getBoundingClientRect().top < 0) {
        btn.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }
    });
  });

  /* ---------- sliders ---------- */
  document.querySelectorAll('[data-slider]').forEach(function (root) {
    var slides = Array.prototype.slice.call(root.querySelectorAll('[data-slide]'));
    if (slides.length < 2) return;
    var dots = Array.prototype.slice.call(root.querySelectorAll('[data-dot]'));
    var counter = root.querySelector('[data-count-cur]');
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var index = 0;
    var timer = null;
    var paused = false;
    var delay = parseInt(root.getAttribute('data-interval') || '6000', 10);

    function render() {
      slides.forEach(function (s, n) {
        s.classList.toggle('is-active', n === index);
        s.setAttribute('aria-hidden', n === index ? 'false' : 'true');
      });
      dots.forEach(function (d, n) {
        d.classList.toggle('is-active', n === index);
        d.setAttribute('aria-current', n === index ? 'true' : 'false');
      });
      if (counter) counter.textContent = pad(index + 1);
      root.style.setProperty('--progress', '0');
      void root.offsetWidth;
      root.style.setProperty('--progress', '1');
    }
    function go(i, manual) {
      index = (i + slides.length) % slides.length;
      render();
      if (manual) restart();
    }
    function start() { stop(); if (!paused && !reduce) timer = setInterval(function () { go(index + 1); }, delay); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function restart() { stop(); start(); }

    root.querySelectorAll('[data-prev]').forEach(function (btn) {
      btn.addEventListener('click', function () { go(index - 1, true); });
    });
    root.querySelectorAll('[data-next]').forEach(function (btn) {
      btn.addEventListener('click', function () { go(index + 1, true); });
    });
    dots.forEach(function (d, n) { d.addEventListener('click', function () { go(n, true); }); });

    root.addEventListener('mouseenter', function () { paused = true; stop(); });
    root.addEventListener('mouseleave', function () { paused = false; start(); });
    root.addEventListener('focusin', function () { paused = true; stop(); });
    root.addEventListener('focusout', function () { paused = false; start(); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { go(index - 1, true); e.preventDefault(); }
      if (e.key === 'ArrowRight') { go(index + 1, true); e.preventDefault(); }
    });

    var x0 = null;
    root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 42) go(index + (dx < 0 ? 1 : -1), true);
      x0 = null;
    }, { passive: true });

    render();
    start();
  });

  /* ---------- before / after ---------- */
  document.querySelectorAll('[data-ba]').forEach(function (root) {
    var current = 50;
    function set(pct) {
      current = Math.max(2, Math.min(98, pct));
      root.style.setProperty('--x', current + '%');
      root.setAttribute('aria-valuenow', Math.round(current));
    }
    function fromEvent(e) {
      var r = root.getBoundingClientRect();
      var x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      set((x / r.width) * 100);
    }
    var down = false;
    root.addEventListener('pointerdown', function (e) {
      down = true;
      if (root.setPointerCapture) root.setPointerCapture(e.pointerId);
      fromEvent(e);
    });
    root.addEventListener('pointermove', function (e) { if (down) fromEvent(e); });
    window.addEventListener('pointerup', function () { down = false; });
    window.addEventListener('pointercancel', function () { down = false; });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { set(current - 4); e.preventDefault(); }
      if (e.key === 'ArrowRight') { set(current + 4); e.preventDefault(); }
    });
    set(50);
  });

  /* ---------- horizontal rails ---------- */
  document.querySelectorAll('[data-rail]').forEach(function (rail) {
    var track = rail.querySelector('[data-scroller]');
    if (!track) return;
    var step = function () { return Math.max(280, track.clientWidth * 0.72); };
    var prev = rail.querySelector('[data-rail-prev]');
    var next = rail.querySelector('[data-rail-next]');
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
  });

  /* ---------- reveal on scroll ---------- */
  var reveal = document.querySelectorAll('[data-reveal]');
  if (reveal.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      reveal.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -70px 0px' });
      reveal.forEach(function (el) { io.observe(el); });
    }
  }

  /* ---------- counters ---------- */
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var end = parseFloat(el.getAttribute('data-count')) || 0;
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    if (reduce || !('IntersectionObserver' in window)) {
      el.textContent = end.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
      return;
    }
    var seen = false;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || seen) return;
        seen = true;
        obs.disconnect();
        var t0 = null;
        function frame(t) {
          if (t0 === null) t0 = t;
          var p = Math.min(1, (t - t0) / 1500);
          var eased = 1 - Math.pow(1 - p, 3);
          var val = (end * eased).toFixed(dec);
          el.textContent = Number(val).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
          if (p < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
    }, { threshold: 0.4 });
    obs.observe(el);
  });

  /* ---------- lead form -> WhatsApp ---------- */
  document.querySelectorAll('form[data-lead]').forEach(function (form) {
    var error = form.querySelector('[data-error]');
    var ok = form.querySelector('[data-ok]');

    function field(name) { return form.querySelector('[name="' + name + '"]'); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (field('name') || {}).value || '';
      var phone = (field('phone') || {}).value || '';
      var service = (field('service') || {}).value || '';
      var message = (field('message') || {}).value || '';
      name = name.trim(); phone = phone.trim(); message = message.trim();

      var problem = '';
      if (name.length < 2) problem = 'Please add your name.';
      else if (!/^[+0-9][0-9\s\-()]{6,}$/.test(phone)) problem = 'Please add a mobile number, e.g. +971 50 123 4567.';
      else if (message.length < 5) problem = 'Tell us briefly what you need help with.';

      [field('name'), field('phone'), field('message')].forEach(function (el) {
        if (el) el.classList.remove('invalid');
      });

      if (problem) {
        if (error) { error.textContent = problem; error.classList.add('show'); }
        if (name.length < 2 && field('name')) field('name').classList.add('invalid');
        else if (problem.indexOf('mobile') > -1 && field('phone')) field('phone').classList.add('invalid');
        else if (field('message')) field('message').classList.add('invalid');
        if (field('name') && problem.indexOf('name') > -1) field('name').focus();
        else if (field('phone') && problem.indexOf('mobile') > -1) field('phone').focus();
        else if (field('message')) field('message').focus();
        return;
      }

      if (error) { error.textContent = ''; error.classList.remove('show'); }

      var text = 'Hello Marsa, I would like to request a call.\n\n'
        + 'Name: ' + name + '\n'
        + 'Mobile: ' + phone + '\n'
        + 'Trade: ' + (service || 'Not sure yet') + '\n'
        + 'Details: ' + message;
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
      form.classList.add('is-sent');
      if (ok) { ok.hidden = false; ok.focus && ok.focus(); }
    });

    form.addEventListener('input', function (e) {
      if (e.target.classList) e.target.classList.remove('invalid');
      if (error) error.classList.remove('show');
    });
  });

  /* ---------- year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
