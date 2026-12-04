(function () {
  'use strict';

  /* ===== EASY SETTINGS ===== */
  var SONGS = [  // change the title or file name here
    { src: 'assets/music/song-01.mp3', title: 'Song 01' },
    { src: 'assets/music/song-02.mp3', title: 'Song 02' },
    { src: 'assets/music/song-03.mp3', title: 'Song 03' },
    { src: 'assets/music/song-04.mp3', title: 'Song 04' }
  ];
  var PHOTO_COUNT = 27;
  var CAPTIONS = {};  // optional, e.g. 1: 'my caption', 5: 'another caption'

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ===== STEP 3: reasons (numbers are counted automatically, 1â€¦) ===== */
  var n = 0, box = $('#reasons');
  (window.CATS || []).forEach(function (c) {
    var sec = document.createElement('section'), h = document.createElement('h3'), ol = document.createElement('ol');
    sec.className = 'card cat reveal'; h.textContent = c[0];
    c[1].forEach(function (t) {
      var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = ++n; s.textContent = t; li.appendChild(b); li.appendChild(s); ol.appendChild(li);
    });
    sec.appendChild(h); sec.appendChild(ol); box.appendChild(sec);
  });

  /* ===== STEP 2: gallery slots + lightbox ===== */
  var gal = $('#gallery'), imgs = [], lb = $('#lb'), lbImg = $('#lb img'), idx = 0;
  for (var i = 1; i <= PHOTO_COUNT; i++) (function (i) {
    var path = 'assets/images/photo-' + pad(i) + '.jpg';
    var fig = document.createElement('figure'), im = new Image(), cap = document.createElement('figcaption');
    fig.className = 'photo reveal'; im.src = path; im.loading = 'lazy'; im.alt = 'Photo ' + i;
    im.onerror = function () { var d = document.createElement('div'); d.className = 'ph'; d.textContent = path; fig.replaceChild(d, im); };
    im.onclick = function () { openLb(i - 1); };
    cap.textContent = CAPTIONS[i] || '';
    fig.appendChild(im); fig.appendChild(cap); gal.appendChild(fig); imgs.push(im);
  })(i);
  function openLb(k) { idx = (k + imgs.length) % imgs.length; if (!imgs[idx].parentNode.classList.contains('photo') || imgs[idx].naturalWidth === 0) return; lbImg.src = imgs[idx].src; lb.hidden = false; }
  function stepLb(d) { var k = idx; do { k = (k + d + imgs.length) % imgs.length; } while (k !== idx && imgs[k].naturalWidth === 0); openLb(k); }
  $('.lb-x').onclick = function () { lb.hidden = true; };
  $('.lb-p').onclick = function () { stepLb(-1); };
  $('.lb-n').onclick = function () { stepLb(1); };
  lb.onclick = function (e) { if (e.target === lb) lb.hidden = true; };
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') lb.hidden = true; else if (e.key === 'ArrowLeft') stepLb(-1); else if (e.key === 'ArrowRight') stepLb(1);
  });

  /* ===== reveal on scroll ===== */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.08 }) : null;
  $$('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });

  /* ===== petals (CSS shows them on step 4 only) ===== */
  var pet = $('#petals');
  for (var p = 0; p < 14; p++) {
    var s = document.createElement('span'); s.className = 'petal';
    s.style.left = Math.random() * 100 + '%'; s.style.animationDuration = 9 + Math.random() * 8 + 's';
    s.style.animationDelay = -Math.random() * 12 + 's'; s.style.transform = 'scale(' + (0.7 + Math.random() * 0.8) + ')';
    pet.appendChild(s);
  }

  /* ===== navigation (hash based: refresh and Back button work) ===== */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  var steps = $$('.step'), dots = $('.dots');
  steps.forEach(function (_, k) {
    var d = document.createElement('button'); d.setAttribute('aria-label', 'Step ' + (k + 1));
    d.onclick = function () { go(k + 1); }; dots.appendChild(d);
  });
  function cur() { var m = /step-(\d)/.exec(location.hash); var v = m ? +m[1] : 1; return v >= 1 && v <= steps.length ? v : 1; }
  function go(k) { location.hash = 'step-' + k; }
  function show() {
    var k = cur();
    steps.forEach(function (s, i) { s.classList.toggle('on', i === k - 1); });
    $$('.dots button').forEach(function (d, i) { d.classList.toggle('on', i === k - 1); });
    document.body.dataset.step = k; lb.hidden = true; window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', show);
  $$('[data-go]').forEach(function (b) { b.onclick = function () { go(+b.dataset.go); }; });
  $('.back').onclick = function () { go(Math.max(1, cur() - 1)); };
  show();

  /* ===== music player (one audio object for the whole site) ===== */
  var a = new Audio(), t = 0, want = true, fails = 0, userPaused = false, armed = false;
  var pl = $('.player'), title = $('#songTitle'), seek = $('#seek'), tc = $('#cur'), td = $('#dur');
  a.preload = 'metadata'; a.volume = 0.7;
  var fmt = function (x) { if (!isFinite(x)) return '0:00'; var m = Math.floor(x / 60), s = Math.floor(x % 60); return m + ':' + (s < 10 ? '0' : '') + s; };
  function load(k, play) {
    t = (k + SONGS.length) % SONGS.length; a.src = SONGS[t].src; title.textContent = SONGS[t].title;
    seek.value = 0; tc.textContent = td.textContent = '0:00';
    if (play) a.play().catch(function () {});
  }
  $('#play').onclick = function () {
    if (a.paused) { want = true; userPaused = false; a.play().catch(function () {}); }
    else { want = false; userPaused = true; disarm(); a.pause(); }
  };
  $('#next').onclick = function () { load(t + 1, want || !a.paused); };
  $('#prev').onclick = function () { if (a.currentTime > 3) a.currentTime = 0; else load(t - 1, want || !a.paused); };
  seek.oninput = function () { if (a.duration) a.currentTime = seek.value / 1000 * a.duration; };
  $('#vol').oninput = function () { a.volume = this.value; };
  a.onplay = function () { pl.classList.add('playing'); $('#play').setAttribute('aria-label', 'Pause'); };
  a.onpause = function () { pl.classList.remove('playing'); $('#play').setAttribute('aria-label', 'Play'); };
  a.onloadedmetadata = function () { td.textContent = fmt(a.duration); };
  a.ontimeupdate = function () { tc.textContent = fmt(a.currentTime); if (a.duration) seek.value = a.currentTime / a.duration * 1000; };
  a.oncanplay = function () { fails = 0; };
  a.onended = function () { load(t + 1, true); };
  a.onerror = function () {
    title.textContent = SONGS[t].title + ' (file not found)';
    if (want && ++fails < SONGS.length) setTimeout(function () { load(t + 1, true); }, 600);
  };
  load(0, false);

  /* ===== autoplay attempt ===== */
  // Browsers (esp. Android Chrome) often block sound until the visitor touches the page.
  // If blocked, we retry on the first tap / key press outside the player controls.
  var EVS = ['touchend', 'click', 'keydown', 'pointerup'];
  function onFirstTouch(e) {
    if (e.target && e.target.closest && e.target.closest('.player')) return;  // let the player buttons work normally
    if (userPaused || !a.paused) return;
    a.play().then(disarm).catch(function () {});  // stays armed if the browser still refuses
  }
  function arm() { if (armed) return; armed = true; EVS.forEach(function (ev) { document.addEventListener(ev, onFirstTouch, true); }); }
  function disarm() { armed = false; EVS.forEach(function (ev) { document.removeEventListener(ev, onFirstTouch, true); }); }
  a.addEventListener('playing', disarm);

  var first = a.play();
  if (first && first.catch) first.catch(function (err) { if (err && err.name === 'NotAllowedError') arm(); });
})();
