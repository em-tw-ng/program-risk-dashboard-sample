# Program risk, cost and schedule: portfolio view (sample)

An interactive portfolio dashboard for a set of eight generic programs: milestone slip, cost and schedule performance (earned value), a milestone timeline, requirements coverage, and a drill-down risk matrix. It is one self-contained HTML page: open `index.html` in any browser, no server or network needed.

> **All data is synthetic.** The programs, milestones, risks, costs and requirement counts are random sample data produced by the scripts in `generators/` (seeded, as-of 2026-11-30). Nothing here is real program, client or employer data.

## What it shows

- **Overview:** headline figures, worst milestone slip by program, a schedule-index vs cost-index scatter, and planned vs earned value vs actual cost.
- **Risks and requirements:** requirements coverage by verification stage, a likelihood by impact risk matrix (click a cell to list its risks), a 12-month trend and the top risks.
- **Schedule:** a baseline-to-forecast milestone timeline.
- **Filtering:** pick a program from the dropdown, or click a bar, dot, timeline row or risk row. Every chart and number re-scopes.

Definitions: schedule index = earned value / planned value; cost index = earned value / actual cost (1.00 is on plan). A milestone is *on track* within 5 days of baseline, *at risk* up to 20 days, *late* beyond that. Risk score = likelihood x impact; 15 or more is high severity.

## View it online

Turn on GitHub Pages: **Settings > Pages > Build and deployment > Deploy from a branch > `main` / root**.

## Rebuild

```
python3 generators/gen_sample.py data      # milestones, risks, trend
python3 generators/gen_sample2.py data     # cost and requirements
npm pack d3@7 && tar -xzf d3-7*.tgz package/dist/d3.min.js
python3 build.py package/dist/d3.min.js    # writes index.html
```

`src/shim.js` is a small stand-in for the data and drawing layer the dashboard was first built on, so the chart code in `src/` runs unchanged in a plain page. Charts use d3 v7 (inlined at build time).
