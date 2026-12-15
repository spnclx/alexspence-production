// Pricing sheet viewer: the price button in the cost answer opens a full-screen view of the sheet.
(function () {
  var modal = document.getElementById('pricingModal');
  if (!modal) return;
  var img = modal.querySelector('img');
  var closeBtn = modal.querySelector('.pricing-close');
  var scroller = modal.querySelector('.pricing-scroll');
  var SRC = 'pricing/alex-spence-pricing.jpg';
  var opener = null;

  function load() { if (!img.getAttribute('src')) img.src = SRC; }

  function open(e) {
    opener = e.currentTarget;
    load();
    document.querySelectorAll('video').forEach(function (v) { if (!v.paused && !v.muted) v.pause(); });
    scroller.scrollTop = 0;
    modal.classList.add('open');
    document.documentElement.style.overflow = 'hidden';
    closeBtn.focus({ preventScroll: true });
  }

  function close() {
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    document.documentElement.style.overflow = '';
    if (opener) opener.focus({ preventScroll: true });
  }

  document.querySelectorAll('.price-link').forEach(function (b) {
    b.addEventListener('click', open);
    b.addEventListener('pointerenter', load, { once: true });
  });
  closeBtn.addEventListener('click', close);
  // Clicking the dark area around the sheet closes it.
  scroller.addEventListener('click', function (e) { if (e.target === scroller) close(); });
  modal.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {
      var f = modal.querySelectorAll('a[href], button');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
