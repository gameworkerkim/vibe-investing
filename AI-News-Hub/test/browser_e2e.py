"""실제 Chromium으로 제안부터 승인까지 확인한다. 이미 설치된 Playwright가 필요하다."""
import os, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); shots = sys.argv[1] if len(sys.argv) > 1 else None
env = {**os.environ, 'DB_PATH': os.path.join(tempfile.mkdtemp(), 'e2e.sqlite'), 'PORT': '8791', 'DEV_LOGIN': '1', 'NODE_NO_WARNINGS': '1'}; U = 'http://127.0.0.1:8791/'
subprocess.run(['node', 'src/seed.ts'], cwd=root, env=env, check=True)
if env.get('LOCAL_ADMIN_EMAIL') and env.get('LOCAL_ADMIN_PASSWORD'): subprocess.run(['node', 'src/seed_local.ts'], cwd=root, env=env, check=True)
srv = subprocess.Popen(['node', 'src/server.ts'], cwd=root, env=env)
try:
    for _ in range(50):
        try: urllib.request.urlopen(U, timeout=1); break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(viewport={'width': 1360, 'height': 850}); errs = []; dialogs = []
        g.on('pageerror', lambda e: errs.append(str(e))); g.on('console', lambda m: errs.append(m.text) if m.type == 'error' and '409' not in m.text else None); g.on('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))
        def user(h): g.select_option('#who', h); g.wait_for_function('h=>JSON.parse(sessionStorage.u||"{}").handle===h', arg=h); g.wait_for_timeout(250)
        def go(h): g.goto(U + '#' + h); g.wait_for_timeout(300)
        def shot(n):
            assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'), n + ' 가로 넘침'
            if shots: g.screenshot(path=f'{shots}/{n}.png', full_page=True)
        go('article/1'); assert g.get_by_text('제안하려면 로그인해 주세요').count() == 1
        user('mia'); g.locator('.claim').nth(1).get_by_role('button', name='오류 제안').click(); g.wait_for_timeout(300)
        g.select_option('[name=type]', 'number'); g.fill('[name=text]', '노바라인은 내년 봄 14개 도시에서 첫 월드투어를 연다.'); g.fill('[name=why]', '<img src=x onerror=alert(1)> 공식 일정표에 두 도시가 추가됐습니다.'); g.fill('[name=url]', 'https://official.example.com/tour'); g.check('[name=ack]'); g.click('#send'); g.get_by_text('제안을 접수했습니다.').wait_for(); print('PASS 기여자 제안 제출')
        user('reviewer1'); go('queue'); g.click('#start'); g.get_by_text('중대 제안은 관리자가 결정합니다.').wait_for(); print('PASS 검토자의 중대 제안 결정 차단')
        user('admin1'); go('dash'); g.get_by_text('먼저 볼 것은 중대 제안 1건입니다').wait_for(); shot('mvp-dashboard'); go('queue'); assert g.locator('.card img').count() == 0 and g.get_by_text('<img src=x').count() == 1; print('PASS 스크립트 삽입을 글자로 표시')
        assert g.is_disabled('#approve'); [g.check(f'[name={k}]') for k in ('evidence', 'compare', 'harm')]; g.fill('[name=reason]', '공식 일정표에서 14개 도시를 확인했습니다.'); shot('mvp-review-queue'); g.click('#approve'); g.get_by_text('승인하고 새 버전을 게시했습니다.').wait_for(); print('PASS 확인 항목 선택 후 승인')
        go('article/1'); assert g.locator('.claim del').inner_text() == '12개' and g.locator('.claim ins').inner_text() == '14개'; shot('mvp-article'); print('PASS 기사 수정과 이력 표시')
        go('points'); g.get_by_text('지급 예정').first.wait_for(); assert g.get_by_text('해시 연결').count() == 1; shot('mvp-points-audit'); print('PASS 원장과 감사 로그 표시')
        user('mia'); go('me'); assert g.get_by_text('250P').count() == 1 and g.get_by_text('제안 S-1: 승인').count() == 1; print('PASS 기여자 포인트와 알림'); assert g.locator('.badge.on').inner_text().startswith('첫 정정') and g.locator('.badge').count() == 4; g.wait_for_timeout(200); shot('mvp-me'); print('PASS 업적 배지 표시')
        g.set_viewport_size({'width': 390, 'height': 844}); go('article/1'); shot('mvp-article-mobile'); user('admin1')
        for v in ('me', 'dash', 'queue', 'articles', 'sources', 'reports', 'inquiries', 'audit', 'users'): go(v); shot('m-' + v) if not shots else None; assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'), v
        print('PASS 모바일 화면 가로 넘침 없음')
        g.set_viewport_size({'width': 1360, 'height': 900}); go('sources'); g.get_by_text('예시통신').first.wait_for(); go('reports'); g.get_by_text('신고 목록').wait_for(); go('audit'); assert g.get_by_text('해시 연결').count() == 1; go('users'); g.get_by_role('heading', name='LLM 고객사 문의').wait_for(); go('articles'); g.get_by_role('heading', name='기사 등록').wait_for(); g.get_by_role('heading', name='승인된 수정 되돌림').wait_for(); print('PASS 관리자 화면: 출처, 신고, 감사, 구성원·설정, 기사')
        g.goto(U + 'partners?lang=ko'); g.wait_for_timeout(600); assert g.locator('.claim').count() >= 1 and g.get_by_text('검증 데이터 피드').count() >= 1; assert g.evaluate('document.documentElement.scrollWidth<=innerWidth'); print('PASS LLM 고객사 페이지 샘플 데이터')
        g.click('#lang [data-lang=en]'); assert g.evaluate('document.documentElement.lang') == 'en' and 'Verified data feeds' in g.inner_text('h1'); g.click('#lang [data-lang=zh]'); assert g.evaluate('document.documentElement.lang') == 'zh-CN' and '验证数据源' in g.inner_text('h1'); print('PASS LLM 고객사 페이지 한국어·영어·중국어')
        g.fill('[name=company]', 'Acme LLM'); g.fill('[name=name]', 'Lee'); g.fill('[name=email]', 'lee@acme.example'); g.fill('[name=message]', '8주 실증 문의 테스트입니다.')
        g.click('#submit'); g.get_by_text('已收到咨询').wait_for(); print('PASS LLM 고객사 문의 접수')
        g.set_viewport_size({'width': 390, 'height': 844}); g.wait_for_timeout(300); assert g.evaluate('document.documentElement.scrollWidth<=innerWidth') and g.locator('.mobile-cta').is_visible(); shot('partners-mobile'); g.set_viewport_size({'width': 1360, 'height': 900}); shot('partners-desktop'); print('PASS LLM 고객사 페이지 모바일')
        go('inquiries'); g.get_by_role('heading', name='LLM 문의').wait_for(); g.get_by_text('Acme LLM').first.wait_for(); assert g.locator('a[href="mailto:lee@acme.example"]').count() == 1; shot('admin-inquiries')
        assert g.get_by_role('button', name='상태 저장').first.is_disabled(), '바뀐 것이 없으면 저장 단추가 잠겨야 함'
        g.select_option('select[name=status]', 'contacted'); assert g.get_by_role('button', name='상태 저장').first.is_enabled(); g.fill('input[name=note]', '회신 준비'); g.get_by_role('button', name='상태 저장').click(); g.get_by_text('상태를 "연락됨"(으)로 저장했습니다.').wait_for(); g.wait_for_timeout(300)
        assert g.locator('select[name=status]').first.input_value() == 'contacted'
        go('audit'); g.get_by_text('partner.inquiry.status').first.wait_for(); print('PASS 관리자 LLM 문의 조회·상태 처리·감사 기록')
        email, pw = os.environ.get('LOCAL_ADMIN_EMAIL'), os.environ.get('LOCAL_ADMIN_PASSWORD')
        if email and pw:
            g.set_viewport_size({'width': 1360, 'height': 900}); g.evaluate('sessionStorage.clear()'); g.goto(U + '#login'); g.wait_for_timeout(400)
            g.fill('[name=email]', email); g.fill('[name=password]', pw); g.click('button[type=submit]'); g.wait_for_selector('text=뉴스 허브 관리자'); g.wait_for_timeout(400)
            assert g.evaluate('location.hash') == '#dash'; shot('local-email-login'); print('PASS 로컬 이메일 로그인')
            g.get_by_role('button', name='로그아웃').first.click(); g.wait_for_timeout(500); assert g.evaluate('location.hash') == '#list'; print('PASS 로그아웃')
        else: print('SKIP 로컬 이메일 로그인 (LOCAL_ADMIN_EMAIL/LOCAL_ADMIN_PASSWORD 없음)')
        assert not errs and not dialogs, (errs, dialogs); print('PASS 화면 오류 없음'); b.close()
finally: srv.terminate(); srv.wait()
