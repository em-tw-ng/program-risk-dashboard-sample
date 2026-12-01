/* Minimal stand-in for the dashboard runtime: datasets, calcs, params and draw callbacks. */
window.dash = (function () {
  const store = JSON.parse(document.getElementById('sample-data').textContent);
  const calcs = {};
  const draws = {};
  const defaults = { program: '', cell: '' };
  const params = Object.assign({}, defaults);
  let queued = false;

  function run(name) {
    const fn = draws[name];
    if (!fn) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach(function (el) {
      if (el.closest('[hidden]')) return;
      try { fn(el); } catch (e) { console.error('drawing ' + name + ' failed', e); }
    });
  }

  function renderAll() {
    Object.keys(draws).forEach(run);
  }

  const api = {
    colors: ['var(--dash-c0)', 'var(--dash-c1)', 'var(--dash-c2)'],
    params: function () { return Object.assign({}, params); },
    setParams: function (p) { Object.assign(params, p); renderAll(); },
    resetParams: function () { Object.assign(params, defaults); renderAll(); },
    setLink: function (name) { try { history.replaceState(null, '', '#' + name); } catch (e) { /* ignore */ } },
    calc: function (id, def) { calcs[id] = def; },
    data: function (id) {
      if (Object.prototype.hasOwnProperty.call(store, id)) return { status: 'ok', data: store[id] };
      const c = calcs[id];
      if (!c) return { status: 'missing', data: [] };
      try {
        const args = c.inputs.map(function (i) { return api.data(i).data; });
        return { status: 'ok', data: c.fn.apply(null, args) };
      } catch (e) {
        console.error('calc ' + id + ' failed', e);
        return { status: 'error', data: [] };
      }
    },
    draw: function (name, fn) {
      if (typeof fn === 'function') { draws[name] = fn; return; }
      run(name);
    },
    renderAll: renderAll,
    start: function () {
      renderAll();
      window.addEventListener('resize', function () {
        if (queued) return;
        queued = true;
        setTimeout(function () { queued = false; renderAll(); }, 120);
      });
    }
  };
  return api;
})();
