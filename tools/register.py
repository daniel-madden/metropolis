"""Join the unchanged historical sample IDs to the current browser audit."""
from pathlib import Path
from zipfile import ZipFile
import csv
import json

root = Path('world')
with ZipFile(root/'Metropolis-World-Recovery-3.0.zip') as archive:
    source = json.loads(archive.read('world.json'))
    rows = list(csv.DictReader(archive.read('engineering/clearance-conflicts.csv').decode().splitlines()))
audit = json.loads(Path('/tmp/survey.json').read_text())
def key(values):
    return tuple(round(float(v),6) for v in values)

remaining = {(p['kind'],key(p[k] for k in 'xyz')):p for p in audit['conflicts']}
seen = {}
points = {}
with (root/'clearance.csv').open('w') as out:
    writer = csv.writer(out,lineterminator='\n')
    writer.writerow(['id','kind','x','y','z','same_position_as','first_obstacle_group','before_hits','after_hits'])
    for row in rows:
        name,kind = row['sample_id'],row['surface_kind']
        xyz = key(row[k+'_m'] for k in 'xyz')
        current = remaining.get((kind,xyz))
        height = round(float(row['first_obstacle_height']),2)
        group = ('lamp' if height==3.8 and row['first_obstacle_kind']=='cyl' else
                 'tread' if height==.36 and kind in ('stair','station') else
                 'slab' if height==.48 else 'unclassified')
        writer.writerow([name,kind,*xyz,seen.get(xyz,''),group,row['obstacle_count'],
                         len(current['hits']) if current else 0])
        seen.setdefault(xyz,name)
        points[xyz] = bool(current)
assert len(rows)==500 and len(audit['conflicts'])==sum(points[key(row[k+'_m'] for k in 'xyz')] for row in rows)
assert all(xyz in seen for _,xyz in remaining)
print(len(points),sum(points.values()),sum(v['tested'] for v in audit['audit'].values()))
(root/'audit.json').write_text(json.dumps(audit,separators=(',',':'))+'\n')
catalog = [dict(id=f'R{i:02}',topic=t,attribution=a,url=u,inherited_note=n,
                verification='Inherited from world.json. External content and rights unverified.')
           for i,(t,a,u,n) in enumerate(source['refs'],1)]
(root/'references.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')

roads = source['radialPlan23']['segments']
plan = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="-850 -1100 1700 1660">',
        '<rect x="-850" y="-1100" width="1700" height="1660" fill="#111f29"/>',
        '<g fill="#f4ebd6" font-family="Georgia"><text x="-790" y="-1025" font-size="44">METROPOLIS   /   3.3   •   Public clearance</text>',
        '<text x="-790" y="-975" font-size="25">All elevations projected   ·   1 unit = 1 m   ·   +Z down</text></g>']
for i,q in enumerate(roads):
    x,z = q['a']
    a,b = q['b']
    plan.append(f'<path id="road-{i}" d="M{x:.2f},{z:.2f} L{a:.2f},{b:.2f}" stroke="#52616b" stroke-width="{q["w"]}"/>')
for i,pts in enumerate(source['freeway26']):
    line = ' '.join(f'{x:.2f},{z:.2f}' for x,y,z in pts)
    plan.append(f'<polyline id="ramp-{i}" points="{line}" fill="none" stroke="#d5b486" stroke-width="4"/>')
for (x,y,z),blocked in sorted(points.items(),key=lambda item:item[1]):
    color = '#ff7960' if blocked else '#5de3bc'
    plan.append(f'<circle cx="{x}" cy="{z}" r="4" fill="{color}"><title>{seen[x,y,z]} at {y} m</title></circle>')
plan.extend(['<g font-family="sans-serif" font-size="27"><text x="-780" y="505" fill="#5de3bc">● Cleared</text><text x="-540" y="505" fill="#ff7960">● Still blocked</text><text x="-230" y="505" fill="#d5b486">Elevated routes</text></g>',
             '<path stroke="white" stroke-width="4" d="M600 505h100"/><text x="600" y="490" fill="white" font-size="24">100 m</text></svg>'])
(root/'clearance.svg').write_text('\n'.join(plan)+'\n')
print([ (min(q['a'][i] for q in roads),max(q['a'][i] for q in roads)) for i in [0,1]])
