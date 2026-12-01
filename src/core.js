const LATE_DAYS = 20;
const ON_TRACK_DAYS = 5;
const HIGH_SCORE = 15;
const MED_SCORE = 8;

window.PR = {
  LATE_DAYS: LATE_DAYS,
  ON_TRACK_DAYS: ON_TRACK_DAYS,
  HIGH_SCORE: HIGH_SCORE,
  MED_SCORE: MED_SCORE,
  ASOF: '2026-11-30',
  parseDay: d3.utcParse('%Y-%m-%d'),
  fmtMonth: d3.utcFormat('%B %Y'),
  fmtM: d3.utcFormat('%b'),
  fmtMY: d3.utcFormat('%b %Y'),
  fmtDue: d3.utcFormat('%b %-d'),
  fmtDay: d3.utcFormat('%b %-d, %Y'),
  scope: function () { return dash.params().program || ''; },
  pick: function (name) { dash.setParams({ program: window.PR.scope() === name ? '' : name }); },
  state: function (el, ids) {
    const ds = ids.map(function (i) { return dash.data(i); });
    if (ds.some(function (d) { return d.status === 'error' || d.status === 'missing'; })) {
      el.textContent = 'This part could not load.';
      return 'error';
    }
    return 'ok';
  },
  makeTip: function (host) {
    const tip = document.createElement('div');
    tip.className = 'pr-tip';
    host.appendChild(tip);
    return {
      show: function (lines, x, y) {
        tip.replaceChildren.apply(tip, lines.map(function (t, i) {
          const d = document.createElement('div');
          d.textContent = t;
          if (i === 0) d.className = 'pr-tip-h';
          return d;
        }));
        tip.style.display = 'block';
        const w = tip.offsetWidth;
        const h = tip.offsetHeight;
        tip.style.left = Math.max(0, Math.min(host.clientWidth - w, x + 12)) + 'px';
        tip.style.top = (y - h - 8 < 0 ? y + 14 : y - h - 8) + 'px';
      },
      hide: function () { tip.style.display = 'none'; }
    };
  },
  clickable: function (node, name) {
    node.classList.add('pr-click');
    node.setAttribute('tabindex', '0');
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', 'Filter to ' + name);
    node.addEventListener('click', function () { window.PR.pick(name); });
    node.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.PR.pick(name); }
    });
  }
};

dash.calc('programs', {
  inputs: ['milestones'],
  fn: (milestones) => Array.from(new Set(milestones.map((m) => m.program))).sort().map((p) => ({ program: p }))
});

dash.calc('kpis', {
  inputs: ['milestones', 'risks', 'trend', 'evm'],
  fn: (milestones, risks, trend, evm) => {
    const p = dash.params().program || '';
    const ms = p ? milestones.filter((m) => m.program === p) : milestones;
    const rs = p ? risks.filter((r) => r.program === p) : risks;
    const ev = p ? evm.filter((r) => r.program === p) : evm;
    const total = ms.length;
    const onTrack = ms.filter((m) => m.status === 'On track').length;
    const flaggedRows = ms.filter((m) => m.status !== 'On track');
    const flagged = flaggedRows.length;
    const avgSlip = flagged ? Math.round(d3.mean(flaggedRows, (m) => +m.variance_days)) : 0;
    const programs = new Set(ms.map((m) => m.program));
    const lateProgs = new Set(ms.filter((m) => m.status === 'Late').map((m) => m.program));
    const high = rs.filter((r) => r.severity === 'High').length;
    const t = trend.slice().sort((a, b) => (a.month < b.month ? -1 : 1));
    const prev = t.length > 1 ? t[t.length - 2] : null;
    const lastMonth = d3.max(ev, (r) => r.month);
    const last = ev.filter((r) => r.month === lastMonth);
    const pv = d3.sum(last, (r) => +r.pv);
    const earned = d3.sum(last, (r) => +r.ev);
    const ac = d3.sum(last, (r) => +r.ac);
    return [{
      scope: p || 'All programs',
      total: total,
      onTrackPct: total ? Math.round((100 * onTrack) / total) : 0,
      flagged: flagged,
      avgSlip: avgSlip,
      programCount: programs.size,
      programsLate: lateProgs.size,
      highRisks: high,
      highRisksChange: p || !prev ? null : high - prev.high_risks,
      flaggedChange: p || !prev ? null : flagged - prev.flagged_milestones,
      spi: pv ? Math.round((earned / pv) * 100) / 100 : null,
      cpi: ac ? Math.round((earned / ac) * 100) / 100 : null
    }];
  }
});

dash.calc('programSlip', {
  inputs: ['milestones'],
  fn: (milestones) => {
    const order = { 'On track': 0, 'At risk': 1, 'Late': 2 };
    return d3.groups(milestones, (m) => m.program).map((g) => {
      const ms = g[1];
      return {
        program: g[0],
        worstSlip: d3.max(ms, (m) => +m.variance_days),
        flagged: ms.filter((m) => m.status !== 'On track').length,
        milestones: ms.length,
        status: ms.reduce((a, m) => (order[m.status] > order[a] ? m.status : a), 'On track')
      };
    }).sort((a, b) => b.worstSlip - a.worstSlip);
  }
});

dash.calc('perf', {
  inputs: ['evm'],
  fn: (evm) => {
    const lastMonth = d3.max(evm, (r) => r.month);
    return evm.filter((r) => r.month === lastMonth).map((r) => ({
      program: r.program,
      bac: +r.bac,
      pv: +r.pv,
      ev: +r.ev,
      ac: +r.ac,
      spi: Math.round((+r.ev / +r.pv) * 100) / 100,
      cpi: Math.round((+r.ev / +r.ac) * 100) / 100
    }));
  }
});

dash.calc('evmSeries', {
  inputs: ['evm'],
  fn: (evm) => {
    const p = dash.params().program || '';
    const rows = p ? evm.filter((r) => r.program === p) : evm;
    return d3.groups(rows, (r) => r.month).map((g) => ({
      month: g[0],
      pv: Math.round(d3.sum(g[1], (r) => +r.pv) * 10) / 10,
      ev: Math.round(d3.sum(g[1], (r) => +r.ev) * 10) / 10,
      ac: Math.round(d3.sum(g[1], (r) => +r.ac) * 10) / 10
    })).sort((a, b) => (a.month < b.month ? -1 : 1));
  }
});

dash.calc('timeline', {
  inputs: ['milestones'],
  fn: (milestones) => {
    const p = dash.params().program || '';
    if (p) return milestones.filter((m) => m.program === p).sort((a, b) => (a.baseline_date < b.baseline_date ? -1 : 1));
    return milestones.filter((m) => m.status !== 'On track').sort((a, b) => (+b.variance_days - +a.variance_days)).slice(0, 14);
  }
});

dash.calc('reqCoverage', {
  inputs: ['reqs'],
  fn: (reqs) => reqs.map((r) => ({
    program: r.program,
    total: +r.total,
    verified: +r.verified,
    in_test: +r.in_test,
    in_design: +r.in_design,
    not_started: +r.not_started,
    pctVerified: Math.round((100 * +r.verified) / +r.total)
  })).sort((a, b) => b.pctVerified - a.pctVerified)
});

dash.calc('heat', {
  inputs: ['risks'],
  fn: (risks) => {
    const p = dash.params().program || '';
    const rs = p ? risks.filter((r) => r.program === p) : risks;
    const rows = [];
    for (let l = 5; l >= 1; l--) {
      for (let i = 1; i <= 5; i++) {
        rows.push({ likelihood: l, impact: i, count: rs.filter((r) => +r.likelihood === l && +r.impact === i).length });
      }
    }
    return rows;
  }
});

dash.calc('topRisks', {
  inputs: ['risks'],
  fn: (risks) => {
    const p = dash.params().program || '';
    const rs = p ? risks.filter((r) => r.program === p) : risks;
    return rs.slice().sort((a, b) => (b.score - a.score) || (a.due_date < b.due_date ? -1 : 1)).slice(0, 8);
  }
});
