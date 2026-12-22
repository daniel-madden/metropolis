"""Run from repository root with the local HTTP server on port 8000."""
import base64, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(viewport=dict(width=960, height=600))
    errors = []
    page.on('pageerror', lambda e: (errors.append(str(e)), print(e, flush=True)))
    page.set_default_timeout(180000)
    start = time.monotonic()
    # Step rendering explicitly so slow GPU emulation cannot queue extra frames.
    page.add_init_script("window.requestAnimationFrame = cb => {window.nextFrame = cb; return 1}")
    page.goto('http://127.0.0.1:8000/')
    print('Load seconds', time.monotonic()-start, flush=True)
    page.evaluate('nextFrame(performance.now())')
    result = page.evaluate('''() => ({
      walk:survey33.walkAudit(), support:uphill22.walkTest(), counts:world32.counts(), life:life30.state(), surface:survey33.surface(),
      audit:civil29.audit().summary, civil:civil29.state(), conflicts:survey33.conflicts()
    })''')
    print(result['counts'],result['audit'],result['civil'],len(result['conflicts']),flush=True)
    Path('/tmp/survey.json').write_text(json.dumps(result))
    page.evaluate("document.querySelector('#uiMainAction').click()")
    assert page.evaluate('travel15.walkable(0,187.53) && civil29.clearBody(0,320,187.53)')
    views = {}
    for name in ['opening','street','traffic','terminal','gantry','workers','lower','nightfall']:
        if name == 'nightfall':
            page.evaluate("travel15.jump('opening'); city20.setTime('night')")
        elif name == 'lower':
            page.evaluate("cityLife.test([{position:[0,40,-12]}])")
        elif name != 'opening':
            assert page.evaluate('id=>travel15.jump(id)', name)
        data = page.evaluate('''() => {
          city20.render();
          return document.querySelector('#view').toDataURL('image/jpeg',.92).split(',')[1]
        }''')
        views[name] = page.evaluate('survey33.camera()')
        print(name, views[name]['eye'],flush=True)
        Path(f'docs/screenshots/survey/{name}.jpg').write_bytes(base64.b64decode(data))
    Path('world/views.json').write_text(json.dumps(views,indent=2)+'\n')
    page.keyboard.press('m')
    assert page.evaluate("uiDiagnostics.state().uiPage==='atlas' && uiDiagnostics.state().menu")
    assert not errors, errors
    browser.close()
