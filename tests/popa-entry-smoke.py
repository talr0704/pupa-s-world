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
        page.goto(url, wait_until='networkidle')
        panel = page.locator('#arrival-panel')
        for step in ('intro', 'character', 'house', 'career'):
            page.locator(f'#arrival-panel[data-step="{step}"] button:visible').first.click()
        panel.wait_for(state='hidden')
        for visit in range(2):
            if visit:
                page.goto(url, wait_until='networkidle')
                page.locator('#loading').wait_for(state='hidden')
                assert panel.is_hidden(), 'Returning player was sent back to setup'
            page.locator('#edit-room').click()
            page.locator('#room-edit-done').click()
            assert not errors, errors
        page.close()
        print('PASS first arrival and return', width)
    browser.close()
