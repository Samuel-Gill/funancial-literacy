"""Authenticated acceptance on a disposable LOCAL stack with a private file-based SMTP sink.
Run in the project root. No hosted URLs, printed secrets or live email delivery.
"""
import json
import os
import re
import secrets
import time
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright, expect

base = 'http://127.0.0.1:3000'
assert os.environ.get('NEXT_PUBLIC_SUPABASE_URL') == 'http://127.0.0.1:54321'
assert os.environ.get('FL_STUDENT_DOMAIN') == 'test.funancial.invalid'
assert os.environ.get('FL_STAGING_PROJECT') == 'local'
mail = Path(os.environ['FL_TEST_MAIL_DIR'])
assert mail.is_dir()
tag = secrets.token_hex(3)
school, classroom = 'Juniper School ' + tag, 'Orchard ' + tag
credentials = {}
sizes = [320,375,390,430,768,1024,1440]
checks = 0
screens = os.environ.get('FL_TEST_SCREENS')
def text(value):
    return page.get_by_text(value,exact=True).first
def link(label):
    page.get_by_role('link',name=label,exact=True).first.click()
def field(name,scope=None):
    return (scope or page).locator('[name="'+name+'"]').first
def press(name,scope=None):
    (scope or page).get_by_role('button',name=name,exact=True).first.click()
def layouts(section):
    global checks
    previous=page.viewport_size
    for w in sizes:
        page.set_viewport_size({'width':w,'height':950})
        page.wait_for_timeout(55)
        extent=page.evaluate("""() => [document.documentElement.scrollWidth, ...Array.from(document.querySelectorAll('.table-scroll')).map(t=>t.scrollWidth-t.clientWidth)]""")
        assert extent[0] <= w+1 and all(n<=1 for n in extent[1:]),(section,w,extent)
        short=page.evaluate("""() => [...document.querySelectorAll('button,.button,select,input:not([type=hidden],[type=checkbox],[type=radio])')].filter(x=>x.getClientRects().length&&x.getBoundingClientRect().height<43.9).map(x=>x.tagName)""")
        assert not short,(section,w,short)
        checks+=1
        if screens and w in [375,1440]:
            page.screenshot(path=str(Path(screens)/(section+str(w)+'.png')))
    page.set_viewport_size(previous)
def navigate(label):
    if page.locator('.rail-mobile').is_visible() and not page.locator('#admin-links').is_visible():
        page.locator('.rail-mobile').click()
    page.locator('#admin-links').get_by_role('link',name=label,exact=True).click()
    expect(page.locator('.console h1')).to_have_text(label)
def pick(name,start,scope=None):
    select=field(name,scope)
    option=select.locator('option').filter(has_text=re.compile('^'+re.escape(start))).first
    option.wait_for(state='attached')
    select.select_option(label=option.inner_text())
def confirm(name,cancel=False):
    form=page.locator('form').filter(has=page.get_by_role('button',name=name,exact=True)).first
    form.locator('input[name=confirmed]').check()
    press(name,form)
    dialog=page.get_by_role('dialog')
    expect(dialog).to_be_visible()
    if cancel:
        page.keyboard.press('Escape')
        expect(dialog).not_to_be_visible()
        expect(form.get_by_role('button',name=name,exact=True)).to_be_focused()
        press(name,form)
    press(name,dialog)
def login(role,path):
    address,pw=credentials.get(role,(role+'@funancial.invalid','LocalOnly-Funancial-2026!'))
    page.goto(base+'/login')
    field('email').fill(address)
    field('password').fill(pw)
    press('Sign in')
    if path=='workspace':
        page.wait_for_url(base+'/workspace')
        expect(text('Choose a workspace')).to_be_visible()
        return
    page.wait_for_url(base+'/family' if path=='family' else '**/'+path+'?membership=*')
    expect(page.locator('.identity')).to_be_visible()
    if path=='admin':
        expect(page.locator('.staging-alert')).to_be_visible()
        expect(page.locator('.console h1')).to_be_visible()
    print('Signed in directly as',role,flush=True)
def logout():
    if page.locator('.menu-toggle').is_visible() and not page.locator('.workspace-links').is_visible():
        page.locator('.menu-toggle').click()
    press('Sign out')
    page.wait_for_url(base+'/login')
def activate(role,username,address):
    # Separate context represents the mailbox owner, never the administrator's browser.
    for _ in range(50):
        if (mail/address).exists():break
        time.sleep(.1)
    code=re.search(r'code (\d{6,10})',(mail/address).read_text()).group(1)
    pw=secrets.token_hex(14)+'aZ!6'
    owner=browser.new_page()
    owner.goto(base+'/login/activate')
    for key,val in [('email',username),('token',code),('password',pw),('repeat',pw)]:
        field(key,owner).fill(val)
    press('Set password',owner)
    owner.wait_for_url('**/login?state=activated',timeout=9000)
    owner.close()
    credentials[role]=(username,pw)
def create(role,label,name,grade=None):
    username=role+tag
    address=username+'@test.funancial.invalid'
    link('+ Create user')
    field('name').fill(name)
    pick('role',label)
    pick('school',school)
    if role in ['teacher','student']:pick('organization',classroom)
    if grade:
        field('grade').select_option(str(grade))
        field('term').fill('2026–27')
        layouts('student-create')
    field('email').fill(username if grade else address)
    confirm('Create account',role=='school')
    expect(page.locator('.console h1')).to_have_text('User details',timeout=10000)
    expect(text(name)).to_be_visible()
    expect(page.get_by_role('status').filter(has_text='The email service accepted the code request. Delivery is unconfirmed.')).to_be_visible()
    activate(role,username if grade else address,address)
    print('Created and activated',role,flush=True)
def correct():
    expect(page.locator('.console h1')).to_have_text('User details')
    before=parse_qs(urlsplit(page.url).query)['target']
    expect(text('5')).to_be_visible()
    layouts('details')
    field('name').fill('River Learner')
    field('grade').select_option('1')
    field('term').fill('Autumn 2026')
    field('reason').fill('Correct original placement')
    confirm('Save corrections',True)
    expect(text('Changes saved.')).to_be_visible()
    expect(text('River Learner')).to_be_visible()
    assert parse_qs(urlsplit(page.url).query)['target']==before
    expect(text('Autumn 2026')).to_be_visible()
    expect(text('Review changes')).to_be_visible()
    print('Corrected Grade 5 to Grade 1 with same membership',flush=True)
def assign():
    link('My students')
    field('q').fill('River')
    press('Search')
    link('River Learner')
    link('Assign practice')
    field('title').fill('First coin challenge')
    field('instructions').fill('Count each coin.')
    field('due').fill((date.today()+timedelta(days=7)).isoformat())
    page.locator('[name=items][value=penny-parade]').check()
    page.locator('[name=items][value=needs]').check()
    layouts('assignment')
    press('Assign 2 activities')
    expect(text('Assignment saved.')).to_be_visible()
def practice():
    items=json.loads(Path('src/content/grade1-practice-v1.json').read_text())
    lessons=json.loads(Path('src/content/grade1-lessons-v1.json').read_text())['lessons']
    assert len(items)==42 and sum(len(x['activity_ids']) for x in lessons)==42
    membership=parse_qs(urlsplit(page.url).query)['membership'][0]
    for lesson in lessons:
        for item_id in lesson['activity_ids']:
            item=next(x for x in items if x['id']==item_id)
            page.goto(base+'/student/practice?membership='+membership+'&lesson='+lesson['id']+'&item='+item['id'])
            expect(page.locator('article.practice h1')).to_have_text(item['title'])
            interaction=item.get('interaction',{'type':'choice'})
            if interaction['type']=='choice':
                page.get_by_role('radio',name=item['answer'],exact=True).check()
            elif interaction['type']=='number':
                field('answer').fill(item['answer'])
            else:
                for token in range(int(item['answer'])):
                    page.get_by_label(interaction['token_label']+' '+str(token+1),exact=True).check()
            press('Check my answer')
            expect(text('Great thinking!')).to_be_visible()
    page.goto(base+'/student?membership='+membership)
    expect(page.locator('.map-stop')).to_have_count(5)
    expect(page.locator('.progress-row strong')).to_have_text('100%')
    print('All 42 activities in five workbook lessons saved through the browser.',flush=True)

def offline():
    manifest=page.request.get(base+'/manifest.webmanifest').json()
    assert manifest['name']=='Funancial Literacy'
    for icon in manifest['icons']:
        assert page.request.get(base+icon['src']).ok
    assert page.request.get(base+'/brand/favicon-32.png').ok
    assert page.request.get(base+'/api/v1/health').json()['version']=='0.5.0'
    page.evaluate('navigator.serviceWorker.ready.then(() => true)')
    cached=page.evaluate("""async()=>{const paths=[];for(const key of await caches.keys()){
        for(const request of await (await caches.open(key)).keys())paths.push(new URL(request.url).pathname)
       }return paths}""")
    assert cached==['/offline.html']
    page.context.set_offline(True)
    try:
        page.goto(base+'/workspace')
        expect(page.locator('h1')).to_have_text("You're offline.")
    finally:
        page.context.set_offline(False)
    print('Manifest, icons, health, public-only cache and offline navigation passed.',flush=True)

def unrelated(recipient):
    for role in ('teacher',):
        page.goto(base+'/login')
        field('email').fill(role+'@funancial.invalid')
        field('password').fill('LocalOnly-Funancial-2026!')
        press('Sign in')
        if role == 'parent':
            page.wait_for_url(base+'/family')
            own=parse_qs(urlsplit(page.get_by_role('link',name='View all assignments for this school').first.get_attribute('href')).query)['membership'][0]
            page.goto(base+'/family?membership='+own+'&recipient='+recipient)
            expect(page.get_by_role('heading',name='Assignment unavailable')).to_be_visible()
        else:
            page.wait_for_url('**/adult?membership=*')
            own=parse_qs(urlsplit(page.url).query)['membership'][0]
            page.goto(base+'/learning?membership='+own+'&recipient='+recipient)
            page.wait_for_url(base+'/learning?membership='+own)
        assert 'First coin challenge' not in page.locator('body').inner_text()
        assert 'Great improvement!' not in page.locator('body').inner_text()
        logout()
    print('Unrelated teacher denied the submission.',flush=True)

def work(second):
    login('student','student')
    expect(page.locator('.map-stop')).to_have_count(17)
    if not second:practice()
    link('Open my tasks')
    link('Start task')
    page.locator('[name="answer:penny-parade"][value="'+('5' if second else '3')+'"]').check()
    page.locator('[name="answer:needs"][value="Clean water"]').check()
    press('Send work to my teacher')
    expect(text('Your work was saved and sent to your teacher.')).to_be_visible()
    logout()
    login('teacher','adult')
    link('Review work')
    expect(page.locator('.instruction-main h1')).to_have_text('Review work')
    page.locator('.assignment-list .list-card a').first.click()
    field('feedback').fill('Great improvement!' if second else 'Count again privately.')
    if second:field('share_parent').check()
    else:field('decision').select_option('revision_requested')
    press('Save review')
    expect(text('Review saved.')).to_be_visible()
    logout()

def switch_menu(name):
    if page.locator('.menu-toggle').is_visible() and not page.locator('.workspace-links').is_visible():
        page.locator('.menu-toggle').click()
    page.locator('.workspace-links').get_by_role('link',name=name,exact=True).click()
def appearance():
    for contrasted in [False,True]:
        switch_menu('Appearance')
        page.locator('[value=dark]').check()
        field('large_text').check()
        field('reduced_motion').check()
        field('high_contrast').set_checked(contrasted)
        press('Save preferences')
        expect(text('Your settings have been saved to your account.')).to_be_visible()
        switch_menu('Dashboard')
        expect(page.locator('.console h1')).to_be_visible()
        expect(page.locator('main')).to_have_attribute('data-theme','contrast' if contrasted else 'dark')
        expect(page.locator('main')).to_have_attribute('data-large','true')
        expect(page.locator('main')).to_have_attribute('data-reduced','true')
        layouts('contrast' if contrasted else 'dark')
def multi():
    login('school','admin')
    appearance()
    navigate('Users')
    link('Robin Teacher')
    text('Add a role or classroom').click()
    pick('role','Parent or guardian')
    pick('school',school)
    confirm('Grant membership')
    expect(text('Changes saved.')).to_be_visible()
    expect(text('Use central recovery for shared accounts.')).to_be_visible()
    logout()
    login('teacher','workspace')
    page.get_by_role('button',name=re.compile('Parent and Family Workspace')).click()
    expect(page.locator('.identity')).to_contain_text('Parent and Family Workspace')
    logout()
    login('teacher','family')
    expect(page.locator('.identity')).to_contain_text('Parent and Family Workspace')
    switch_menu('Switch workspace')
    page.get_by_role('button',name=re.compile('Teacher Workspace')).click()
    expect(page.locator('.identity')).to_contain_text('Teacher Workspace')
    logout()
    login('school','admin')
    navigate('Users')
    page.locator('tr').filter(has_text='Robin Teacher').filter(has_text='Orchard').locator('.record-link').click()
    expect(page.locator('.console h1')).to_have_text('User details')
    confirm('Deactivate')
    expect(text('Inactive')).to_be_visible()
    logout()
    login('teacher','family')
    expect(page.locator('.identity')).to_contain_text('Parent and Family Workspace')
    logout()
    print('Preferences, multiple roles, explicit switching, remembered workspace and revocation passed.',flush=True)

def scenario():
    login('district_admin','admin')
    layouts('overview')
    navigate('Schools')
    pick('parent','Demo Learning District')
    field('name').fill(school)
    press('Create school')
    expect(text(school)).to_be_visible()
    navigate('Classrooms')
    pick('parent',school)
    field('name').fill(classroom)
    press('Create classroom')
    expect(text(classroom)).to_be_visible()
    navigate('Users')
    create('school','School administrator','Morgan Admin')
    logout()
    page.set_viewport_size({'width':375,'height':920})
    login('school','admin')
    create('teacher','Teacher','Robin Teacher')
    navigate('Users')
    create('student','Student','Learner Before',5)
    logout()
    login('teacher','adult')
    link('+ Create assignment')
    expect(page.get_by_text('No eligible Grade 1 learners.',exact=False)).to_be_visible()
    expect(page.locator('input[name=items]')).to_have_count(0)
    logout()
    login('school','admin')
    navigate('Student enrollments')
    link('Learner Before')
    correct()
    navigate('Users')
    create('parent','Parent or guardian','Robin Family')
    navigate('Guardian access')
    pick('school',school)
    pick('guardian','Robin Family')
    pick('student','River Learner')
    confirm('Authorize guardian')
    expect(text('Authorized')).to_be_visible()
    layouts('guardians')
    navigate('Users')
    field('q').fill('River')
    press('Search')
    expect(page.locator('.record-link')).to_have_count(1)
    layouts('roster')
    navigate('Audit activity')
    layouts('audit')
    logout()
    login('teacher','adult')
    assign()
    logout()
    work(False)
    work(True)
    login('parent','family')
    link('View assignment and feedback')
    expect(page.get_by_text('Great improvement!',exact=False)).to_be_visible()
    assert 'Count again privately.' not in page.locator('body').inner_text()
    layouts('family')
    recipient=parse_qs(urlsplit(page.url).query)['recipient'][0]
    logout()
    unrelated(recipient)
    multi()
    offline()
    print('Revision and approved family feedback passed.',checks,'authenticated viewport checks passed.',flush=True)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
    page=browser.new_page(viewport={'width':1440,'height':950})
    page.set_default_timeout(6500)
    try:
        scenario()
    except Exception:
        print('Failure on',urlsplit(page.url).path, 'headings',page.locator('h1').all_inner_texts(),
              'alerts',page.locator('[role=alert]').all_inner_texts())
        raise
    finally:
        browser.close()
