(function () {
  'use strict';

  // Mobile nav
  var toggle = document.querySelector('.menu-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('nav-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Flavor filters
  var chips = document.querySelectorAll('.filters .chip');
  var tubs = document.querySelectorAll('#case .tub');
  var empty = document.querySelector('.case-empty');
  var caseEl = document.getElementById('case');
  var showAll = document.getElementById('show-all');
  function expand() { if (caseEl) caseEl.classList.remove('collapsed'); if (showAll) showAll.remove(); }
  if (showAll) showAll.addEventListener('click', expand);
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      expand();
      chips.forEach(function (c) { c.classList.toggle('is-on', c === chip); });
      var f = chip.getAttribute('data-filter');
      var shown = 0;
      tubs.forEach(function (t) {
        var tags = (t.getAttribute('data-tags') || '').split(' ');
        var ok = f === 'all' ||
          (f === 'gf' && tags.indexOf('gf') > -1) ||
          (f === 'nonuts' && tags.indexOf('nuts') === -1) ||
          (f === 'sponsored' && !!t.querySelector('.tub-sponsor'));
        t.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    });
  });

  // Tap tracking
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-tap]');
    if (!el) return;
    var body = JSON.stringify({ kind: el.getAttribute('data-tap') });
    if (navigator.sendBeacon) navigator.sendBeacon('/api/tap', new Blob([body], { type: 'application/json' }));
  });

  function post(url, data) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong. Please call us.'); return j; }); });
  }

  var thanks = {
    party: 'Got it! We’ll reach out soon to confirm your date.',
    vendor: 'Thanks! Melissa will get back to you about a spot.',
    sponsor: 'Thanks! We’ll be in touch about sponsoring a flavor.'
  };

  document.querySelectorAll('form.form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = form.querySelector('.form-msg');
      var btn = form.querySelector('button[type=submit]');
      var data = { type: form.getAttribute('data-type') };
      new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
      msg.className = 'form-msg';
      if (!data.name) { msg.textContent = 'Please add your name.'; msg.classList.add('err'); return; }
      if (!data.phone && !data.email) { msg.textContent = 'Add a phone number or email so we can get back to you.'; msg.classList.add('err'); return; }
      btn.disabled = true; msg.textContent = 'Sending…';
      post('/api/request', data).then(function () {
        form.reset();
        msg.textContent = thanks[data.type] || 'Thanks! We’ll be in touch.';
        msg.classList.add('ok');
      }).catch(function (err) {
        msg.textContent = err.message; msg.classList.add('err');
      }).finally(function () { btn.disabled = false; });
    });
  });

  var signup = document.getElementById('signup');
  if (signup) {
    signup.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = signup.querySelector('.form-msg');
      var btn = signup.querySelector('button');
      msg.className = 'form-msg';
      btn.disabled = true;
      post('/api/subscribe', { email: signup.email.value, website: signup.website.value }).then(function () {
        signup.reset(); msg.textContent = 'You’re on the list!'; msg.classList.add('ok');
      }).catch(function (err) {
        msg.textContent = err.message; msg.classList.add('err');
      }).finally(function () { btn.disabled = false; });
    });
  }

  // Load the Facebook feed + map only when they scroll into view
  function lazyFrame(id, title, height) {
    var box = document.getElementById(id);
    if (!box) return;
    var load = function () {
      var f = document.createElement('iframe');
      f.src = box.getAttribute('data-src');
      f.title = title;
      f.loading = 'lazy';
      f.setAttribute('allow', 'encrypted-media');
      if (height) f.height = height;
      box.innerHTML = '';
      box.appendChild(f);
    };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { io.disconnect(); load(); }
      }, { rootMargin: '300px' });
      io.observe(box);
    } else { load(); }
  }
  lazyFrame('fb-feed', 'The Saco Scoop on Facebook', 620);
  lazyFrame('map', 'Map to The Saco Scoop, 209 Main St, Saco');
})();
