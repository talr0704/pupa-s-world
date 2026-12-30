"""Run against a local static server with Playwright and Chromium."""
import os
from playwright.sync_api import sync_playwright

base = os.environ.get('POPA_BASE_URL', 'http://localhost:4205').rstrip('/')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(is_mobile=True, has_touch=True, reduced_motion='reduce')
    page.set_default_timeout(120000)
    for name in ('game', 'world', 'bakery', 'tailor', 'salon', 'manicure'):
        page.set_viewport_size({'width': 390, 'height': 844})
        page.goto(f'{base}/{name}.html', wait_until='domcontentloaded')
        page.wait_for_function("document.readyState==='complete'&&!window.popaLoading")
        page.wait_for_selector('#rotate-phone:modal')
        page.keyboard.press('Escape')
        assert page.locator('#rotate-phone:modal').is_visible()
        page.set_viewport_size({'width': 844, 'height': 390})
        page.wait_for_selector('#rotate-phone', state='hidden')
        if name == 'game':
            page.locator('.arrival-action').first.click()
            page.locator('.character-options button:enabled').first.click()
            page.wait_for_selector('.arrival-house-map')
        elif name == 'world':
            page.click('#career-board-toggle')
        elif name == 'tailor':
            page.click('#openFabric')
        for width, height in ((844,390), (640,320), (932,430)):
            page.set_viewport_size({'width':width, 'height':height})
            page.wait_for_function('w=>innerWidth===w',arg=width)
            def bounds(selector):
                rect = page.locator(selector).first.bounding_box()
                assert rect and rect['x'] >= -1 and rect['y'] >= -1, (name, selector, rect)
                assert rect['x']+rect['width'] <= width+1 and rect['y']+rect['height'] <= height+1, (name, selector, rect)
                return rect
            if name == 'game':
                bounds('.arrival-house-map')
                bounds('.arrival-realtor p')
            elif name == 'world':
                board = bounds('#career-board-body')
                assert board['x']+board['width'] < bounds('#home-return')['x']
            elif name == 'bakery':
                bounds('#room')
                note = bounds('#note76')
                assert note['x']+note['width'] < bounds('body>header')['x']
            elif name == 'tailor':
                bounds('#studio .book')
                bounds('#closeBook')
        print(name, 'passed')
    browser.close()
