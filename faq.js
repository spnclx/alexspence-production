/* FAQ video answers.
   Desktop (wider than 1024px): one panel beside the questions. It shows the intro clip,
   and opening a question swaps in that question's clip.
   Tablet and phone: the clip plays inside the opened answer, above the text.
   Clips have burned-in captions, so they start muted; the sound button turns sound on
   for every clip, and the first time it is used on a clip that clip restarts from the top.
   Nothing loads until it is needed: the intro when the FAQ scrolls into view, a question's
   clip when that question is opened. */
(function () {
  var panel = document.getElementById('faqPanel');
  if (!panel) return;
  var wide = window.matchMedia('(min-width: 1025px)');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = Array.prototype.slice.call(document.querySelectorAll('#faq .faq-item'));
  var frameTemplate = panel.innerHTML;
  var frames = [];
  var soundOn = false;

  function clipSrc(name) { return 'faq/' + name + '.mp4'; }
  function posterSrc(name) { return 'faq/' + name + '-poster.jpg'; }

  function syncSoundButtons() {
    frames.forEach(function (frame) {
      var btn = frame.querySelector('.faq-sound');
      btn.classList.toggle('on', soundOn);
      btn.setAttribute('aria-pressed', String(soundOn));
      btn.setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on');
      frame.querySelector('video').muted = !soundOn;
    });
  }

  function wire(frame) {
    var video = frame.querySelector('video');
    var toggle = frame.querySelector('.faq-toggle');
    var sound = frame.querySelector('.faq-sound');
    function setPaused(paused) {
      frame.classList.toggle('paused', paused);
      toggle.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    }
    video.addEventListener('play', function () { setPaused(false); });
    video.addEventListener('pause', function () { setPaused(true); });
    video.addEventListener('ended', function () { setPaused(true); });
    toggle.addEventListener('click', function () {
      if (!video.getAttribute('src')) return;
      if (video.paused || video.ended) {
        if (video.ended) video.currentTime = 0;
        video.play().catch(function () {});
      } else {
        video.pause();
      }
    });
    sound.addEventListener('click', function () {
      soundOn = !soundOn;
      syncSoundButtons();
      if (soundOn && video.getAttribute('src')) {
        // Hearing a clip from the middle is confusing, so restart it the first time sound comes on.
        if (!video.dataset.heard) { video.dataset.heard = '1'; video.currentTime = 0; }
        video.play().catch(function () {});
      }
    });
    frames.push(frame);
    syncSoundButtons();
    return frame;
  }

  function load(frame, name, autoplay) {
    var video = frame.querySelector('video');
    if (video.dataset.clip !== name) {
      video.dataset.clip = name;
      video.dataset.heard = soundOn ? '1' : '';
      video.poster = posterSrc(name);
      video.src = clipSrc(name);
    } else {
      video.currentTime = 0;
    }
    video.muted = !soundOn;
    if (autoplay) {
      video.play().catch(function () { frame.classList.add('paused'); });
    } else {
      video.pause();
      frame.classList.add('paused');
    }
  }

  // ---- Desktop panel ----
  wire(panel);
  var panelVideo = panel.querySelector('video');
  var swapTimer;
  function showInPanel(name, autoplay) {
    clearTimeout(swapTimer);
    if (panelVideo.dataset.clip === name && !autoplay) return;
    panelVideo.classList.add('fading');
    swapTimer = setTimeout(function () {
      load(panel, name, autoplay);
      panelVideo.classList.remove('fading');
    }, panelVideo.getAttribute('src') ? 250 : 0);
  }

  // Show the intro's poster as the FAQ approaches, and start the intro once the panel is on screen.
  // Pause whatever is playing when the panel scrolls away.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting && wide.matches && !panelVideo.getAttribute('src')) {
        panelVideo.poster = posterSrc('intro');
      }
    }, { rootMargin: '400px' }).observe(panel);
    var introStarted = false;
    new IntersectionObserver(function (entries) {
      var e = entries[0];
      if (!wide.matches) return;
      if (e.isIntersecting) {
        if (!introStarted && !items.some(function (i) { return i.open; })) {
          introStarted = true;
          showInPanel('intro', !reduceMotion);
        }
      } else if (!panelVideo.paused) {
        panelVideo.pause();
      }
    }, { threshold: 0.5 }).observe(panel);
  }

  // ---- Tablet and phone: a clip inside each answer ----
  function inlineFrame(item) {
    var frame = item.querySelector('.faq-inline');
    if (!frame.querySelector('video')) {
      frame.innerHTML = frameTemplate;
      frame.classList.add('paused');
      wire(frame);
    }
    return frame;
  }

  // ---- One question open at a time; opening one plays its clip ----
  items.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (item.open) {
        items.forEach(function (other) { if (other !== item) other.open = false; });
        if (wide.matches) {
          showInPanel(item.dataset.clip, true);
        } else {
          load(inlineFrame(item), item.dataset.clip, true);
        }
      } else {
        var v = item.querySelector('.faq-inline video');
        if (v) v.pause();
        if (wide.matches && !items.some(function (i) { return i.open; })) {
          showInPanel('intro', false);
        }
      }
    });
  });
})();

/* Scrub line on every FAQ video: click or drag to jump, arrow keys skip 5 seconds.
   It listens for video events on the whole page, so it also covers the videos built
   inside each answer on phones. */
(function () {
  function fmt(t) {
    t = Math.max(0, Math.floor(t || 0));
    return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
  }

  function render(frame) {
    var v = frame.querySelector('video');
    var d = v.duration;
    if (!d || !isFinite(d)) { frame.classList.remove('has-time'); return; }
    frame.classList.add('has-time');
    var pct = Math.min(100, (v.currentTime / d) * 100) + '%';
    frame.querySelector('.faq-scrub-fill').style.width = pct;
    frame.querySelector('.faq-scrub-knob').style.left = pct;
    frame.querySelector('.faq-time').textContent = fmt(v.currentTime) + ' / ' + fmt(d);
    var bar = frame.querySelector('.faq-scrub');
    bar.tabIndex = 0;
    bar.setAttribute('aria-valuemax', String(Math.round(d)));
    bar.setAttribute('aria-valuenow', String(Math.round(v.currentTime)));
    bar.setAttribute('aria-valuetext', fmt(v.currentTime) + ' of ' + fmt(d));
  }

  // Media events don't bubble, but they can be caught on the way down.
  ['loadedmetadata', 'timeupdate', 'seeked', 'emptied', 'durationchange'].forEach(function (type) {
    document.addEventListener(type, function (e) {
      var v = e.target;
      if (!(v instanceof HTMLVideoElement)) return;
      var frame = v.closest('.faq-frame');
      if (frame) render(frame);
    }, true);
  });
  // timeupdate fires only ~4 times a second; smooth the bar while playing.
  (function tick() {
    document.querySelectorAll('.faq-frame.has-time').forEach(function (f) {
      if (!f.querySelector('video').paused) render(f);
    });
    requestAnimationFrame(tick);
  })();

  // ---- Dragging and clicking on the bar ----
  var drag = null;
  function seekTo(frame, clientX) {
    var v = frame.querySelector('video');
    var r = frame.querySelector('.faq-scrub-track').getBoundingClientRect();
    var ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    v.currentTime = ratio * v.duration;
    render(frame);
  }
  document.addEventListener('pointerdown', function (e) {
    var bar = e.target.closest && e.target.closest('.faq-scrub');
    if (!bar) return;
    var frame = bar.closest('.faq-frame');
    var v = frame.querySelector('video');
    if (!v.duration) return;
    e.preventDefault();
    drag = { frame: frame, wasPlaying: !v.paused };
    v.pause();
    frame.classList.add('scrubbing');
    bar.setPointerCapture(e.pointerId);
    seekTo(frame, e.clientX);
  });
  document.addEventListener('pointermove', function (e) { if (drag) seekTo(drag.frame, e.clientX); });
  function endDrag() {
    if (!drag) return;
    drag.frame.classList.remove('scrubbing');
    if (drag.wasPlaying) drag.frame.querySelector('video').play().catch(function () {});
    drag = null;
  }
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);

  // Keyboard: arrows jump 5 seconds, Home/End go to the start/end.
  document.addEventListener('keydown', function (e) {
    var bar = e.target.closest && e.target.closest('.faq-scrub');
    if (!bar) return;
    var v = bar.closest('.faq-frame').querySelector('video');
    if (!v.duration) return;
    var t = v.currentTime;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') t += 5;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') t -= 5;
    else if (e.key === 'Home') t = 0;
    else if (e.key === 'End') t = v.duration - 0.1;
    else return;
    e.preventDefault();
    v.currentTime = Math.min(v.duration, Math.max(0, t));
  });
})();
