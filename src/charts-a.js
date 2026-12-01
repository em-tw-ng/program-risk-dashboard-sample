dash.draw('kpi', function (el) {
  const d = dash.data('kpis');
  if (d.status !== 'ok' || !d.data.length) { el.textContent = '—'; return; }
  const v = d.data[0][el.getAttribute('data-field')];
  el.classList.remove('pr-bad', 'pr-good', 'pr-warn');
  if (v === undefined || v === null) { el.textContent = el.hasAttribute('data-signed') ? 'n/a' : '—'; return; }
  if (el.hasAttribute('data-signed')) {
    el.textContent = v > 0 ? '+' + v : String(v);
    el.classList.toggle('pr-bad', v > 0);
    el.classList.toggle('pr-good', v < 0);
  } else if (el.getAttribute('data-format') === 'fixed2') {
    el.textContent = (+v).toFixed(2);
    if (el.hasAttribute('data-index')) {
      el.classList.add(v < 0.9 ? 'pr-bad' : v < 0.97 ? 'pr-warn' : 'pr-good');
    }
  } else {
    el.textContent = String(v);
  }
});

dash.draw('indexnote', function (el) {
  const d = dash.data('kpis');
  if (d.status !== 'ok' || !d.data.length) { el.textContent = '—'; return; }
  const which = el.getAttribute('data-which');
  const v = d.data[0][which];
  if (v === null || v === undefined) { el.textContent = '—'; return; }
  const words = which === 'spi' ? ['Behind schedule', 'On schedule', 'Ahead of schedule'] : ['Over budget', 'On budget', 'Under budget'];
  const k = v < 0.97 ? 0 : v > 1.02 ? 2 : 1;
  el.textContent = ['▼ ', '◆ ', '▲ '][k] + words[k];
});

dash.draw('limit', function (el) {
  const m = { late: PR.LATE_DAYS, ontrack: PR.ON_TRACK_DAYS, high: PR.HIGH_SCORE, medium: PR.MED_SCORE };
  const v = m[el.getAttribute('data-which')];
  el.textContent = v === undefined ? '—' : String(v);
});

dash.draw('programSelect', function (sel) {
  const g = dash.data('programs');
  const rows = g.status === 'ok' ? g.data : [];
  sel.replaceChildren.apply(sel, [new Option('All programs', '')].concat(rows.map(function (r) { return new Option(r.program, r.program); })));
  sel.value = PR.scope();
  sel.onchange = function () { dash.setParams({ program: sel.value }); };
});

dash.draw('clearFilter', function (mark) {
  const btn = mark.closest('button');
  if (!btn) return;
  btn.disabled = !PR.scope();
  btn.onclick = function () { dash.setParams({ program: '' }); };
});

dash.draw('slip', function (el) {
  if (PR.state(el, ['programSlip']) !== 'ok') return;
  const rows = dash.data('programSlip').data;
  if (!rows.length) { el.textContent = 'No programs to show.'; return; }
  const sc = PR.scope();
  const maxV = Math.max(PR.LATE_DAYS * 1.3, d3.max(rows, function (r) { return +r.worstSlip; }) * 1.2);
  const pct = function (v) { return Math.max(0, Math.min(100, (+v / maxV) * 100)); };
  const wrap = document.createElement('div');
  const head = document.createElement('div');
  head.className = 'pr-bar-row pr-bar-head';
  head.appendChild(document.createElement('span'));
  const ht = document.createElement('span');
  ht.className = 'pr-track';
  const tl = document.createElement('span');
  tl.className = 'pr-thr-label';
  tl.style.right = (100 - pct(PR.LATE_DAYS)) + '%';
  tl.textContent = 'Late threshold: ' + PR.LATE_DAYS + ' days';
  ht.appendChild(tl);
  head.appendChild(ht);
  wrap.appendChild(head);
  rows.forEach(function (r) {
    const row = document.createElement('div');
    row.className = 'pr-bar-row';
    if (sc && sc !== r.program) row.classList.add('pr-dim');
    if (sc === r.program) row.classList.add('pr-sel');
    const lab = document.createElement('span');
    lab.className = 'pr-bar-label';
    lab.textContent = r.program;
    const track = document.createElement('span');
    track.className = 'pr-track';
    const thr = document.createElement('span');
    thr.className = 'pr-thr';
    thr.style.left = pct(PR.LATE_DAYS) + '%';
    const bar = document.createElement('span');
    bar.className = 'pr-bar';
    bar.style.width = pct(r.worstSlip) + '%';
    bar.style.background = +r.worstSlip > PR.LATE_DAYS ? 'var(--cds-chart-status-critical)' : dash.colors[0];
    const val = document.createElement('span');
    val.className = 'pr-bar-val';
    val.style.left = 'calc(' + pct(r.worstSlip) + '% + 6px)';
    val.textContent = r.worstSlip + ' d';
    track.append(thr, bar, val);
    row.append(lab, track);
    PR.clickable(row, r.program);
    row.addEventListener('pointermove', function (e) {
      const b = el.getBoundingClientRect();
      tip.show([r.program, 'Worst slip: ' + r.worstSlip + ' days', r.flagged + ' of ' + r.milestones + ' milestones flagged', 'Click to filter the page'], e.clientX - b.left, e.clientY - b.top);
    });
    row.addEventListener('pointerleave', function () { tip.hide(); });
    wrap.appendChild(row);
  });
  el.replaceChildren(wrap);
  const tip = PR.makeTip(el);
});

dash.draw('perf', function (el) {
  if (PR.state(el, ['perf']) !== 'ok') return;
  const rows = dash.data('perf').data.slice().sort(function (a, b) { return b.bac - a.bac; });
  if (!rows.length) { el.textContent = 'No programs to show.'; return; }
  const sc = PR.scope();
  const W = Math.max(280, el.clientWidth), H = 300;
  const m = { t: 14, r: 18, b: 48, l: 52 };
  const x = d3.scaleLinear().domain([0.8, 1.08]).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([0.84, 1.1]).range([H - m.b, m.t]);
  const rad = d3.scaleSqrt().domain([0, d3.max(rows, function (d) { return d.bac; })]).range([4, 15]);
  const bad = function (d) { return Math.min(d.spi, d.cpi) < 0.9; };
  const legend = document.createElement('div');
  legend.className = 'pr-legend';
  [['Either index below 0.90', 'var(--cds-chart-status-critical)'], ['Otherwise', dash.colors[0]]].forEach(function (p) {
    const item = document.createElement('span');
    const chip = document.createElement('i');
    chip.className = 'dot';
    chip.style.background = p[1];
    item.append(chip, document.createTextNode(p[0]));
    legend.appendChild(item);
  });
  const sz = document.createElement('span');
  sz.textContent = 'Dot size: budget at completion';
  legend.appendChild(sz);
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('viewBox', '0 0 ' + W + ' ' + H).attr('role', 'img')
    .attr('aria-label', 'Scatter of schedule index against cost index for each program. Values below 1.00 are behind schedule or over budget. ' + rows.filter(bad).map(function (d) { return d.program; }).join(', ') + ' are below 0.90 on at least one index.');
  const txt = function (px, py, anchor, s, bold) {
    return svg.append('text').attr('x', px).attr('y', py).attr('text-anchor', anchor).style('fill', 'var(--cds-text-secondary)').style('font-size', '12px').style('font-weight', bold ? 600 : 400).text(s);
  };
  [0.85, 0.9, 0.95, 1.0, 1.05, 1.1].forEach(function (t) {
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(t)).attr('y2', y(t)).style('stroke', t === 1 ? 'var(--cds-chart-reference)' : 'var(--cds-chart-grid)').attr('stroke-dasharray', t === 1 ? '4 3' : null);
    txt(m.l - 6, y(t) + 4, 'end', t.toFixed(2));
  });
  [0.8, 0.85, 0.9, 0.95, 1.0, 1.05].forEach(function (t) {
    svg.append('line').attr('x1', x(t)).attr('x2', x(t)).attr('y1', m.t).attr('y2', H - m.b).style('stroke', t === 1 ? 'var(--cds-chart-reference)' : 'var(--cds-chart-grid)').attr('stroke-dasharray', t === 1 ? '4 3' : null);
    txt(x(t), H - m.b + 16, 'middle', t.toFixed(2));
  });
  txt(m.l + (W - m.l - m.r) / 2, H - 8, 'middle', 'Schedule index: behind ← 1.00 → ahead');
  svg.append('text').attr('transform', 'rotate(-90 12 ' + (m.t + (H - m.b - m.t) / 2) + ')').attr('x', 12).attr('y', m.t + (H - m.b - m.t) / 2 + 4).attr('text-anchor', 'middle')
    .style('fill', 'var(--cds-text-secondary)').style('font-size', '12px').text('Cost index: over ← 1.00 → under budget');
  txt(m.l + 6, H - m.b - 8, 'start', 'Behind and over budget');
  txt(W - m.r - 4, m.t + 12, 'end', 'Ahead and under budget');
  rows.forEach(function (d) {
    const cx = x(d.spi), cy = y(d.cpi), r = rad(d.bac);
    svg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', r).attr('stroke-width', sc === d.program ? 3 : 2)
      .style('fill', bad(d) ? 'var(--cds-chart-status-critical)' : dash.colors[0])
      .style('stroke', sc === d.program ? 'var(--color-fg)' : 'var(--color-panel)')
      .style('opacity', sc && sc !== d.program ? 0.35 : 0.92)
      .each(function () { PR.clickable(this, d.program); })
      .on('pointermove', function (e) {
        const b = el.getBoundingClientRect();
        tip.show([d.program, 'Schedule index: ' + d.spi.toFixed(2), 'Cost index: ' + d.cpi.toFixed(2), 'Budget: $' + d.bac + 'M', 'Click to filter the page'], e.clientX - b.left, e.clientY - b.top);
      })
      .on('pointerleave', function () { tip.hide(); });
    if (bad(d) || sc === d.program) {
      const left = cx > W * 0.6;
      txt(left ? cx - r - 6 : cx + r + 6, cy + 4, left ? 'end' : 'start', d.program, true).style('fill', 'var(--color-fg)').style('pointer-events', 'none');
    }
  });
  el.replaceChildren(legend, svg.node());
  const tip = PR.makeTip(el);
});

dash.draw('evm', function (el) {
  if (PR.state(el, ['evmSeries']) !== 'ok') return;
  const data = dash.data('evmSeries').data.map(function (d) {
    return { date: PR.parseDay(d.month), pv: +d.pv, ev: +d.ev, ac: +d.ac };
  });
  if (data.length < 2) { el.textContent = 'Not enough history to draw this.'; return; }
  const W = Math.max(300, el.clientWidth), H = 290;
  const m = { t: 12, r: 112, b: 30, l: 46 };
  const x = d3.scaleUtc().domain(d3.extent(data, function (d) { return d.date; })).range([m.l, W - m.r]);
  const yMax = d3.max(data, function (d) { return Math.max(d.pv, d.ev, d.ac); });
  const y = d3.scaleLinear().domain([0, yMax * 1.05]).nice().range([H - m.b, m.t]);
  const series = [
    { key: 'pv', name: 'Planned value', color: 'var(--cds-chart-muted)', dash: '5 4' },
    { key: 'ev', name: 'Earned value', color: dash.colors[0], dash: null },
    { key: 'ac', name: 'Actual cost', color: dash.colors[1], dash: null }
  ];
  const legend = document.createElement('div');
  legend.className = 'pr-legend';
  series.forEach(function (s) {
    const item = document.createElement('span');
    const chip = document.createElement('i');
    chip.style.background = s.color;
    item.append(chip, document.createTextNode(s.name));
    legend.appendChild(item);
  });
  const last = data[data.length - 1];
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('viewBox', '0 0 ' + W + ' ' + H).attr('role', 'img')
    .attr('aria-label', 'Cumulative planned value, earned value and actual cost in millions of dollars by month. In ' + PR.fmtMonth(last.date) + ' planned value is ' + last.pv + ', earned value ' + last.ev + ' and actual cost ' + last.ac + '.');
  y.ticks(5).forEach(function (t) {
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--cds-chart-grid)');
    svg.append('text').attr('x', m.l - 6).attr('y', y(t) + 4).attr('text-anchor', 'end').style('fill', 'var(--cds-text-secondary)').style('font-size', '12px').text('$' + t + 'M');
  });
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', H - m.b).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)');
  const step = W < 520 ? 3 : 2;
  let firstTick = true;
  data.forEach(function (d, i) {
    if ((data.length - 1 - i) % step !== 0) return;
    const label = firstTick || d.date.getUTCMonth() === 0 ? PR.fmtMY(d.date) : PR.fmtM(d.date);
    firstTick = false;
    svg.append('text').attr('x', x(d.date)).attr('y', H - m.b + 18).attr('text-anchor', 'middle').style('fill', 'var(--cds-text-secondary)').style('font-size', '12px').text(label);
  });
  series.forEach(function (s) {
    svg.append('path').datum(data).attr('fill', 'none').attr('stroke-width', 2).attr('stroke-linejoin', 'round').attr('stroke-dasharray', s.dash)
      .style('stroke', s.color).attr('d', d3.line().x(function (d) { return x(d.date); }).y(function (d) { return y(d[s.key]); }));
  });
  const ends = series.map(function (s) { return { s: s, y: y(last[s.key]) }; }).sort(function (a, b) { return a.y - b.y; });
  for (let i = 1; i < ends.length; i++) { if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15; }
  ends.forEach(function (e) {
    svg.append('circle').attr('cx', x(last.date)).attr('cy', y(last[e.s.key])).attr('r', 4).attr('stroke-width', 2).style('fill', e.s.color).style('stroke', 'var(--color-panel)');
    svg.append('text').attr('x', x(last.date) + 10).attr('y', e.y + 4).style('fill', 'var(--color-fg)').style('font-size', '12px').style('font-weight', 600)
      .text(e.s.name.split(' ')[0] + ' $' + last[e.s.key] + 'M');
  });
  const cross = svg.append('g').style('display', 'none');
  const vline = cross.append('line').attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-reference)');
  const dots = series.map(function (s) {
    return cross.append('circle').attr('r', 5).attr('stroke-width', 2).style('fill', s.color).style('stroke', 'var(--color-panel)');
  });
  const bis = d3.bisector(function (d) { return d.date; });
  svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.b - m.t).style('fill', 'transparent')
    .on('pointermove', function (e) {
      const px = d3.pointer(e, svg.node())[0];
      const i = Math.max(0, Math.min(data.length - 1, bis.center(data, x.invert(px))));
      const d = data[i];
      cross.style('display', null);
      vline.attr('x1', x(d.date)).attr('x2', x(d.date));
      dots.forEach(function (c, k) { c.attr('cx', x(d.date)).attr('cy', y(d[series[k].key])); });
      tip.show([PR.fmtMonth(d.date), 'Planned value: $' + d.pv + 'M', 'Earned value: $' + d.ev + 'M', 'Actual cost: $' + d.ac + 'M',
        'Schedule index ' + (d.pv ? (d.ev / d.pv).toFixed(2) : '—') + ', cost index ' + (d.ac ? (d.ev / d.ac).toFixed(2) : '—')],
        d3.pointer(e, el)[0], d3.pointer(e, el)[1]);
    })
    .on('pointerleave', function () { cross.style('display', 'none'); tip.hide(); });
  el.replaceChildren(legend, svg.node());
  const tip = PR.makeTip(el);
});
