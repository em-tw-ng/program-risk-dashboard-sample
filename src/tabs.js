const names = ['overview', 'risks', 'schedule'];
let current = 'overview';

function show(name) {
  if (names.indexOf(name) < 0) name = 'overview';
  current = name;
  document.querySelectorAll('[data-panel]').forEach(function (p) {
    p.hidden = p.getAttribute('data-panel') !== name;
  });
  document.querySelectorAll('[data-tab]').forEach(function (b) {
    const on = b.getAttribute('data-tab') === name;
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    b.classList.toggle('pr-tab-on', on);
    b.tabIndex = on ? 0 : -1;
  });
  dash.setLink(name);
  requestAnimationFrame(function () {
    const seen = {};
    document.querySelectorAll('[data-panel="' + name + '"] [data-draw]').forEach(function (el) {
      const n = el.getAttribute('data-draw');
      if (!seen[n]) { seen[n] = true; dash.draw(n); }
    });
  });
}

document.querySelectorAll('[data-tab]').forEach(function (b) {
  b.addEventListener('click', function () { show(b.getAttribute('data-tab')); });
  b.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const i = names.indexOf(b.getAttribute('data-tab'));
    const next = names[(i + (e.key === 'ArrowRight' ? 1 : names.length - 1)) % names.length];
    show(next);
    const nb = document.querySelector('[data-tab="' + next + '"]');
    if (nb) nb.focus();
  });
});

window.addEventListener('beforeprint', function () {
  document.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = false; });
  dash.renderAll();
});
window.addEventListener('afterprint', function () { show(current); });

const start = (location.hash || '').replace('#', '');
show(names.indexOf(start) >= 0 ? start : 'overview');
