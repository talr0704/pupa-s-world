"""Check first arrival and returning through the public entry path."""
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4173/'
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium')
    for width, height in [(390, 844), (1280, 820)]:
        page = browser.new_page(viewport={'width': width, 'height': height})
        errors = []
        page.on('pageerror', lambda error: errors.append(error.stack))
        resume = url + '?resumePlayer=1'
        for entry in (resume, url):
            page.goto(entry, wait_until='networkidle')
            for step in ('intro', 'character', 'house', 'career'):
                page.locator(f'#arrival-panel[data-step="{step}"] button:visible').first.click()
            page.locator('#arrival-panel').wait_for(state='hidden')
            page.locator('#edit-room').click()
            page.locator('#room-edit-done').click()
            if entry == resume:
                saved = page.evaluate("localStorage.getItem('popaProgressV1')")
                assert saved
        page.goto(url, wait_until='networkidle')
        page.locator('#arrival-panel[data-step="intro"] video').wait_for()
        assert page.evaluate("localStorage.getItem('popaProgressV1')") == saved
        page.goto(resume, wait_until='networkidle')
        page.locator('#loading').wait_for(state='hidden')
        assert page.locator('#arrival-panel').is_hidden()
        assert not errors, errors
        page.close()
        print('PASS fresh entry with existing save and explicit resume', width)
    browser.close()
