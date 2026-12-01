dash.calc('cellRisks', {
  inputs: ['risks'],
  fn: (risks) => {
    const p = dash.params().program || '';
    const c = dash.params().cell || '';
    if (!c) return [];
    const parts = c.split(',');
    const l = +parts[0];
    const i = +parts[1];
    return risks.filter((r) => (!p || r.program === p) && +r.likelihood === l && +r.impact === i)
      .sort((a, b) => (a.due_date < b.due_date ? -1 : 1));
  }
});

dash.draw('cellTitle', function (el) {
  const cell = dash.params().cell || '';
  const wrap = document.getElementById('cell-wrap');
  if (wrap) wrap.hidden = !cell;
  if (!cell) { el.textContent = 'Click a cell in the risk matrix to list its risks here.'; return; }
  const d = dash.data('cellRisks');
  const parts = cell.split(',');
  const n = d.status === 'ok' ? d.data.length : null;
  el.textContent = 'Likelihood ' + parts[0] + ', impact ' + parts[1] + (n === null ? '' : ' · ' + n + (n === 1 ? ' open risk' : ' open risks'));
});

dash.draw('clearCell', function (mark) {
  const btn = mark.closest('button');
  if (!btn) return;
  btn.disabled = !(dash.params().cell || '');
  btn.onclick = function () { dash.setParams({ cell: '' }); };
});

dash.draw('cellRisks', function (tbody) {
  const d = dash.data('cellRisks');
  if (d.status !== 'ok') { tbody.replaceChildren(); return; }
  const fields = Array.prototype.map.call(tbody.closest('table').querySelectorAll('th'), function (th) { return th.getAttribute('data-field'); });
  const trs = d.data.map(function (r) {
    const tr = document.createElement('tr');
    fields.forEach(function (f) {
      const td = document.createElement('td');
      let v = r[f];
      if (f === 'due_date') { const p = PR.parseDay(v); v = p ? PR.fmtDay(p) : v; }
      else if (f === 'trend') { v = (v === 'Rising' ? '▲ ' : v === 'Falling' ? '▼ ' : '► ') + v; }
      if (f === 'score') td.className = 'pr-num';
      td.textContent = v;
      tr.appendChild(td);
    });
    return tr;
  });
  tbody.replaceChildren.apply(tbody, trs);
});
