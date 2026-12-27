"""수평선, 시차, 키보드, 터치, 초기화 동작을 로컬 또는 게시된 실습에서 확인한다."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else Path('docs/lab/index.html').resolve().as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome')
    for width, height in [(1400, 980), (390, 844), (320, 635)]:
        mobile = width < 600
        ctx = browser.new_context(viewport={'width': width, 'height': height}, has_touch=mobile, is_mobile=mobile)
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        if url.startswith('file:'):
            ctx.set_offline(True)
        page.goto(url)
        scene = page.locator('#scene')
        def value(key):
            return page.locator('#' + key).text_content()
        assert scene.locator('img').evaluate('img => img.naturalWidth') == 1500
        assert value('depth') == '7.138 m' and value('range') == '7.397 m'
        assert value('pval') == '53.81 px' and value('qval') == '26.90 px'
        assert page.evaluate('document.body.scrollWidth <= innerWidth')
        Path('tmp').mkdir(exist_ok=True)
        page.screenshot(path=f'tmp/lab-{width}.png', full_page=True)
        page.get_by_text('건물 위', exact=True).click()
        assert value('depth') == '—' and value('pval') == '—'
        page.get_by_text('수평선 근처', exact=True).click()
        assert value('depth') == '51.135 m'
        scene.press('ArrowDown')
        assert value('coord') == '(750, 556)'
        rect = scene.bounding_box()
        pos = {'x': rect['width'] * .55, 'y': rect['height'] * .78}
        if mobile:
            scene.tap(position=pos)
        else:
            scene.click(position=pos)
        assert 4.6 < float(value('depth').split()[0]) < 5.1
        page.locator('#base').press('Home')
        assert value('pval') == '0.00 px'
        page.locator('#reset').click()
        assert value('bout') == '0.50 m' and value('coord') == '(600, 680)'
        assert not errors, errors
        print(width, 'OK')
        ctx.close()
    browser.close()
