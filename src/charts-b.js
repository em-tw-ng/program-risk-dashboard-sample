dash.draw('timeline', function (el) {
  if (PR.state(el, ['timeline']) !== 'ok') return;
  const rows = dash.data('timeline').data;
  if (!rows.length) { el.textContent = 'No milestones to show.'; return; }
  const all = !PR.scope();
  const W = Math.max(320, el.clientWidth);
  const rowH = 26, top = 44, bottom = 8;
  const lw = Math.min(340, Math.max(120, W * (all ? 0.44 : 0.3))), rw = 108;
  const H = top + rows.length * rowH + bottom;
  const asof = PR.parseDay(PR.ASOF);
  const maxD = d3.max(rows, function (r) { return Math.max(PR.parseDay(r.baseline_date), PR.parseDay(r.forecast_date)); });
  const x = d3.scaleUtc().domain([d3.utcDay.offset(asof, -5), d3.utcDay.offset(maxD, 6)]).range([lw, W - rw]);
  const colorOf = function (s) { return s === 'Late' ? 'var(--cds-chart-status-critical)' : s === 'At risk' ? 'var(--color-warn)' : dash.colors[0]; };
  const legend = document.createElement('div');
  legend.className = 'pr-legend';
  [['On track', dash.colors[0]], ['At risk', 'var(--color-warn)'], ['Late', 'var(--cds-chart-status-critical)']].forEach(function (p) {
    const item = document.createElement('span');
    const chip = document.createElement('i');
    chip.style.background = p[1];
    item.append(chip, document.createTextNode(p[0]));
    legend.appendChild(item);
  });
  const key = document.createElement('span');
  key.textContent = 'Hollow dot: baseline date. Solid dot: forecast date.';
  legend.appendChild(key);
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('viewBox', '0 0 ' + W + ' ' + H).attr('role', 'img')
    .attr('aria-label', 'Timeline of ' + rows.length + ' milestones, each from its baseline date to its forecast date. ' + rows.filter(function (r) { return r.status === 'Late'; }).length + ' are late.');
  const months = x.ticks(d3.utcMonth.every((W - lw - rw) < 520 ? 2 : 1));
  months.forEach(function (t) {
    svg.append('line').attr('x1', x(t)).attr('x2', x(t)).attr('y1', top - 6).attr('y2', H - bottom).style('stroke', 'var(--cds-chart-grid)');
    svg.append('text').attr('x', x(t)).attr('y', top - 12).attr('text-anchor', 'middle').style('fill', 'var(--cds-text-secondary)').style('font-size', '12px')
      .text(t.getUTCMonth() === 0 || t === months[0] ? PR.fmtMY(t) : PR.fmtM(t));
  });
  svg.append('line').attr('x1', x(asof)).attr('x2', x(asof)).attr('y1', top - 6).attr('y2', H - bottom).style('stroke', 'var(--cds-chart-reference)').attr('stroke-dasharray', '4 3');
  svg.append('text').attr('x', x(asof)).attr('y', top - 28).attr('text-anchor', 'start').style('fill', 'var(--cds-text-secondary)').style('font-size', '12px').style('font-style', 'italic').text('Today');
  const maxChars = Math.floor((lw - 10) / 6.4);
  rows.forEach(function (r, i) {
    const cy = top + i * rowH + rowH / 2;
    const b = PR.parseDay(r.baseline_date), f = PR.parseDay(r.forecast_date);
    const col = colorOf(r.status);
    const g = svg.append('g');
    let label = all ? r.program + ' · ' + r.milestone : r.milestone;
    if (label.length > maxChars) label = label.slice(0, maxChars - 1) + '…';
    g.append('text').attr('x', lw - 10).attr('y', cy + 4).attr('text-anchor', 'end').style('fill', 'var(--cds-text-secondary)').style('font-size', '12px').text(label);
    g.append('line').attr('x1', x(b)).attr('x2', x(f)).attr('y1', cy).attr('y2', cy).attr('stroke-width', 4).attr('stroke-linecap', 'round').style('stroke', col);
    g.append('circle').attr('cx', x(b)).attr('cy', cy).attr('r', 4.5).attr('stroke-width', 2).style('fill', 'var(--color-panel)').style('stroke', 'var(--cds-text-secondary)');
    g.append('circle').attr('cx', x(f)).attr('cy', cy).attr('r', 5).attr('stroke-width', 2).style('fill', col).style('stroke', 'var(--color-panel)');
    const v = +r.variance_days;
    g.append('text').attr('x', Math.max(x(b), x(f)) + 12).attr('y', cy + 4).style('fill', 'var(--color-fg)').style('font-size', '12px').style('font-weight', 600)
      .text((v > 0 ? '+' : '') + v + ' d' + (r.status === 'On track' ? '' : ' · ' + r.status));
    g.append('rect').attr('x', 0).attr('y', cy - rowH / 2).attr('width', W).attr('height', rowH).style('fill', 'transparent')
      .each(function () { if (all) PR.clickable(this, r.program); })
      .on('pointermove', function (e) {
        const bb = el.getBoundingClientRect();
        tip.show([r.program + ': ' + r.milestone, 'Baseline: ' + PR.fmtDay(b), 'Forecast: ' + PR.fmtDay(f), 'Slip: ' + v + ' days (' + r.status + ')'], e.clientX - bb.left, e.clientY - bb.top);
      })
      .on('pointerleave', function () { tip.hide(); });
  });
  el.replaceChildren(legend, svg.node());
  const tip = PR.makeTip(el);
});

dash.draw('reqs', function (el) {
  if (PR.state(el, ['reqCoverage']) !== 'ok') return;
  const rows = dash.data('reqCoverage').data;
  if (!rows.length) { el.textContent = 'No requirements to show.'; return; }
  const sc = PR.scope();
  const stages = [
    { key: 'verified', name: 'Verified', color: '#0e3d7e' },
    { key: 'in_test', name: 'In test', color: '#257de0' },
    { key: 'in_design', name: 'In design', color: '#8fbdf3' },
    { key: 'not_started', name: 'Not started', color: 'var(--cds-chart-grid)' }
  ];
  const wrap = document.createElement('div');
  const legend = document.createElement('div');
  legend.className = 'pr-legend';
  stages.forEach(function (s) {
    const item = document.createElement('span');
    const chip = document.createElement('i');
    chip.className = 'box';
    chip.style.background = s.color;
    item.append(chip, document.createTextNode(s.name));
    legend.appendChild(item);
  });
  wrap.appendChild(legend);
  rows.forEach(function (r) {
    const row = document.createElement('div');
    row.className = 'pr-bar-row';
    if (sc && sc !== r.program) row.classList.add('pr-dim');
    if (sc === r.program) row.classList.add('pr-sel');
    const lab = document.createElement('span');
    lab.className = 'pr-bar-label';
    lab.textContent = r.program + ' · ' + r.pctVerified + '% verified';
    const track = document.createElement('span');
    track.className = 'pr-req-track';
    stages.forEach(function (s) {
      if (!+r[s.key]) return;
      const seg = document.createElement('span');
      seg.className = 'pr-seg';
      seg.style.flex = r[s.key] + ' 1 0';
      seg.style.background = s.color;
      track.appendChild(seg);
    });
    row.append(lab, track);
    PR.clickable(row, r.program);
    row.addEventListener('pointermove', function (e) {
      const b = el.getBoundingClientRect();
      tip.show([r.program, r.total + ' requirements', 'Verified: ' + r.verified, 'In test: ' + r.in_test, 'In design: ' + r.in_design, 'Not started: ' + r.not_started], e.clientX - b.left, e.clientY - b.top);
    });
    row.addEventListener('pointerleave', function () { tip.hide(); });
    wrap.appendChild(row);
  });
  el.replaceChildren(wrap);
  const tip = PR.makeTip(el);
});

dash.draw('heat', function (el) {
  if (PR.state(el, ['heat']) !== 'ok') return;
  const rows = dash.data('heat').data;
  if (!rows.length) { el.textContent = 'No risks to show.'; return; }
  const W = Math.max(260, el.clientWidth);
  const left = 44, top = 4, ch = 40, bottom = 44;
  const cw = (W - left) / 5;
  const H = top + ch * 5 + bottom;
  const maxC = d3.max(rows, function (r) { return +r.count; }) || 1;
  const fill = d3.scaleLinear().domain([0, maxC / 2, maxC]).range(['#cce3fd', '#257de0', '#0e3d7e']);
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('viewBox', '0 0 ' + W + ' ' + H).attr('role', 'img')
    .attr('aria-label', 'Risk matrix: open risks by likelihood and impact, 1 to 5. Counts are printed in each cell.');
  const txt = function (px, py, anchor, s) {
    return svg.append('text').attr('x', px).attr('y', py).attr('text-anchor', anchor).style('fill', 'var(--cds-text-secondary)').style('font-size', '12px').text(s);
  };
  rows.forEach(function (r) {
    const px = left + (r.impact - 1) * cw;
    const py = top + (5 - r.likelihood) * ch;
    const c = +r.count;
    const key = r.likelihood + ',' + r.impact;
    const picked = (dash.params().cell || '') === key;
    const choose = function () { dash.setParams({ cell: picked ? '' : key }); };
    svg.append('rect').attr('x', px + 1).attr('y', py + 1).attr('width', cw - 2).attr('height', ch - 2).attr('rx', 4)
      .attr('stroke-width', 3).style('stroke', picked ? 'var(--color-fg)' : 'none')
      .style('cursor', c ? 'pointer' : 'default')
      .style('fill', c ? fill(c) : 'var(--cds-chart-grid)')
      .each(function () {
        if (!c) return;
        this.setAttribute('tabindex', '0');
        this.setAttribute('role', 'button');
        this.setAttribute('aria-label', 'List the ' + c + (c === 1 ? ' risk' : ' risks') + ' at likelihood ' + r.likelihood + ', impact ' + r.impact);
        this.addEventListener('click', choose);
        this.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
      })
      .on('pointermove', function (e) {
        const b = el.getBoundingClientRect();
        tip.show(['Likelihood ' + r.likelihood + ', impact ' + r.impact, c + (c === 1 ? ' open risk' : ' open risks')].concat(c ? ['Click to list them'] : []), e.clientX - b.left, e.clientY - b.top);
      })
      .on('pointerleave', function () { tip.hide(); });
    if (c) {
      svg.append('text').attr('x', px + cw / 2).attr('y', py + ch / 2 + 5).attr('text-anchor', 'middle')
        .style('font-size', '15px').style('font-weight', '600').style('pointer-events', 'none')
        .style('fill', c / maxC > 0.5 ? '#ffffff' : '#1f2430').text(c);
    }
  });
  for (let k = 1; k <= 5; k++) {
    txt(left - 8, top + (5 - k) * ch + ch / 2 + 4, 'end', k);
    txt(left + (k - 1) * cw + cw / 2, top + ch * 5 + 16, 'middle', k);
  }
  txt(left + (W - left) / 2, top + ch * 5 + 36, 'middle', 'Impact: 1 minor to 5 severe');
  svg.append('text').attr('transform', 'rotate(-90 12 ' + (top + ch * 2.5) + ')').attr('x', 12).attr('y', top + ch * 2.5 + 4)
    .attr('text-anchor', 'middle').style('fill', 'var(--cds-text-secondary)').style('font-size', '12px').text('Likelihood');
  el.replaceChildren(svg.node());
  const tip = PR.makeTip(el);
});

dash.draw('trend', function (el) {
  if (PR.state(el, ['trend']) !== 'ok') return;
  const data = dash.data('trend').data.map(function (d) {
    return { date: PR.parseDay(d.month), high: +d.high_risks, flagged: +d.flagged_milestones };
  }).sort(function (a, b) { return a.date - b.date; });
  if (data.length < 2) { el.textContent = 'Not enough history to draw a trend.'; return; }
  const W = Math.max(280, el.clientWidth), H = 250;
  const m = { t: 12, r: 36, b: 30, l: 40 };
  const x = d3.scaleUtc().domain(d3.extent(data, function (d) { return d.date; })).range([m.l, W - m.r]);
  const yMax = d3.max(data, function (d) { return Math.max(d.high, d.flagged); });
  const y = d3.scaleLinear().domain([0, yMax * 1.1]).nice().range([H - m.b, m.t]);
  const series = [
    { key: 'flagged', name: 'Flagged milestones', color: dash.colors[0] },
    { key: 'high', name: 'High-severity risks', color: dash.colors[1] }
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
  const first = data[0], last = data[data.length - 1];
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('viewBox', '0 0 ' + W + ' ' + H).attr('role', 'img')
    .attr('aria-label', 'Line chart by month. Flagged milestones went from ' + first.flagged + ' in ' + PR.fmtMonth(first.date) + ' to ' + last.flagged + ' in ' + PR.fmtMonth(last.date) + '. High-severity risks went from ' + first.high + ' to ' + last.high + '.');
  y.ticks(4).forEach(function (t) {
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(t)).attr('y2', y(t)).style('stroke', 'var(--cds-chart-grid)');
    svg.append('text').attr('x', m.l - 6).attr('y', y(t) + 4).attr('text-anchor', 'end').style('fill', 'var(--cds-text-secondary)').style('font-size', '12px').text(t);
  });
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', H - m.b).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)');
  const step = W < 460 ? 3 : 2;
  let firstTick = true;
  data.forEach(function (d, i) {
    if ((data.length - 1 - i) % step !== 0) return;
    const label = firstTick || d.date.getUTCMonth() === 0 ? PR.fmtMY(d.date) : PR.fmtM(d.date);
    firstTick = false;
    svg.append('text').attr('x', x(d.date)).attr('y', H - m.b + 18).attr('text-anchor', 'middle').style('fill', 'var(--cds-text-secondary)').style('font-size', '12px').text(label);
  });
  series.forEach(function (s) {
    svg.append('path').datum(data).attr('fill', 'none').attr('stroke-width', 2).attr('stroke-linejoin', 'round').style('stroke', s.color)
      .attr('d', d3.line().x(function (d) { return x(d.date); }).y(function (d) { return y(d[s.key]); }));
    svg.append('circle').attr('cx', x(last.date)).attr('cy', y(last[s.key])).attr('r', 4).attr('stroke-width', 2)
      .style('fill', s.color).style('stroke', 'var(--color-panel)');
    svg.append('text').attr('x', x(last.date) + 9).attr('y', y(last[s.key]) + 4).style('fill', 'var(--color-fg)')
      .style('font-size', '12px').style('font-weight', '600').text(last[s.key]);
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
      tip.show([PR.fmtMonth(d.date), 'Flagged milestones: ' + d.flagged, 'High-severity risks: ' + d.high], d3.pointer(e, el)[0], d3.pointer(e, el)[1]);
    })
    .on('pointerleave', function () { cross.style('display', 'none'); tip.hide(); });
  el.replaceChildren(legend, svg.node());
  const tip = PR.makeTip(el);
});

dash.draw('topRisks', function (tbody) {
  const d = dash.data('topRisks');
  if (d.status !== 'ok') { tbody.replaceChildren(); return; }
  const fields = Array.prototype.map.call(tbody.closest('table').querySelectorAll('th'), function (th) { return th.getAttribute('data-field'); });
  const trs = d.data.map(function (r) {
    const tr = document.createElement('tr');
    fields.forEach(function (f) {
      const td = document.createElement('td');
      let v = r[f];
      if (f === 'due_date') { const p = PR.parseDay(v); v = p ? PR.fmtDue(p) : v; }
      else if (f === 'trend') { v = (v === 'Rising' ? '▲ ' : v === 'Falling' ? '▼ ' : '► ') + v; }
      if (f === 'score') td.className = 'pr-num';
      td.textContent = v;
      tr.appendChild(td);
    });
    PR.clickable(tr, r.program);
    return tr;
  });
  tbody.replaceChildren.apply(tbody, trs);
});
