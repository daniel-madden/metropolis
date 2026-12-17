"""Exercise actual game simulation and compare buffers against the recovered ZIP."""
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import json
from playwright.sync_api import sync_playwright

root = Path('world')
with ZipFile(root/'Metropolis-World-Recovery-3.0.zip') as archive:
    source = json.loads(archive.read('world.json'))
    original = source['geometry']
    for meshes in original.values():
        for record in meshes.values():
            data = archive.read(record['file'])
            assert len(data) == record['count']*80
            assert sha256(data).hexdigest() == record['sha256']
    print('Archive', len(original), sum(r['count'] for m in original.values() for r in m.values()))

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--disable-webgl'])
    page = browser.new_page(viewport=dict(width=800,height=560))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(180000)
    page.add_init_script('window.requestAnimationFrame = cb => 1')
    page.goto('http://127.0.0.1:8000/')
    result = page.evaluate("""async () => {
      document.querySelector('#uiMainAction').click();
      const sim=(s)=>{let r=cityLife.test([s]);return [r.zone,r.ride,r.player.x,r.cityY,r.player.z]};
      const walk=[sim({}),sim({keys:{s:true},n:24}),sim({keys:{w:true},n:24})];
      const rooms=Object.keys(livingWorld.rooms);
      for (const id of rooms) if(!travel15.jump(id)||cityLife.state().zone!==id)throw Error(id);
      travel15.jump('terminal');
      const {x,y,z}=streets26.state().cars[0];
      const drive=[sim({position:[x,z,y],use:true}),sim({keys:{w:true},n:120}),
                   sim({keys:{s:true},n:20}),sim({use:true})];
      travel15.jump('opening');
      const lift=[sim({position:[-4.5,48,civil27.grade(48)],use:true}),sim({n:480})];
      const transfer=[sim({keys:{w:true},n:34}),sim({n:30})];
      for(let i=0;i<70;i++){
        if(cityLife.state().rail.stop===0){transfer.push(sim({use:true}));break}
        sim({n:60});
      }
      if(cityLife.state().ride==='rail'){
        for(let i=0;i<30;i++){
          sim({n:60});
          if(cityLife.state().rail.stop===1){transfer.push(sim({use:true}));break}
        }
      }
      travel15.jump('terminal');
      const rail=[sim({position:[-4.55,44,civil27.grade(44)+8],t:1,use:true})];
      for(let i=0;i<70 && cityLife.state().ride==='rail';i++){
        const sample=sim({n:60});
        if(i===10)rail.push(sample);
        if(cityLife.state().rail.stop===1){rail.push(sim({use:true}));break}
      }
      travel15.jump('opening');
      const start=performance.now();
      city20.render();
      const renderMs=performance.now()-start;
      return {walk,drive,lift,transfer,rail,grades:civil27.audit(),continuity:civil27.railContinuity(),rooms,renderMs,renderer:metropolis.state().renderer,
              air:streets26.airSweep(),manifest:await survey33.manifest()};
    }""")
    assert not errors, errors
    browser.close()
actual = result['manifest']
assert set(actual)==set(original)
changed = [f'{z}/{k}' for z,m in original.items() for k,r in m.items()
           if r['sha256']!=actual[z][k]['sha256']]
print(changed, {k:v for k,v in result.items() if k not in ('manifest','grades')})
(root/'simulation.json').write_text(json.dumps(result,indent=2)+'\n')
assert all(k.startswith('surface/') for k in changed)

assert result['walk'][1][4] > result['walk'][0][4]+1
assert result['drive'][0][1]=='car' and result['drive'][-1][1] is None
assert abs(result['drive'][1][4]-result['drive'][0][4])>1
assert result['air']['pass']

assert result['lift'][0][1]=='lift' and result['lift'][1][3]>21
assert result['rail'][0][1]=='rail' and result['rail'][-1][1] is None and result['rail'][-1][4]==0

assert result['transfer'][2][1]=='rail' and result['transfer'][3][4]==0
assert not result['grades']['roadFailures'] and not result['grades']['adhesionFailures']
