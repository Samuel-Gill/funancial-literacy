"""Disposable loopback stack only. Run last with the MFA window closed and no app secret."""
import base64
import hashlib
import hmac
import os
import struct
import time
from playwright.sync_api import sync_playwright, expect

assert os.environ.get('NEXT_PUBLIC_SUPABASE_URL') == 'http://127.0.0.1:54321'
assert os.environ.get('FL_STAGING_PROJECT') == 'local'
assert not os.environ.get('SUPABASE_SECRET_KEY')
with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
    page=browser.new_page()
    page.set_default_timeout(9000)
    def login():
        page.goto('http://127.0.0.1:3000/login')
        page.locator('[name=email]').fill('district_admin@funancial.invalid')
        page.locator('[name=password]').fill('LocalOnly-Funancial-2026!')
        page.get_by_role('button',name='Sign in').click()
        expect(page.locator('h1')).to_have_text('Verify administrator access')
        expect(page.locator('.console')).to_have_count(0)
        page.get_by_role('button',name='Load authenticator options').click()
    login()
    page.get_by_role('button',name='Set up authenticator').click()
    # Never print, store, or capture the factor or code.
    key=page.locator('code.admin-code').inner_text().strip()
    if time.time()%30>26:
        time.sleep(4)
    counter=struct.pack('>Q',int(time.time()/30))
    digest=hmac.new(base64.b32decode(key+'='*(-len(key)%8)),counter,hashlib.sha1).digest()
    offset=digest[-1]&15
    number=(int.from_bytes(digest[offset:offset+4],'big')&0x7fffffff)%1000000
    page.locator('[autocomplete=one-time-code]').fill(f'{number:06d}')
    page.get_by_role('button',name='Verify and continue').click()
    expect(page.locator('.console h1')).to_have_text('Overview')
    page.get_by_role('link',name='+ Create user').click()
    expect(page.get_by_text('Account creation is unavailable')).to_be_visible()
    page.get_by_role('link',name='Users',exact=True).first.click()
    expect(page.locator('.directory-search')).to_be_visible()
    page.get_by_role('button',name='Sign out').click()
    page.wait_for_url('**/login')
    login()
    expect(page.locator('[autocomplete=one-time-code]')).to_be_visible()
    expect(page.locator('code.admin-code')).to_have_count(0)
    print('Required MFA, TOTP enrollment, subsequent challenge and missing secret behavior passed.')
    browser.close()
