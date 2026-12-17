"""Independently query every original coordinate on both playable builds."""
import csv
from pathlib import Path
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

with ZipFile('world/Metropolis-World-Recovery-3.0.zip') as archive:
    rows = list(csv.DictReader(archive.read('engineering/clearance-conflicts.csv').decode().splitlines()))
points = [[float(r[k+'_m']) for k in 'xyz'] for r in rows]
with open('world/clearance.csv') as f:
    results = {r['id']:int(r['after_hits'])>0 for r in csv.DictReader(f)}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    for file in ['releases/v3.2-world-recovery.html','index.html']:
        page = browser.new_page()
        page.set_default_timeout(120000)
        page.add_init_script('window.requestAnimationFrame = cb => 1')
        page.goto('http://127.0.0.1:8000/'+file)
        blocked = page.evaluate('points=>points.map(p=>!civil29.clearBody(...p))',points)
        print(file, sum(blocked),page.evaluate('world32.counts()'),page.evaluate('life30.state().trafficAgents'))
        assert blocked == ([results[r['sample_id']] for r in rows] if file=='index.html' else [True]*500)
        page.close()
    browser.close()
