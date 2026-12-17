"""Save visitor counts by country from GoatCounter to data/visitors.json.

Run by .github/workflows/visitors.yml once a day. The API key stays in the
GOATCOUNTER_TOKEN repository secret: the page only reads the JSON file, so the
key is never exposed to visitors.

Run it yourself with:  GOATCOUNTER_TOKEN=... python3 scripts/fetch_visitors.py
"""
import datetime as dt
import json
import os
import pathlib
import sys
import urllib.error
import urllib.request

SITE = 'https://hanikim127.goatcounter.com'
SINCE = '2026-12-17'          # the day counting started
OUT = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'visitors.json'


def get(path, **params):
    query = '&'.join(f'{k}={v}' for k, v in params.items())
    req = urllib.request.Request(
        f'{SITE}/api/v0/{path}?{query}',
        headers={'Authorization': 'Bearer ' + os.environ['GOATCOUNTER_TOKEN'],
                 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8', 'replace')[:300]
        # GoatCounter answers 404 while a site has no visits recorded yet; a bad key gives 401 or 403.
        if e.code == 404:
            print(f'{path}: no data yet (404) {body}', file=sys.stderr)
            return {'stats': [], 'more': False}
        print(f'{path}: HTTP {e.code} {body}', file=sys.stderr)
        raise


def main():
    now = dt.datetime.now(dt.timezone.utc).replace(minute=0, second=0, microsecond=0)
    end = (now + dt.timedelta(hours=1)).strftime('%Y-%m-%dT%H:%M:%SZ')
    start = SINCE + 'T00:00:00Z'

    countries, offset = [], 0
    while True:
        page = get('stats/locations', start=start, end=end, limit=100, offset=offset)
        countries += [{'code': s.get('id', ''), 'name': s['name'], 'count': s['count']}
                      for s in page.get('stats', []) if s.get('count')]
        if not page.get('more'):
            break
        offset += 100

    countries.sort(key=lambda c: -c['count'])
    data = {
        'since': SINCE,
        'updated': now.strftime('%Y-%m-%d'),
        'total': sum(c['count'] for c in countries),
        'countries': countries,
    }
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
    print(f"{data['total']} visitors from {len(countries)} countries")


if __name__ == '__main__':
    main()
