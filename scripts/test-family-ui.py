"""v0.4.3 UI integration checks using local HTTP fixtures, NOT a real Auth/database test.
Run after npm run build: CHROMIUM_PATH=/usr/bin/chromium python3 scripts/test-family-ui.py
Default: HTTP rendering checks. Add --browser for optional Playwright/Chromium checks.
Requires Node 22; --browser additionally requires Python Playwright and Chromium. Uses only ports 54329 and 3009 on localhost.
"""
import base64
import json
import os
import shutil
import subprocess
import sys
from html.parser import HTMLParser
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://127.0.0.1:3009'
USER = '10000000-0000-4000-8000-000000000001'
TENANT = '20000000-0000-4000-8000-000000000001'
FIRST = '30000000-0000-4000-8000-000000000001'
SECOND = '30000000-0000-4000-8000-000000000002'
RECIPIENT = '40000000-0000-4000-8000-000000000001'
STUDENT = '50000000-0000-4000-8000-000000000001'
STATE = {'mode': 'normal', 'theme': 'professional', 'large': False}
CALLS = []

def membership(mid, school, role='parent'):
    return {'id': mid, 'tenant_id': TENANT, 'role': role, 'organization_id': mid,
            'organization': school, 'parent': None, 'tenants': {'name': 'Fixture District'},
            'verified': True, 'relaxed_until': None}

def memberships():
    values = [membership(FIRST, 'Demo Elementary School'), membership(SECOND, 'Sam High Achievers School')]
    if STATE['mode'] == 'mixed':
        values.append(membership('30000000-0000-4000-8000-000000000003', 'Teacher classroom', 'teacher'))
    if STATE['mode'] == 'many':
        values += [membership(f'30000000-0000-4000-8000-{i:012}', f'School {i:02}') for i in range(3, 12)]
    return values

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass
    def do_GET(self):
        self.handle_request()
    def do_POST(self):
        self.handle_request()
    def handle_request(self):
        path = urlsplit(self.path).path
        args = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))) or '{}')
        status = 200
        if path == '/auth/v1/user':
            data = {'id': USER, 'aud': 'authenticated', 'role': 'authenticated', 'email': 'fixture@example.invalid'}
        elif path == '/rest/v1/preferences':
            data = {'theme': STATE['theme'], 'large_text': STATE['large'], 'high_contrast': STATE['theme'] == 'contrast', 'reduced_motion': True}
        elif path == '/rest/v1/rpc/my_workspaces':
            data = memberships()
        elif path.startswith('/rest/v1/rpc/'):
            name = path.rsplit('/', 1)[-1]
            CALLS.append((name, args))
            mid = args.get('p_membership')
            if mid not in [m['id'] for m in memberships() if m['role'] == 'parent']:
                status, data = 403, {'code': '42501', 'message': 'fixture access denied'}
            elif STATE['mode'] == 'failure' and mid == FIRST:
                status, data = 503, {'code': 'fixture_unavailable', 'message': 'fixture school unavailable'}
            elif name == 'parent_child_summary':
                data = [] if mid != SECOND else [{'student_membership_id': STUDENT, 'learner_name': 'Fixture Learner', 'grade': 1, 'activities': 7, 'correct_activities': 5}]
            elif name == 'learning_assignment_list':
                data = [] if mid != SECOND or STATE['mode'] == 'no_assignments' else [
                    {'recipient_id': RECIPIENT, 'assignment_id': RECIPIENT, 'student_id': STUDENT,
                     'learner_name': 'Fixture Learner', 'title': 'My First Money Challenge ' + 'LongTitle' * 15,
                     'due_date': '2026-12-22', 'created_at': '2026-12-16', 'round': 2, 'status': 'reviewed', 'item_count': 2}]
            elif name == 'learning_assignment_detail':
                if mid != SECOND or STATE['mode'] == 'revoked':
                    status, data = 403, {'code': '42501', 'message': 'fixture access denied'}
                else:
                    data = {'recipient_id': RECIPIENT, 'student_id': STUDENT, 'learner_name': 'Fixture Learner',
                            'title': 'My First Money Challenge', 'instructions': 'Count each coin.', 'due_date': '2026-12-22',
                            'round': 2, 'status': 'reviewed', 'items': [{'id': 'penny-parade', 'version': 1}, {'id': 'needs', 'version': 1}],
                            'history': [{'round': 1, 'submitted_at': '2026-12-16T12:00:00Z', 'correct_count': 1, 'decision': 'revision_requested', 'feedback': None, 'evidence': None},
                                        {'round': 2, 'submitted_at': '2026-12-17T12:00:00Z', 'correct_count': 2, 'decision': 'reviewed', 'feedback': 'Shared feedback: great progress!', 'evidence': None}]}
            else:
                status, data = 404, {'message': 'Unknown fixture RPC'}
        else:
            status, data = 404, {'message': 'Unknown fixture route'}
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

def b64(value):
    return base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip('=')

server = ThreadingHTTPServer(('127.0.0.1', 54329), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
env = {k: v for k, v in os.environ.items() if not k.startswith(('SUPABASE_', 'NEXT_PUBLIC_SUPABASE_', 'FL_'))}
env.update({'NEXT_PUBLIC_SUPABASE_URL': 'http://127.0.0.1:54329', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY': 'fixture-key-not-for-real-services', 'NEXT_TELEMETRY_DISABLED': '1'})
log = open(ROOT / '.family-ui-test.log', 'w')
app = subprocess.Popen([shutil.which('node'), 'node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3009'], cwd=ROOT, env=env, stdout=log, stderr=log)
try:
    for _ in range(100):
        try:
            urllib.request.urlopen(BASE + '/api/v1/health', timeout=1)
            break
        except OSError:
            if app.poll() is not None:
                raise RuntimeError('Fixture app exited; inspect .family-ui-test.log')
            time.sleep(.1)
    else:
        raise RuntimeError('Fixture app did not start')
    expires = int(time.time()) + 3600
    token = b64({'alg': 'none', 'typ': 'JWT'}) + '.' + b64({'sub': USER, 'exp': expires, 'role': 'authenticated'}) + '.fixture'
    session = {'access_token': token, 'refresh_token': 'fixture-refresh', 'expires_at': expires, 'expires_in': 3600, 'token_type': 'bearer', 'user': {'id': USER}}
    cookie = 'sb-127-auth-token=base64-' + b64(session)
    class Visible(HTMLParser):
        def __init__(self):
            super().__init__()
            self.hidden = 0
            self.parts = []
        def handle_starttag(self, tag, attrs):
            if tag in ('script', 'style'): self.hidden += 1
        def handle_endtag(self, tag):
            if tag in ('script', 'style'): self.hidden -= 1
        def handle_data(self, value):
            if not self.hidden: self.parts.append(value)
    def read(path):
        request = urllib.request.Request(BASE + path, headers={'Cookie': cookie})
        with urllib.request.urlopen(request, timeout=20) as response:
            raw = response.read().decode()
            parser = Visible()
            parser.feed(raw)
            assert response.status == 200
            assert 'no-store' in response.headers['cache-control']
            return response.url, ''.join(parser.parts), raw
    checks = 0
    for path in ['/workspace', '/workspace?switch=1', '/adult?membership=' + FIRST]:
        url, text, raw = read(path)
        assert urlsplit(url).path == '/family', url
        assert 'My family' in text and 'Demo Elementary School' in text and 'Sam High Achievers School' in text
        assert 'Switch workspace' not in text
        assert 'No child is currently linked' in text and '7 activities tried' in text
        checks += 1
    _, text, _ = read('/family?membership=' + SECOND + '&recipient=' + RECIPIENT)
    assert 'Shared feedback: great progress!' in text
    assert 'No feedback has been shared with family for this submission.' in text
    checks += 1
    for query in ['membership=bad&recipient=' + RECIPIENT, 'membership=' + SECOND + '&recipient=bad']:
        before = len([c for c in CALLS if c[0] == 'learning_assignment_detail'])
        _, text, _ = read('/family?' + query)
        assert 'Assignment unavailable' in text
        assert len([c for c in CALLS if c[0] == 'learning_assignment_detail']) == before
        checks += 1
    STATE['mode'] = 'revoked'
    _, text, _ = read('/family?membership=' + SECOND + '&recipient=' + RECIPIENT)
    assert 'Assignment unavailable' in text and 'Shared feedback:' not in text
    checks += 1
    STATE['mode'] = 'failure'
    _, text, _ = read('/family')
    assert 'couldn’t load this school' in text and 'Fixture Learner' in text
    checks += 1
    STATE['mode'] = 'no_assignments'
    _, text, _ = read('/family')
    assert 'No assignments are available' in text
    checks += 1
    STATE['mode'] = 'many'
    _, text, raw = read('/family')
    assert raw.count('class="panel family-school"') == 8 and 'More schools' in text
    _, text, raw = read('/family?offset=8')
    assert raw.count('class="panel family-school"') == 3 and 'Previous schools' in text
    checks += 2
    STATE['mode'] = 'mixed'
    _, text, raw = read('/workspace?switch=1')
    assert 'Choose a workspace' in text and 'My family · 2 school memberships' in text
    assert raw.count('class="workspace-choice secondary"') == 2
    checks += 1
    STATE['mode'] = 'normal'
    print(f'{checks} family HTTP fixture cases passed against the production Next.js server.', flush=True)
    print('Mock responses only: not proof of real Auth, RLS or guardian permissions.', flush=True)
    if '--browser' not in sys.argv:
        sys.exit(0)
    from playwright.sync_api import sync_playwright, expect
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        context = browser.new_context(viewport={'width': 1440, 'height': 950})
        # Unsigned fixture token is accepted only by the mock HTTP server above.
        # This does not validate Supabase authentication or authorization.
        expires = int(time.time()) + 3600
        token = b64({'alg': 'none', 'typ': 'JWT'}) + '.' + b64({'sub': USER, 'exp': expires, 'role': 'authenticated'}) + '.fixture'
        session = {'access_token': token, 'refresh_token': 'fixture-refresh', 'expires_at': expires, 'expires_in': 3600, 'token_type': 'bearer', 'user': {'id': USER}}
        context.add_cookies([{'name': 'sb-127-auth-token', 'value': 'base64-' + b64(session), 'url': BASE}])
        page = context.new_page()
        page.set_default_timeout(6000)
        response = page.goto(BASE + '/workspace')
        page.wait_for_url(BASE + '/family')
        expect(page.get_by_role('heading', name='My family', exact=True)).to_be_visible()
        assert 'no-store' in response.headers['cache-control']
        expect(page.locator('.family-school')).to_have_count(2)
        expect(page.get_by_text('No child is currently linked', exact=False)).to_be_visible()
        expect(page.get_by_text('7 activities tried · 5 correct at least once')).to_be_visible()
        expect(page.get_by_role('link', name='Switch workspace')).to_have_count(0)
        count = 0
        for theme, large in [('professional', False), ('dark', True), ('contrast', True)]:
            STATE.update(theme=theme, large=large)
            page.goto(BASE + '/family')
            for width in [320, 375, 390, 430, 768, 1024, 1440]:
                page.set_viewport_size({'width': width, 'height': 950})
                page.wait_for_timeout(30)
                assert page.evaluate('document.documentElement.scrollWidth') <= width + 1, (width, theme)
                assert page.locator('.family-assignment .button').first.bounding_box()['height'] >= 44
                if width <= 900:
                    page.locator('.menu-toggle').click()
                    expect(page.locator('.workspace-links')).to_be_visible()
                    page.locator('.menu-toggle').click()
                count += 1
        page.get_by_role('link', name='View assignment and feedback').click()
        expect(page.get_by_text('Shared feedback: great progress!')).to_be_visible()
        expect(page.get_by_text('No feedback has been shared with family for this submission.')).to_be_visible()
        for width in [320, 375, 390, 430, 768, 1024, 1440]:
            page.set_viewport_size({'width': width, 'height': 950})
            assert page.evaluate('document.documentElement.scrollWidth') <= width + 1
            count += 1
        for query in ['membership=bad&recipient=' + RECIPIENT, 'membership=' + SECOND + '&recipient=bad']:
            page.goto(BASE + '/family?' + query)
            expect(page.get_by_role('heading', name='Assignment unavailable')).to_be_visible()
        STATE['mode'] = 'revoked'
        page.goto(BASE + '/family?membership=' + SECOND + '&recipient=' + RECIPIENT)
        expect(page.get_by_role('heading', name='Assignment unavailable')).to_be_visible()
        assert 'Shared feedback:' not in page.locator('body').inner_text()
        STATE['mode'] = 'failure'
        page.goto(BASE + '/family')
        expect(page.get_by_role('alert')).to_contain_text('couldn’t load this school')
        expect(page.get_by_text('Fixture Learner', exact=True)).to_be_visible()
        STATE['mode'] = 'no_assignments'
        page.goto(BASE + '/family')
        expect(page.get_by_text('No assignments are available', exact=False)).to_be_visible()
        STATE['mode'] = 'many'
        page.goto(BASE + '/family')
        expect(page.locator('.family-school')).to_have_count(8)
        page.get_by_role('link', name='More schools').click()
        expect(page.locator('.family-school')).to_have_count(3)
        page.get_by_role('link', name='Previous schools').click()
        expect(page.locator('.family-school')).to_have_count(8)
        STATE['mode'] = 'mixed'
        page.goto(BASE + '/workspace?switch=1')
        expect(page.get_by_role('heading', name='Choose a workspace')).to_be_visible()
        expect(page.locator('.workspace-choice')).to_have_count(2)
        expect(page.get_by_text('My family · 2 school memberships')).to_be_visible()
        browser.close()
        print(f'Family UI HTTP fixtures passed: {count} viewport/theme combinations, routing, two schools, shared feedback rendering, unavailable/error/empty states, pagination and grouped mixed-role chooser.')
        print('NOT tested: real Supabase Auth, RLS, teacher sharing, guardian revocation, physical devices or hosted deployment.')
finally:
    app.terminate()
    try:
        app.wait(timeout=10)
    except subprocess.TimeoutExpired:
        app.kill()
        app.wait()
    log.close()
    server.shutdown()
    server.server_close()
