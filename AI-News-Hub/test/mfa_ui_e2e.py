#!/usr/bin/env python3
"""관리자 TOTP 첫 등록(QR/수동), 미완료 등록 재개/재시작, 기존 verified factor 챌린지, 오류 안내 UI 회귀."""
import json
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, 'public')
ADMIN = {'id': 1, 'handle': 'owner', 'role': 'admin', 'email': 'owner@example.test'}
QR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>'
state = {'login': None, 'verify': None, 'login_error': None, 'mode': 'verified', 'enroll_calls': 0, 'enroll': None}


def dashboard():
    rates = {'viewers': 0, 'suggestions': 0, 'submit_rate': None, 'evidence_rate': None, 'approval_rate': None, 'revisit_rate': None, 'median_fix_hours': None, 'recurrence_rate': None}
    return {'waiting': 0, 'critical': 0, 'oldest': None, 'appeals': 0, 'high_reports': 0, 'published_today': 0, 'approved_today': 0, 'rights_unconfirmed': 0, 'articles': {}, 'top': [], 'metrics': {'points': dict(rates), 'control': dict(rates)}}


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send_json(self, code, obj):
        body = json.dumps(obj).encode('utf-8')
        self.send_response(code)
        self.send_header('content-type', 'application/json; charset=utf-8')
        self.send_header('content-length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, name, content_type):
        with open(os.path.join(PUBLIC, name), 'rb') as f:
            body = f.read()
        self.send_response(200)
        self.send_header('content-type', content_type)
        self.send_header('content-length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split('?')[0]
        if path in ('/', '/login', '/p/admin', '/p/admin/', '/news', '/news/'):
            return self.send_file('index.html', 'text/html; charset=utf-8')
        if path == '/app.js':
            return self.send_file('app.js', 'text/javascript; charset=utf-8')
        if path == '/style.css':
            return self.send_file('style.css', 'text/css; charset=utf-8')
        if path == '/api/types':
            return self.send_json(200, {})
        if path == '/api/me':
            return self.send_json(200, {'handle': 'owner', 'role': 'admin', 'email': 'owner@example.test', 'points': {'pending': 0, 'confirmed': 0}, 'badges': [], 'suggestions': [], 'ledger': [], 'notifications': []})
        if path == '/api/admin/dashboard':
            return self.send_json(200, dashboard())
        return self.send_json(404, {'error': {'code': 'NOT_FOUND', 'message': 'not found'}})

    def do_POST(self):
        path = self.path.split('?')[0]
        raw = self.rfile.read(int(self.headers.get('content-length') or 0))
        body = json.loads(raw or b'{}')
        if path == '/api/auth/login':
            state['login'] = body
            if state.get('login_error'):
                status, code, message = state['login_error']
                return self.send_json(status, {'error': {'code': code, 'message': message}})
            if state['mode'] == 'first':
                return self.send_json(200, {'mfa_required': True, 'mfa_enrolled': False, 'mfa_factors': [], 'mfa_pending_factors': [], 'token': 'aal1-token', 'user': ADMIN})
            if state['mode'] == 'pending':
                return self.send_json(200, {'mfa_required': True, 'mfa_enrolled': False, 'mfa_factors': [], 'mfa_pending_factors': [{'id': 'factor-pending', 'friendly_name': 'AI News Hub Admin'}], 'token': 'aal1-token', 'user': ADMIN})
            return self.send_json(200, {
                'mfa_required': True, 'mfa_enrolled': True,
                'mfa_factors': [{'id': 'factor-a', 'friendly_name': 'Phone A'}, {'id': 'factor-b', 'friendly_name': 'Backup B'}],
                'mfa_pending_factors': [], 'token': 'aal1-token', 'user': ADMIN,
            })
        if path == '/api/auth/mfa/enroll':
            state['enroll_calls'] += 1
            state['enroll'] = body
            return self.send_json(200, {
                'id': 'factor-new', 'friendly_name': 'AI News Hub Admin', 'qr_code': QR_SVG,
                'secret': 'JBSWY3DPEHPK3PXP', 'uri': 'otpauth://totp/AI%20News%20Hub:owner@example.test?secret=JBSWY3DPEHPK3PXP&issuer=AI%20News%20Hub',
            })
        if path == '/api/auth/mfa/verify':
            state['verify'] = body
            if body.get('code') == '123456' and body.get('factor_id') in ('factor-b', 'factor-new', 'factor-pending'):
                return self.send_json(200, {'token': 'aal2-token', 'user': ADMIN})
            return self.send_json(401, {'error': {'code': 'MFA_INVALID', 'message': '인증 코드를 확인해 주세요.'}})
        if path == '/api/auth/logout':
            return self.send_json(200, {'ok': True})
        if path == '/api/admin/points/confirm-due':
            return self.send_json(200, {'confirmed': 0})
        return self.send_json(404, {'error': {'code': 'NOT_FOUND', 'message': 'not found'}})


def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{port}'
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            errors = []
            def new_page():
                page = browser.new_page(viewport={'width': 1280, 'height': 900})
                page.on('pageerror', lambda e: errors.append(str(e)))
                return page
            def login(page):
                page.goto(base + '/login')
                page.fill('[name=email]', 'owner@example.test')
                page.fill('[name=password]', 'local-test-password')
                page.click('button[type=submit]')
            def wait_admin(page):
                page.wait_for_function("location.pathname === '/p/admin' && location.hash === '#dash'", timeout=8000)
                page.wait_for_timeout(400)
                session_user = page.evaluate("JSON.parse(sessionStorage.getItem('u') || 'null')")
                session_token = page.evaluate("sessionStorage.getItem('t')")
                assert session_user and session_user['role'] == 'admin', session_user
                assert session_token == 'aal2-token', session_token

            page = new_page()
            for status, code, message in [
                (502, 'MFA_PROVIDER_ERROR', '2단계 인증 상태를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.'),
                (403, 'MFA_UNSUPPORTED_FACTOR', '지원하지 않는 2단계 인증 수단만 등록되어 있습니다. TOTP 인증 앱을 등록하거나 관리자에게 문의해 주세요.'),
            ]:
                state['login_error'] = (status, code, message)
                login(page)
                page.wait_for_function("m => document.querySelector('.msg')?.textContent.includes(m)", arg=message)
                assert page.locator('[name=code]').count() == 0
                assert page.locator('select[name=factor_id]').count() == 0
            state['login_error'] = None

            state['mode'] = 'verified'; state['verify'] = None
            login(page)
            page.wait_for_selector('select[name=factor_id]')
            assert page.locator('select[name=factor_id] option').count() == 2
            page.select_option('select[name=factor_id]', 'factor-b')
            page.fill('[name=code]', '123456')
            page.click('button[type=submit]')
            wait_admin(page)
            assert state['verify'] == {'code': '123456', 'factor_id': 'factor-b'}, state
            print('PASS MFA UI: existing verified factor selection -> AAL2 session')

            state['mode'] = 'first'; state['verify'] = None; state['enroll_calls'] = 0
            p2 = new_page(); login(p2)
            p2.get_by_role('heading', name='TOTP 첫 등록').wait_for()
            assert p2.locator('[name=code]').count() == 0
            p2.get_by_role('button', name='인증 앱 등록').click()
            p2.wait_for_selector('img.qr')
            assert p2.locator('img.qr').get_attribute('src').startswith('data:image/svg+xml')
            assert 'JBSWY3DPEHPK3PXP' in p2.inner_text('body')
            assert 'otpauth://' in p2.inner_text('body')
            p2.fill('[name=code]', '123456')
            p2.click('button[type=submit]')
            wait_admin(p2)
            assert state['enroll_calls'] == 1
            assert state['verify'] == {'code': '123456', 'factor_id': 'factor-new'}, state
            print('PASS MFA UI: first enrollment QR/manual setup -> code verify -> AAL2')

            state['mode'] = 'pending'; state['verify'] = None; state['enroll_calls'] = 0
            p3 = new_page(); login(p3)
            p3.get_by_role('heading', name='TOTP 등록 미완료').wait_for()
            assert p3.locator('select[name=factor_id]').input_value() == 'factor-pending'
            assert p3.get_by_role('button', name='새로 등록').count() == 1
            p3.fill('[name=code]', '123456')
            p3.click('button[type=submit]')
            wait_admin(p3)
            assert state['verify'] == {'code': '123456', 'factor_id': 'factor-pending'}, state
            print('PASS MFA UI: incomplete enrollment resume with existing pending factor -> AAL2')

            state['mode'] = 'pending'; state['verify'] = None; state['enroll_calls'] = 0
            p4 = new_page(); login(p4)
            p4.get_by_role('heading', name='TOTP 등록 미완료').wait_for()
            p4.get_by_role('button', name='새로 등록').click()
            p4.wait_for_selector('img.qr')
            assert state['enroll_calls'] == 1
            p4.fill('[name=code]', '123456')
            p4.click('button[type=submit]')
            wait_admin(p4)
            assert state['verify'] == {'code': '123456', 'factor_id': 'factor-new'}, state
            print('PASS MFA UI: incomplete enrollment restart -> new QR -> AAL2')

            assert not errors, errors
            for pg in (page, p2, p3, p4):
                assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
            print('PASS MFA UI: no page errors and no horizontal overflow')
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    main()
