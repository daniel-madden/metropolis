"""Drive production movement and lift controls with fixed simulation steps."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page()
    p.set_default_timeout(120000)
    p.add_init_script('window.requestAnimationFrame = cb => 1')
    errors = []
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto('http://127.0.0.1:8000/')
    p.evaluate("document.querySelector('#uiMainAction').click()")
    p.keyboard.press('Tab')  # world-relative movement
    def move(keys,frames):
        p.evaluate("""([keys,n])=>metropolis.simulate([
          {keys:Object.fromEntries([...keys].map(c=>[c,true])),n},{n:35}
        ])""",[keys,frames])
        pos = p.evaluate('city18.state().position')
        print(keys,frames,[round(v,2) for v in pos],flush=True)
        return pos

    def lift(floor):
        p.evaluate("cityLife.test([{use:true}])")
        p.evaluate("f=>document.querySelector('[data-sky-floor=\"'+f+'\"]').click()",floor)
        return move('',3050)

    move('s',23)
    move('a',209)
    lift(36)
    x,y,z=move('d',152)
    assert abs(y-115.2)<.01 and abs(x+6)<.2
    move('a',152)
    lift(50)
    move('d',114)
    move('w',988)
    move('d',238)
    move('w',434)
    move('d',29)
    lift(100)
    move('a',171)
    move('w',916)
    move('d',67)
    move('w',610)
    lift(176)
    for _ in range(6):
        move('w',14)
        move('wa',16)
    x,y,z=move('w',304)
    assert y==563.2 and z < -165 and abs(x)<1
    strips=p.evaluate('survey33.walkAudit().slice(-15)')
    print(strips)
    assert not any(q['blocked'] or q['unsupported'] for q in strips)
    assert not errors,errors
    browser.close()
