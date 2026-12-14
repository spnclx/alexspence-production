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
