// Out-of-office notice: during any date range below, a slim banner shows at the top
// of the site and a note sits above the contact form. Dates are inclusive and use
// Denver time. Add a line for each trip; past ranges can be left or deleted.
var OOO_SCHEDULE = [
  { start: "2026-12-19", end: "2027-01-03",
    message: "I'm out for the holidays, Dec 19 – Jan 3. Send me a message anytime and I'll reply when I'm back on Jan 4." }
];

(function () {
  // Today's date in Denver as YYYY-MM-DD. Add ?ooo-date=2026-12-20 to the URL to preview a date.
  var test = /[?&]ooo-date=(\d{4}-\d{2}-\d{2})/.exec(location.search);
  var today = test ? test[1] : new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Denver", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());

  var active = null;
  for (var i = 0; i < OOO_SCHEDULE.length; i++) {
    var r = OOO_SCHEDULE[i];
    if (today >= r.start && today <= r.end) { active = r; break; }
  }
  if (!active) return;

  // Note above the contact form (always shown during the range).
  var form = document.getElementById("contactForm");
  if (form) {
    var note = document.createElement("p");
    note.className = "ooo-note";
    note.textContent = active.message;
    form.insertBefore(note, form.firstChild);
  }

  // Top banner, unless the visitor closed it earlier this visit.
  var key = "asp-ooo-closed-" + active.start;
  try { if (sessionStorage.getItem(key)) return; } catch (e) {}

  var bar = document.createElement("div");
  bar.className = "ooo-bar";
  bar.setAttribute("role", "status");
  var text = document.createElement("span");
  text.textContent = active.message;
  var close = document.createElement("button");
  close.type = "button";
  close.className = "ooo-close";
  close.setAttribute("aria-label", "Dismiss notice");
  close.innerHTML = "&times;";
  bar.appendChild(text);
  bar.appendChild(close);
  document.body.insertBefore(bar, document.body.firstChild);
  document.body.classList.add("has-ooo");

  var root = document.documentElement;
  function size() { root.style.setProperty("--ooo-h", bar.offsetHeight + "px"); }
  size();
  window.addEventListener("resize", size);

  close.addEventListener("click", function () {
    bar.remove();
    document.body.classList.remove("has-ooo");
    root.style.removeProperty("--ooo-h");
    window.removeEventListener("resize", size);
    try { sessionStorage.setItem(key, "1"); } catch (e) {}
  });
})();
