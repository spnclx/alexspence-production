/* "Got questions?" bubble.
   A small pill with a silent looping clip of Alex appears in the bottom-left corner a few seconds
   after the page opens (after the cookie banner is answered, since that banner uses the same corner).
   Clicking it scrolls to the FAQ; on desktop the intro then plays in the FAQ panel with sound on.
   It hides while the FAQ is on screen, and the close button hides it for the rest of the visit. */
(function () {
  var bubble = document.getElementById('hiBubble');
  if (!bubble) return;
  var main = bubble.querySelector('.hi-bubble-main');
  var close = bubble.querySelector('.hi-bubble-close');
  var video = bubble.querySelector('video');
  var faq = document.getElementById('faq');
  var cookie = document.getElementById('cookieBanner');
  var wide = window.matchMedia('(min-width: 1025px)');
  var DELAY = 4500; // after page load: the logo intro takes about 2.5 s, then a short pause

  var dismissed = false;
  try { dismissed = sessionStorage.getItem('hiBubbleDismissed') === '1'; } catch (e) {}
  var ready = false, faqInView = false;

  function cookieShowing() { return cookie && cookie.classList.contains('show'); }

  function update() {
    var visible = ready && !dismissed && !faqInView && !cookieShowing();
    bubble.classList.toggle('show', visible);
    bubble.setAttribute('aria-hidden', String(!visible));
    main.tabIndex = close.tabIndex = visible ? 0 : -1;
    if (visible) {
      if (!video.getAttribute('src')) video.src = 'faq/bubble.mp4';
      video.play().catch(function () {});
    } else {
      video.pause();
    }
  }

  setTimeout(function () { ready = true; update(); }, DELAY);
  if (cookie) new MutationObserver(update).observe(cookie, { attributes: true, attributeFilter: ['class'] });
  if (faq && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { faqInView = e[0].isIntersecting; update(); }, { threshold: 0.25 }).observe(faq);
  }

  function hideForVisit() {
    dismissed = true;
    try { sessionStorage.setItem('hiBubbleDismissed', '1'); } catch (e) {}
    update();
  }

  close.addEventListener('click', hideForVisit);

  main.addEventListener('click', function () {
    hideForVisit();
    var panel = document.getElementById('faqPanel');
    if (wide.matches && panel) {
      // Close any open question so the panel shows the intro, and turn sound on while this click
      // still counts as the visitor's own action (browsers only allow sound after one).
      document.querySelectorAll('#faq .faq-item[open]').forEach(function (d) { d.open = false; });
      var sound = panel.querySelector('.faq-sound');
      if (!sound.classList.contains('on')) sound.click();
      setTimeout(function () {
        var v = panel.querySelector('video');
        if (v.dataset.clip === 'intro' && v.paused) {
          v.currentTime = 0;
          v.play().catch(function () {});
        }
      }, 1300);
    }
    faq.scrollIntoView({ behavior: 'smooth' });
  });
})();
