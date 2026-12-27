#!/usr/bin/env python3
"""Puts Light Speed into a world. Run: BH_KEY=bhk_... python3 install.py
The key needs write on info, build and plugins. Deploy the server (v6.40 or later) first."""
import json, os, pathlib, urllib.request, urllib.error
BASE = os.environ.get('BH_SERVER', 'https://blockhaven.oryn-admin.workers.dev') + '/api/v1/world'
def call(path='', body=None):
    req = urllib.request.Request(BASE + path, json.dumps(body).encode() if body else None, {'Authorization': 'Bearer ' + os.environ['BH_KEY'], 'Content-Type': 'application/json', 'User-Agent': 'light-speed-installer'})
    try:
        r = json.load(urllib.request.urlopen(req))
    except urllib.error.HTTPError as e:
        raise SystemExit(e.read().decode())
    print(body['action'] if body else path, r.get('msg', 'ok'), r.get('refused') or '')
    return r
colors = ['red', 'orange', 'yellow', 'lime', 'green', 'cyan', 'light blue', 'blue', 'purple', 'magenta']
boxes = [(2 + i % 5 * 7, 3 + i // 5 * 9) for i in range(10)]
call(body={'action': 'build', 'floors': {f'{x + a},{y + b}': colors[i] for i, (x, y) in enumerate(boxes) for a in range(5) for b in range(5)},
           'rooms': [{'name': f'Room {i + 1}', 'x': x, 'y': y, 'w': 5, 'h': 5} for i, (x, y) in enumerate(boxes)]})
call(body={'action': 'settings', 'max': 50})
call(body={'action': 'spawn', 'x': 18, 'y': 9})
call(body={'action': 'plugin_add', 'name': 'Light Speed', 'kind': 'active', 'version': '1.0', 'desc': 'Lobby rooms and racing', 'code': (pathlib.Path(__file__).parent / 'race.js').read_text()})
