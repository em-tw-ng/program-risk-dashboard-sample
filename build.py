"""Assemble index.html from src/ and data/ (d3 is inlined so the page works offline).

Usage:  npm pack d3@7 && tar -xzf d3-7*.tgz package/dist/d3.min.js
        python3 build.py package/dist/d3.min.js
"""
import json, pathlib, sys

root = pathlib.Path(__file__).parent
src, data = root / 'src', root / 'data'
d3 = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'd3.min.js').read_text()

store = {n: json.load(open(data / f'{n}.json'))['rows'] for n in ['milestones', 'risks', 'trend', 'evm', 'reqs']}
payload = json.dumps(store, separators=(',', ':')).replace('</', '<\\/')

def iife(name):
    return '(function(){\n' + (src / name).read_text() + '\n})();'

scripts = '\n'.join(iife(n) for n in ['core.js', 'charts-a.js', 'charts-b.js', 'drill.js', 'tabs.js'])
html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Program risk, cost and schedule: portfolio view (sample)</title>
<meta name="description" content="Illustrative dashboard built on synthetic sample data. Not real program data.">
<style>
{(src / 'style.css').read_text()}
</style>
</head>
<body>
{(src / 'body.html').read_text()}
<script type="application/json" id="sample-data">{payload}</script>
<script>
{d3}
</script>
<script>
{(src / 'shim.js').read_text()}
</script>
<script>
{scripts}
dash.start();
</script>
</body>
</html>
"""
(root / 'index.html').write_text(html)
print('wrote index.html', len(html), 'bytes')
