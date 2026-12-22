"""Capture matching cameras in both playable files at midday and at night."""
import base64
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path('docs/screenshots/canyon')
root.mkdir(exist_ok=True)
version = sys.argv[1]
assert version in ('before','after')
before = version == 'before'
url = 'releases/v3.3-civil-survey.html' if before else 'index.html'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(180000)
    page.add_init_script('window.requestAnimationFrame = cb => 1')
    page.goto('http://127.0.0.1:8000/'+url)
    page.evaluate("document.querySelector('#uiMainAction').click()")
    cameras = {}
    percent = 100
    for name in ['opening','night','trestle','traffic','street','exchange','arcade','crown']:
        if before and name in ('crown','exchange','arcade'):
            continue
        portrait = name in ('opening','night')
        page.set_viewport_size(dict(width=600,height=756) if portrait else dict(width=800,height=600))
        target = 72*100/89 if before and portrait else 100
        if target != percent:
            page.evaluate("n=>localStorage.setItem('metropolis.fov24',n)",target)
            page.reload()
            page.evaluate("document.querySelector('#uiMainAction').click()")
            percent = target
        # Use the same optical settings on both builds, without touching either file.
        if before:
            page.evaluate("""id=>{
              const v=travel15.vistas;
              Object.assign(v.opening,{pitch:.006,yaw:Math.PI-.17});
              v.trestle={...v.opening,x:-6,z:189,f:36,pitch:-.105,yaw:Math.PI-.145};
            }""",name)
        page.evaluate("""id=>{
            if(!travel15.jump(id==='night'?'opening':id)) throw Error(id);
            city20.setTime(id==='night'?'night':'day');
            weather25.set('clear');
        }""",name)
        data = page.evaluate("""() => {
          city20.render();
          return document.querySelector('#view').toDataURL('image/jpeg',.94).split(',')[1];
        }""")
        cameras[name] = page.evaluate('survey33.camera()')
        (root/f'{version}-{name}.jpg').write_bytes(base64.b64decode(data))
        print(name, cameras[name]['vertical'],flush=True)
    (root/f'{version}.json').write_text(json.dumps(cameras,indent=2)+'\n')
    assert not errors,errors
    browser.close()
