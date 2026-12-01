#!/usr/bin/env python3
"""Pull the JSON blocks out of ChatGPT's world drafts into server/data/.

chatgpt/world/*.txt stay exactly as ChatGPT wrote them; this copies the
BEGIN_JSON..END_JSON block of each into a plain .json the server loads,
and checks the gate graph on the way.
Run: python3 tools/world.py
"""
import json, os, sys, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = {'world.json': 'chatgpt/world/world-layout-draft2.txt',
       'quest_first_warp.json': 'chatgpt/world/first-quest.txt',
       'contracts_rest.json': 'chatgpt/world/contracts-rest.txt'}


def block(path):
    t = open(os.path.join(ROOT, path), encoding='utf-8').read()
    return json.loads(t[t.index('BEGIN_JSON') + 10:t.index('END_JSON')])


def check(world, quest):
    places, links, bad = {}, collections.defaultdict(set), []
    for s in world['systems']:
        for p in s['places']:
            if p['id'] in places:
                bad.append('duplicate place ' + p['id'])
            places[p['id']] = (s['id'], p)
    for pid, (sid, p) in places.items():
        if p['kind'] != 'gate':
            continue
        c = p['contents']
        d = c.get('destination_place')
        if d not in places:
            bad.append(f'{pid}: gate to missing {d}')
            continue
        if places[d][0] != c.get('destination_system'):
            bad.append(f'{pid}: gate system mismatch')
        if places[d][1]['contents'].get('destination_place') != pid:
            bad.append(f'{pid}: gate not reciprocal')
        links[sid].add(places[d][0])
    start = world['start']
    seen, todo = {start['system']}, [start['system']]
    while todo:
        for v in links[todo.pop()]:
            if v not in seen:
                seen.add(v)
                todo.append(v)
    if len(seen) != len(world['systems']):
        bad.append('systems unreachable from start: ' +
                   ', '.join(s['id'] for s in world['systems'] if s['id'] not in seen))
    if start['place'] not in places:
        bad.append('start place missing')
    if quest['start_place'] not in places:
        bad.append('quest start place missing')
    for st in quest['steps']:
        o = st['objective']
        if o['kind'] == 'warp_arrival' and o['target'] not in places:
            bad.append('quest warp target missing ' + o['target'])
    return places, bad


def main():
    world, quest = block(SRC['world.json']), block(SRC['quest_first_warp.json'])
    places, bad = check(world, quest)
    contracts = block(SRC['contracts_rest.json'])
    for c in contracts['contracts']:
        if c['objective']['place'] not in places:
            bad.append('contract place missing ' + c['id'])
    if bad:
        print('BAD world data:\n  ' + '\n  '.join(bad))
        sys.exit(1)
    out = os.path.join(ROOT, 'server', 'data')
    os.makedirs(out, exist_ok=True)
    for name, data in (('world.json', world), ('quest_first_warp.json', quest), ('contracts_rest.json', contracts)):
        with open(os.path.join(out, name), 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
            f.write('\n')
    print(f'world ok: {len(world["systems"])} systems, {len(places)} places -> server/data/')


if __name__ == '__main__':
    main()
